const $ = id => document.getElementById(id);
const num = (x, d = 2) => Number(x.toFixed(d)).toLocaleString('es-GT', { maximumFractionDigits: d });
let tabla = null;

function calcular() {
  try {
    const datos = leerDatos($('datos').value);
    tabla = tablaFrecuencia(datos);
    $('estado').className = '';
    $('estado').textContent = `${datos.length} datos en ${tabla.clases.length} clases.`;
    mostrar(medidas(datos));
    $('salida').hidden = false;
  } catch (e) {
    $('estado').className = 'error';
    $('estado').textContent = e.message;
    $('salida').hidden = true;
  }
}

function mostrar(m) {
  const { clases, decimales: d } = tabla;
  $('filas').innerHTML = clases.map(c => `<tr><th scope="row">${c.inf.toFixed(d)} – ${c.sup.toFixed(d)}</th><td>${num(c.marca, d + 1)}</td>
    <td>${c.f}</td><td>${c.F}</td><td>${c.fr.toFixed(4)}</td><td>${(c.fr * 100).toFixed(2)}%</td></tr>`).join('');
  $('pie').innerHTML = `<tr><th scope="row">Total</th><td></td><td>${m.n}</td><td></td><td>1.0000</td><td>100%</td></tr>`;

  const moda = !m.moda.length ? 'No hay' : m.moda.length > 5 ? `${m.moda.length} valores` : m.moda.map(x => num(x, d)).join(', ');
  $('medidas').innerHTML = [
    ['Media', num(m.media)], ['Mediana', num(m.mediana)], ['Moda', moda],
    ['Mínimo', num(m.min, d)], ['Máximo', num(m.max, d)], ['Rango', num(tabla.rango, d)],
    ['Primer cuartil', num(m.q1)], ['Tercer cuartil', num(m.q3)], ['Desviación media', num(m.desviacionMedia)],
    ['Desviación estándar (población)', num(m.desviacionPoblacional)], ['Desviación estándar (muestra)', num(m.desviacionMuestral)],
    ['Coeficiente de variación', m.variacion === null ? 'No aplica' : num(m.variacion) + '%'],
    ['Clases según Sturges', tabla.sturges], ['Clases usadas', clases.length], ['Amplitud de clase', num(tabla.amplitud, d)],
  ].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');

  graficar('histograma', Math.max(...clases.map(c => c.f)), false);
  graficar('ojiva', m.n, true);
}

function graficar(id, maximo, esOjiva) {
  const { clases, decimales: d } = tabla;
  const W = 560, H = 320, izq = 48, abajo = 44, arriba = 22;
  const alto = H - abajo - arriba, ancho = (W - izq - 12) / clases.length;
  const paso = pasoBonito(maximo / 4), tope = Math.ceil(maximo / paso) * paso;
  const y = v => arriba + alto - v / tope * alto;
  let s = '';
  for (let v = 0; v <= tope; v += paso) s += `<path class="guia" d="M${izq} ${y(v)}H${W - 12}"/><text x="${izq - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const cada = Math.ceil(clases.length / 8);
  clases.forEach((c, i) => {
    if (i % cada === 0) s += `<text x="${izq + (i + .5) * ancho}" y="${H - 22}" text-anchor="middle">${num(c.marca, d + 1)}</text>`;
  });
  if (esOjiva) {
    const pts = [[izq, y(0)], ...clases.map((c, i) => [izq + (i + 1) * ancho, y(c.F)])];
    s += `<polyline class="linea" points="${pts.map(p => p.join()).join(' ')}"/>`;
    clases.forEach((c, i) => { const [px, py] = pts[i + 1]; s += `<circle class="punto" cx="${px}" cy="${py}" r="4"><title>Hasta ${c.sup.toFixed(d)}: ${c.F}</title></circle>`; });
  } else {
    clases.forEach((c, i) => {
      const x = izq + i * ancho;
      s += `<rect class="barra" x="${x + 1}" y="${y(c.f)}" width="${ancho - 2}" height="${y(0) - y(c.f)}"><title>${c.inf.toFixed(d)} a ${c.sup.toFixed(d)}: ${c.f}</title></rect>`;
      if (ancho > 24) s += `<text class="valor" x="${x + ancho / 2}" y="${y(c.f) - 6}" text-anchor="middle">${c.f}</text>`;
    });
  }
  s += `<text x="${(W + izq) / 2}" y="${H - 4}" text-anchor="middle">Marca de clase</text>`;
  $(id).innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esOjiva ? 'Ojiva de frecuencia acumulada' : 'Histograma de frecuencia absoluta'}">${s}</svg>`;
}

function pasoBonito(x) {
  const base = 10 ** Math.floor(Math.log10(Math.max(1, x)));
  return Math.max(1, [1, 2, 5, 10].find(f => f * base >= x) * base);
}

$('formulario').onsubmit = e => { e.preventDefault(); calcular(); };
$('ejemplo').onclick = () => { $('datos').value = datosEjemplo().join(' '); calcular(); };
$('limpiar').onclick = () => { $('datos').value = ''; $('estado').textContent = ''; $('salida').hidden = true; $('datos').focus(); };
$('archivo').onchange = async e => {
  const archivo = e.target.files[0];
  if (archivo) { $('datos').value = await archivo.text(); calcular(); }
  e.target.value = '';
};
$('csv').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + aCSV(tabla.clases)], { type: 'text/csv' }));
  a.download = 'tabla-frecuencia.csv';
  a.click();
  URL.revokeObjectURL(a.href);
};
$('imprimir').onclick = () => print();

$('ejemplo').click();
