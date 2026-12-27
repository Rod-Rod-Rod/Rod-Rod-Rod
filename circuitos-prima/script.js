const $ = id => document.getElementById(id);
const MAXIMO = 10;
const CLAVE = 'circuitos-prima';
const EJEMPLOS = {
  serie: { voltaje: 12, tipo: 'serie', resistores: [[100, 1], [220, 2], [330, 3]] },
  paralelo: { voltaje: 9, tipo: 'paralelo', resistores: [[1000, 1], [2200, 1], [4700, 1]] },
  mixto: { voltaje: 24, tipo: 'mixto', resistores: [[100, 1], [300, 2], [600, 2], [150, 3]] },
};

function agregarFila(ohmios = '', grupo = $('resistores').children.length + 1) {
  if ($('resistores').children.length >= MAXIMO) return;
  const fila = document.createElement('div');
  fila.className = 'resistor';
  fila.innerHTML = `
    <label><span class="nombre"></span> <input class="ohmios" type="number" min="0" step="any" inputmode="decimal"> Ω</label>
    <label class="grupo">Grupo <input type="number" min="1" max="${MAXIMO}" step="1"></label>
    <button type="button" class="quitar">Quitar</button>`;
  fila.querySelector('.ohmios').value = ohmios;
  fila.querySelector('.grupo input').value = grupo;
  fila.querySelector('.quitar').onclick = () => { fila.remove(); actualizar(); };
  $('resistores').append(fila);
}

function leer() {
  return {
    voltaje: $('voltaje').value,
    tipo: $('tipo').value,
    resistores: [...$('resistores').children].map(f => [f.querySelector('.ohmios').value, f.querySelector('.grupo input').value]),
  };
}

function cargar(datos) {
  $('voltaje').value = datos.voltaje;
  $('tipo').value = datos.tipo;
  $('resistores').innerHTML = '';
  datos.resistores.forEach(([o, g]) => agregarFila(o, g));
  actualizar();
}

function actualizar() {
  const datos = leer();
  localStorage.setItem(CLAVE, JSON.stringify(datos));
  $('formulario').classList.toggle('mixto', datos.tipo === 'mixto');
  $('ayudaMixto').hidden = datos.tipo !== 'mixto';
  $('agregar').disabled = datos.resistores.length >= MAXIMO;
  [...$('resistores').children].forEach((f, i) => {
    f.querySelector('.nombre').textContent = `R${i + 1}`;
    f.querySelector('.quitar').setAttribute('aria-label', `Quitar R${i + 1}`);
  });

  try {
    const lista = datos.resistores.map(([o, g], i) => ({ nombre: `R${i + 1}`, ohmios: parseFloat(o), grupo: parseInt(g) || 1 }));
    const grupos = armarGrupos(datos.tipo, lista);
    const r = resolverCircuito(parseFloat(datos.voltaje), grupos);
    $('error').textContent = '';
    mostrar(r, grupos);
  } catch (e) {
    $('error').textContent = e.message;
    ['totales', 'filas', 'pasos', 'diagrama'].forEach(id => { $(id).innerHTML = ''; });
    $('descargar').disabled = true;
  }
}

function mostrar(r, grupos) {
  $('descargar').disabled = false;
  $('totales').innerHTML = [
    ['Resistencia equivalente', formatear(r.req, 'Ω')],
    ['Corriente total', formatear(r.corriente, 'A')],
    ['Potencia total', formatear(r.potencia, 'W')],
  ].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');

  $('filas').innerHTML = r.resistores.map(x => `<tr><th scope="row">${x.nombre}</th><td>${formatear(x.ohmios, 'Ω')}</td>
    <td>${formatear(x.voltaje, 'V')}</td><td>${formatear(x.corriente, 'A')}</td><td>${formatear(x.potencia, 'W')}</td></tr>`).join('');

  const pasos = grupos.map((g, i) => ({ g, eq: r.equivalentes[i] })).filter(({ g }) => g.length > 1)
    .map(({ g, eq }) => `${g.map(x => x.nombre).join(' ∥ ')}: 1 / (${g.map(x => `1/${x.ohmios}`).join(' + ')}) = ${formatear(eq, 'Ω')}`);
  if (grupos.length > 1) pasos.push(`Req = ${r.equivalentes.map(e => formatear(e, 'Ω')).join(' + ')} = ${formatear(r.req, 'Ω')}`);
  pasos.push(`I = V / Req = ${formatear(r.voltaje, 'V')} / ${formatear(r.req, 'Ω')} = ${formatear(r.corriente, 'A')}`);
  pasos.push(`P = V × I = ${formatear(r.potencia, 'W')}`);
  $('pasos').innerHTML = pasos.map(p => `<li>${p}</li>`).join('');

  dibujar(r, grupos);
}

function dibujar(r, grupos) {
  const COL = 170, FILA = 74, X0 = 130, Y0 = 60;
  const alto = Y0 + Math.max(2, ...grupos.map(g => g.length)) * FILA + 30;
  const ancho = X0 + grupos.length * COL + 60;
  const xBat = 60, yBat = (Y0 + alto - 30) / 2;
  const abajo = alto - 30;
  let cables = `M${xBat} ${yBat - 8} V${Y0} H${X0}`;
  let textos = '';

  grupos.forEach((g, i) => {
    const izq = X0 + i * COL, der = izq + COL;
    const nodoI = izq + 20, nodoD = der - 20;
    cables += `M${izq} ${Y0} H${nodoI} M${nodoD} ${Y0} H${der}`;
    if (g.length > 1) cables += `M${nodoI} ${Y0} v${(g.length - 1) * FILA} M${nodoD} ${Y0} v${(g.length - 1) * FILA}`;
    g.forEach((x, k) => {
      const y = Y0 + k * FILA, ini = izq + 45, paso = 80 / 12;
      cables += `M${nodoI} ${y} H${ini} l${paso} -11` + ` l${paso * 2} 22 l${paso * 2} -22`.repeat(2) + ` l${paso * 2} 22 l${paso} -11 H${nodoD}`;
      textos += `<text x="${izq + COL / 2}" y="${y - 20}">${x.nombre} · ${formatear(x.ohmios, 'Ω')}</text>`;
    });
  });
  const fin = X0 + grupos.length * COL;
  cables += `M${fin} ${Y0} H${fin + 25} V${abajo} H${xBat} V${yBat + 8}`;

  $('diagrama').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" role="img" aria-label="Diagrama del circuito">
    <rect width="100%" height="100%" fill="#fff"/>
    <path d="${cables}" fill="none" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M${xBat - 22} ${yBat - 8} h44" stroke="#000080" stroke-width="3"/>
    <path d="M${xBat - 11} ${yBat + 8} h22" stroke="#000080" stroke-width="6"/>
    <g font-family="Courier New, monospace" font-size="15" text-anchor="middle" fill="#000">${textos}
      <text x="${xBat - 34}" y="${yBat - 12}">+</text>
      <text x="${xBat + 26}" y="${yBat + 5}" text-anchor="start">${formatear(r.voltaje, 'V')}</text>
    </g></svg>`;
}

function descargar() {
  const svg = $('diagrama').querySelector('svg');
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = svg.width.baseVal.value * 2;
    c.height = svg.height.baseVal.value * 2;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'circuito.png';
    a.click();
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
}

$('formulario').addEventListener('input', actualizar);
$('formulario').addEventListener('submit', e => e.preventDefault());
$('agregar').onclick = () => { agregarFila(); actualizar(); $('resistores').lastElementChild.querySelector('input').focus(); };
$('reiniciar').onclick = () => cargar({ voltaje: '', tipo: 'serie', resistores: [['', 1]] });
$('descargar').onclick = descargar;
document.querySelectorAll('[data-ejemplo]').forEach(b => { b.onclick = () => cargar(EJEMPLOS[b.dataset.ejemplo]); });

let guardado = null;
try { guardado = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* dato dañado: se usa el ejemplo */ }
cargar(guardado?.resistores ? guardado : EJEMPLOS.mixto);
