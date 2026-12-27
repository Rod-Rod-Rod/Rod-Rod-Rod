const $ = id => document.getElementById(id);
const CLAVE = 'lockbyte-prima';
const esc = s => String(s).replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`);
const fechaCorta = f => new Date(f).toLocaleString('es-GT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const numero = n => n.toLocaleString('es-GT');

function leerEstado() {
  try {
    const e = JSON.parse(localStorage.getItem(CLAVE));
    if (e?.eventos && e.camaras?.length === 4 && e.puertas?.length === 4) return e;
  } catch { /* dato dañado: se crea la demostración de nuevo */ }
  return estadoInicial(Date.now());
}
let estado = leerEstado();
const guardar = () => {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { avisar('No se pudo guardar en este navegador'); }
};

let reloj;
function avisar(texto) {
  $('mensaje').textContent = texto;
  $('mensaje').className = 'visible';
  clearTimeout(reloj);
  reloj = setTimeout(() => { $('mensaje').className = ''; }, 3000);
}

function descargar(url, nombre) {
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.click();
}

const etiqueta = tipo => `<span class="tipo ${tipo}">${TIPOS[tipo]}</span>`;
const lista = eventos => eventos.map(e => `<li>${etiqueta(e.tipo)}<span><strong>${esc(e.lugar)}</strong>${esc(e.detalle)}</span><time>${fechaCorta(e.fecha)}</time></li>`).join('') || '<li>No hay eventos.</li>';

const PAGINAS = {
  index() {
    const pintar = () => {
      const ahora = Date.now();
      const abiertas = estado.puertas.filter(p => !p.cerrada).length;
      const dia = filtrarEventos(estado.eventos, { dias: 1 }, ahora);
      $('estadoSistema').classList.toggle('desarmado', !estado.armado);
      $('tituloEstado').textContent = estado.armado ? 'Sistema armado' : 'Sistema desarmado';
      $('detalleEstado').textContent = abiertas ? `Puertas abiertas: ${abiertas}.` : 'Todas las puertas están cerradas.';
      $('armar').textContent = estado.armado ? 'Desarmar' : 'Armar';
      $('cifras').innerHTML = [
        ['Cámaras activas', `${estado.camaras.filter(c => c.activa).length} de 4`],
        ['Puertas cerradas', `${4 - abiertas} de 4`],
        ['Eventos en 24 horas', numero(dia.length)],
        ['Alertas en 24 horas', numero(dia.filter(e => e.tipo === 'alerta').length)],
      ].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
      $('alertas').innerHTML = lista(estado.eventos.filter(e => e.tipo === 'alerta').slice(0, 5));
      const dias = eventosPorDia(estado.eventos, ahora), tope = Math.max(1, ...dias.map(d => d.total));
      $('grafica').innerHTML = `<svg viewBox="0 0 560 250" role="img" aria-label="Eventos por día: ${dias.map(d => d.total).join(', ')}">${dias.map((d, i) => {
        const h = d.total / tope * 180, x = i * 80 + 12;
        return `<rect x="${x}" y="${212 - h}" width="56" height="${h}" rx="3"/><text class="valor" x="${x + 28}" y="${204 - h}">${d.total}</text><text x="${x + 28}" y="238">${i === 6 ? 'Hoy' : new Date(d.fecha).toLocaleDateString('es-GT', { weekday: 'short' })}</text>`;
      }).join('')}</svg>`;
    };
    $('armar').onclick = () => {
      estado.armado = !estado.armado;
      agregarEvento(estado, { tipo: 'sistema', lugar: 'Central', detalle: estado.armado ? 'Sistema armado' : 'Sistema desarmado' }, Date.now());
      guardar(); pintar();
    };
    return pintar;
  },

  camaras() {
    // YouTube rechaza los videos insertados si la página se abre como archivo suelto.
    const sinServidor = location.protocol === 'file:';
    const caja = $('camaras');
    caja.innerHTML = VIDEOS.map(v => `<article><div class="barra"><span class="nombre"></span><time></time></div><div class="video"></div>
      <div class="pie"><button data-accion="pausar"></button><button data-accion="ampliar">Ampliar</button></div>
      <p class="credito">Video de <a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">${esc(v.autor)}</a>, licencia <a href="https://creativecommons.org/licenses/by/3.0/deed.es" target="_blank" rel="noopener">CC BY</a></p></article>`).join('');
    const tarjetas = [...caja.children];
    $('sinServidor').hidden = !sinServidor;

    const pintar = () => {
      tarjetas.forEach((t, i) => {
        const c = estado.camaras[i], { id } = VIDEOS[i], video = t.querySelector('.video');
        t.querySelector('.nombre').textContent = c.nombre;
        t.querySelector('[data-accion=pausar]').textContent = c.activa ? 'Pausar' : 'Reanudar';
        t.querySelector('[data-accion=ampliar]').disabled = !c.activa;
        // Solo se vuelve a crear el video si cambió, para no reiniciar los demás.
        if (video.dataset.activa === String(c.activa)) return;
        video.dataset.activa = c.activa;
        if (!c.activa) video.innerHTML = '<p>Cámara en pausa</p>';
        else if (sinServidor) video.innerHTML = `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="Imagen del video">`;
        else video.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0" title="Grabación: ${esc(c.nombre)}" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      });
      $('pausarTodas').textContent = estado.camaras.some(c => c.activa) ? 'Pausar todas' : 'Reanudar todas';
    };
    caja.onclick = e => {
      const accion = e.target.dataset.accion;
      if (!accion) return;
      const t = e.target.closest('article'), c = estado.camaras[tarjetas.indexOf(t)];
      if (accion === 'pausar') { c.activa = !c.activa; guardar(); pintar(); }
      if (accion === 'ampliar') t.querySelector('.video').requestFullscreen?.().catch(() => avisar('Este navegador no permite ampliar'));
    };
    $('pausarTodas').onclick = () => {
      const activa = !estado.camaras.some(c => c.activa);
      estado.camaras.forEach(c => { c.activa = activa; });
      guardar(); pintar();
    };
    const hora = () => tarjetas.forEach(t => { t.querySelector('time').textContent = new Date().toLocaleString('es-GT', { hour12: false }); });
    hora();
    setInterval(hora, 1000);
    // La detección es simulada: el navegador no puede analizar un video de YouTube.
    setInterval(() => {
      const activas = estado.camaras.filter(c => c.activa);
      if (document.hidden || !estado.armado || !activas.length || Math.random() > SENSIBILIDAD[estado.sensibilidad]) return;
      const c = activas[Math.floor(Math.random() * activas.length)];
      agregarEvento(estado, { tipo: 'movimiento', lugar: c.nombre, detalle: 'Movimiento detectado' }, Date.now());
      guardar();
      avisar(`Movimiento detectado: ${c.nombre}`);
    }, 15000);
    return pintar;
  },

  eventos() {
    const POR_PAGINA = 25, f = $('filtros');
    let pagina = 0, visibles = [];
    f.tipo.innerHTML += Object.entries(TIPOS).map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    f.lugar.innerHTML += [...new Set(estado.eventos.map(e => e.lugar))].sort().map(l => `<option>${esc(l)}</option>`).join('');
    f.tipo.value = new URLSearchParams(location.search).get('tipo') || '';
    if (f.tipo.selectedIndex < 0) f.tipo.value = '';
    const pintar = () => {
      visibles = filtrarEventos(estado.eventos, { texto: f.texto.value, tipo: f.tipo.value, lugar: f.lugar.value, dias: Number(f.dias.value) }, Date.now());
      const paginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
      pagina = Math.min(pagina, paginas - 1);
      $('conteo').textContent = visibles.length === 1 ? '1 evento' : `${numero(visibles.length)} eventos`;
      $('filas').innerHTML = visibles.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
        .map(e => `<tr><td><time>${fechaCorta(e.fecha)}</time></td><td>${etiqueta(e.tipo)}</td><td>${esc(e.lugar)}</td><td>${esc(e.detalle)}</td></tr>`).join('')
        || '<tr><td colspan="4">Ningún evento coincide. Prueba con otros filtros.</td></tr>';
      $('pagina').textContent = `Página ${pagina + 1} de ${paginas}`;
      $('anterior').disabled = pagina === 0;
      $('siguiente').disabled = pagina === paginas - 1;
      $('csv').disabled = !visibles.length;
    };
    f.oninput = () => { pagina = 0; pintar(); };
    f.onsubmit = e => e.preventDefault();
    $('anterior').onclick = () => { pagina--; pintar(); };
    $('siguiente').onclick = () => { pagina++; pintar(); };
    $('csv').onclick = () => {
      const url = URL.createObjectURL(new Blob(['\ufeff' + eventosACSV(visibles)], { type: 'text/csv' }));
      descargar(url, 'lockbyte-eventos.csv');
      URL.revokeObjectURL(url);
    };
    return pintar;
  },

  accesos() {
    const pintar = () => {
      $('avisoArmado').textContent = estado.armado ? 'El sistema está armado: abrir una puerta genera una alerta.' : 'El sistema está desarmado: abrir una puerta queda como acceso normal.';
      $('puertas').innerHTML = estado.puertas.map((p, i) => `<article class="${p.cerrada ? '' : 'abierta'}"><h2>${esc(p.nombre)}</h2>
        <p class="situacion">${p.cerrada ? 'Cerrada' : 'Abierta'}</p><p>Desde ${fechaCorta(p.cambio)}</p>
        <button data-puerta="${i}" aria-label="${p.cerrada ? 'Abrir' : 'Cerrar'} ${esc(p.nombre)}">${p.cerrada ? 'Abrir' : 'Cerrar'}</button></article>`).join('');
      $('cerrarTodas').disabled = estado.puertas.every(p => p.cerrada);
      const nombres = estado.puertas.map(p => p.nombre);
      $('historial').innerHTML = lista(estado.eventos.filter(e => nombres.includes(e.lugar)).slice(0, 8));
    };
    $('puertas').onclick = e => {
      const i = e.target.dataset.puerta;
      if (i === undefined) return;
      cambiarPuerta(estado, i, !estado.puertas[i].cerrada, Date.now());
      guardar(); pintar();
      document.querySelector(`[data-puerta="${i}"]`).focus();
    };
    $('cerrarTodas').onclick = () => {
      estado.puertas.forEach((p, i) => cambiarPuerta(estado, i, true, Date.now()));
      guardar(); pintar(); avisar('Todas las puertas están cerradas');
    };
    return pintar;
  },

  configuracion() {
    const f = $('ajustes');
    const pintar = () => {
      f.sensibilidad.value = estado.sensibilidad;
      $('nombres').innerHTML = estado.camaras.map((c, i) => `<label class="campo">Cámara ${i + 1}<input name="camara" maxlength="30" required value="${esc(c.nombre)}"></label>`).join('');
    };
    f.onsubmit = e => {
      e.preventDefault();
      const nombres = [...f.querySelectorAll('[name=camara]')].map(x => x.value.trim());
      if (nombres.some(n => !n)) return avisar('Escribe un nombre para cada cámara');
      if (new Set(nombres).size < nombres.length) return avisar('Los nombres no se pueden repetir');
      estado.sensibilidad = f.sensibilidad.value;
      nombres.forEach((n, i) => { estado.camaras[i].nombre = n; });
      guardar(); pintar(); avisar('Cambios guardados');
    };
    $('restaurar').onclick = () => {
      if (!confirm('¿Restaurar la demostración? Se borrarán tus cambios.')) return;
      estado = estadoInicial(Date.now());
      guardar(); pintar(); avisar('Demostración restaurada');
    };
    return pintar;
  },
};

const pintar = PAGINAS[document.body.dataset.pagina]();
pintar();
guardar();
// Mantiene iguales las pestañas abiertas
addEventListener('storage', e => { if (e.key === CLAVE) { estado = leerEstado(); pintar(); } });
