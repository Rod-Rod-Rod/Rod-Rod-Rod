// Datos simulados de LockByte. Nada de esto viene de cámaras o puertas reales.
const MAXIMO_EVENTOS = 800;
const PUERTAS = ['Puerta principal', 'Portón', 'Bodega', 'Puerta trasera'];
const CAMARAS = ['Entrada principal', 'Estacionamiento', 'Techo', 'Calle'];
// Grabaciones de YouTube con licencia Creative Commons (CC BY), en el mismo orden que CAMARAS
const VIDEOS = [
  { id: 'mDvnlkXQlDM', autor: 'Dollar Stock Video' },
  { id: 'X_ZjuvtAFgg', autor: 'Footage Factory' },
  { id: 'dX3v-U-iNrk', autor: 'Bieup Hieut' },
  { id: 'MNn9qKG2UFI', autor: 'Karol Majek' },
];
const TIPOS = { movimiento: 'Movimiento', acceso: 'Acceso', alerta: 'Alerta', sistema: 'Sistema' };
const SENSIBILIDAD = { baja: 0.25, media: 0.6, alta: 1 };

function crearAzar(semilla) {
  let s = semilla;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function crearEventos(cantidad, ahora, semilla = 2025) {
  const azar = crearAzar(semilla);
  const elegir = lista => lista[Math.floor(azar() * lista.length)];
  const eventos = [];
  let fecha = ahora;
  for (let id = cantidad; id > 0; id--) {
    fecha -= Math.round((2 + azar() * 52) * 60000);
    const x = azar();
    let evento;
    if (x < 0.55) evento = { tipo: 'movimiento', lugar: elegir(CAMARAS), detalle: elegir(['Persona detectada', 'Vehículo detectado', 'Movimiento breve']) };
    else if (x < 0.85) evento = { tipo: 'acceso', lugar: elegir(PUERTAS), detalle: elegir(['Puerta abierta con código', 'Puerta cerrada', 'Puerta abierta desde el panel']) };
    else if (x < 0.93) evento = { tipo: 'alerta', lugar: elegir(PUERTAS), detalle: elegir(['Código incorrecto', 'Puerta abierta por más de 5 minutos']) };
    else evento = { tipo: 'sistema', lugar: 'Central', detalle: elegir(['Prueba automática correcta', 'Copia de eventos guardada', 'Conexión restablecida']) };
    eventos.push({ id, fecha, ...evento });
  }
  return eventos;
}

function estadoInicial(ahora) {
  return {
    armado: true,
    sensibilidad: 'media',
    camaras: CAMARAS.map(nombre => ({ nombre, activa: true })),
    puertas: PUERTAS.map(nombre => ({ nombre, cerrada: true, cambio: ahora })),
    eventos: crearEventos(500, ahora),
  };
}

function agregarEvento(estado, evento, ahora) {
  const id = (estado.eventos[0]?.id || 0) + 1;
  estado.eventos = [{ id, fecha: ahora, ...evento }, ...estado.eventos].slice(0, MAXIMO_EVENTOS);
}

function cambiarPuerta(estado, indice, cerrada, ahora) {
  const p = estado.puertas[indice];
  if (p.cerrada === cerrada) return;
  p.cerrada = cerrada;
  p.cambio = ahora;
  const alerta = !cerrada && estado.armado;
  agregarEvento(estado, {
    tipo: alerta ? 'alerta' : 'acceso',
    lugar: p.nombre,
    detalle: cerrada ? 'Puerta cerrada' : alerta ? 'Puerta abierta con el sistema armado' : 'Puerta abierta desde el panel',
  }, ahora);
}

function filtrarEventos(eventos, { texto = '', tipo = '', lugar = '', dias = 0 }, ahora) {
  const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const buscado = limpio(texto.trim());
  return eventos.filter(e => (!tipo || e.tipo === tipo) && (!lugar || e.lugar === lugar)
    && (!dias || e.fecha >= ahora - dias * 86400000)
    && (!buscado || limpio(`${e.lugar} ${e.detalle}`).includes(buscado)));
}

// Eventos por día, del más antiguo a hoy
function eventosPorDia(eventos, ahora, dias = 7) {
  return Array.from({ length: dias }, (_, i) => {
    const inicio = new Date(ahora);
    inicio.setHours(0, 0, 0, 0);
    inicio.setDate(inicio.getDate() - (dias - 1 - i));
    const fin = new Date(inicio);
    fin.setDate(fin.getDate() + 1);
    return { fecha: inicio.getTime(), total: eventos.filter(e => e.fecha >= inicio && e.fecha < fin).length };
  });
}

function eventosACSV(eventos) {
  // Las comillas se duplican y se neutralizan las celdas que una hoja de cálculo leería como fórmula.
  const celda = v => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  return [['Id', 'Fecha', 'Tipo', 'Lugar', 'Detalle'],
    ...eventos.map(e => [e.id, new Date(e.fecha).toISOString(), TIPOS[e.tipo], e.lugar, e.detalle])]
    .map(f => f.map(celda).join(',')).join('\r\n');
}

if (typeof module !== 'undefined') {
  module.exports = { crearEventos, estadoInicial, agregarEvento, cambiarPuerta, filtrarEventos, eventosPorDia, eventosACSV, MAXIMO_EVENTOS };
}
