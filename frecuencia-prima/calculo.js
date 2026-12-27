// Cálculos de estadística, sin tocar la página.
const MINIMO_DATOS = 21;

function leerDatos(texto) {
  const partes = texto.trim().split(/[\s,;]+/).filter(Boolean);
  const malo = partes.find(p => !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(p));
  if (malo) throw new Error(`"${malo}" no es un número.`);
  if (partes.length < MINIMO_DATOS) throw new Error(`Faltan datos: hay ${partes.length} y el mínimo es ${MINIMO_DATOS}.`);
  return partes.map(Number);
}

function decimalesDe(datos) {
  return Math.min(6, Math.max(...datos.map(x => (String(x).split('.')[1] || '').length)));
}

// Se trabaja en enteros (dato * 10^decimales) para que ningún valor caiga entre dos clases.
function tablaFrecuencia(datos) {
  const n = datos.length;
  const decimales = decimalesDe(datos);
  const escala = 10 ** decimales;
  const enteros = datos.map(x => Math.round(x * escala)).sort((a, b) => a - b);
  const min = enteros[0], max = enteros[n - 1];
  const sturges = Math.round(1 + 3.322 * Math.log10(n));
  const amplitud = Math.max(1, Math.ceil((max - min + 1) / sturges));
  const cantidad = Math.floor((max - min) / amplitud) + 1;

  const f = Array(cantidad).fill(0);
  enteros.forEach(x => { f[Math.floor((x - min) / amplitud)]++; });
  let acumulada = 0;
  const clases = f.map((fi, i) => {
    const inf = min + i * amplitud, sup = inf + amplitud - 1;
    acumulada += fi;
    return { inf: inf / escala, sup: sup / escala, marca: (inf + sup) / 2 / escala, f: fi, F: acumulada, fr: fi / n };
  });
  return { clases, decimales, sturges, amplitud: amplitud / escala, rango: (max - min) / escala };
}

function percentil(orden, p) {
  const pos = (orden.length - 1) * p, base = Math.floor(pos);
  return orden[base] + (pos - base) * ((orden[base + 1] ?? orden[base]) - orden[base]);
}

function medidas(datos) {
  const n = datos.length;
  const orden = [...datos].sort((a, b) => a - b);
  const media = datos.reduce((a, b) => a + b, 0) / n;
  const cuadrados = datos.reduce((s, x) => s + (x - media) ** 2, 0);
  const conteo = new Map();
  orden.forEach(x => conteo.set(x, (conteo.get(x) || 0) + 1));
  const mayor = Math.max(...conteo.values());
  const todosIguales = conteo.size > 1 && [...conteo.values()].every(c => c === mayor);
  const poblacional = Math.sqrt(cuadrados / n);
  return {
    n, min: orden[0], max: orden[n - 1], media,
    mediana: percentil(orden, 0.5),
    moda: todosIguales ? [] : [...conteo].filter(([, c]) => c === mayor).map(([x]) => x),
    q1: percentil(orden, 0.25), q3: percentil(orden, 0.75),
    desviacionMedia: datos.reduce((s, x) => s + Math.abs(x - media), 0) / n,
    desviacionPoblacional: poblacional,
    desviacionMuestral: Math.sqrt(cuadrados / (n - 1)),
    variacion: media === 0 ? null : poblacional / Math.abs(media) * 100,
  };
}

// 500 notas de ejemplo, siempre las mismas (generador con semilla)
function datosEjemplo(cantidad = 500) {
  let s = 2025;
  const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: cantidad }, () => {
    const normal = Math.sqrt(-2 * Math.log(azar())) * Math.cos(2 * Math.PI * azar());
    return Math.min(100, Math.max(0, Math.round(68 + normal * 13)));
  });
}

function aCSV(clases) {
  return ['Limite inferior,Limite superior,Marca,f,F,fr,Porcentaje',
    ...clases.map(c => [c.inf, c.sup, c.marca, c.f, c.F, c.fr.toFixed(4), (c.fr * 100).toFixed(2)].join(','))].join('\r\n');
}

if (typeof module !== 'undefined') module.exports = { leerDatos, tablaFrecuencia, medidas, datosEjemplo, aCSV };
