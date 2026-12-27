// Saca las capturas de los proyectos y las guarda en img/.
// Todas:  node capturas/capturar.js        Algunas:  node capturas/capturar.js ocr ekipment
// Solo cambia la imagen si el proyecto se ve distinto.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROD = process.env.ROD || 'https://rod-rod-rod.github.io';
const YALIBAT = process.env.YALIBAT || 'https://rodrigoyalibat.github.io';
const IMG = path.join(__dirname, '..', 'img');
const DISTINTO = 0.004; // parte de la imagen que debe cambiar para guardarla de nuevo

const tarjeta = (ancho) => ({ ancho, w: 1200, h: 750 });
const galeria = (ancho) => ({ ancho, w: 1280, h: 720 });

// Un papel con texto, para que el conversor tenga algo que leer.
const PAPEL = '<body style="margin:0;padding:48px 40px;width:520px;background:#fff;font:26px/1.6 Georgia,serif">' +
    'El conversor lee esta imagen y devuelve el texto. También entiende tildes y la letra ñ.</body>';

const CAPTURAS = {
    contragenerator: { url: `${ROD}/contragenerator/`, ...tarjeta(720) },
    'generador-caracteres': { url: `${ROD}/contragenerator/`, ...galeria(860) },
    'generador-frase': { url: `${ROD}/contragenerator/`, ...galeria(860), 
        async antes(p) {
            await p.check('input[value=frase]');
            await p.evaluate(() => scrollTo(0, 0));
            await p.waitForTimeout(1200);
        }
    },
    'generador-opciones': {
        url: `${ROD}/contragenerator/`, ...galeria(860),
        antes: (p) => p.evaluate(() => document.getElementById('opciones').scrollIntoView())
    },
    ocr: {
        url: `${ROD}/ocrgratuito/`, ...tarjeta(1000),
        async antes(p, navegador) {
            const hoja = await navegador.newPage({ viewport: { width: 600, height: 300 } });
            await hoja.setContent(PAPEL);
            const buffer = await hoja.screenshot();
            await hoja.close();
            await p.setInputFiles('input[type=file]', { name: 'papel.png', mimeType: 'image/png', buffer });
            await p.click('#convertir');
            await p.waitForFunction(() => document.getElementById('resultado').value.length > 40, null, { timeout: 45000 });
            await p.waitForTimeout(500);
        }
    },
    atrapanumero: {
        url: `${ROD}/atrapanumero/`, ancho: 1200, w: 1800, h: 1125,
        distinto: 0.2, // los planetas siempre se mueven
        async antes(p) {
            await p.click('#start-button');
            for (let i = 0; i < 4; i++) {
                await p.waitForTimeout(900);
                await p.evaluate(() => {
                    const numero = document.getElementById('target-number').textContent;
                    [...document.querySelectorAll('.ball')].find((bola) => bola.textContent === numero)?.click();
                });
            }
            await p.waitForTimeout(900);
        }
    },
    portafolio: { url: `${ROD}/Rod-Rod-Rod/`, ...tarjeta(1200) },
    circuitos: {
        url: `${ROD}/Rod-Rod-Rod/circuitos/`, ...tarjeta(1000),
        async antes(p) {
            await p.fill('#voltaje', '12');
            for (const [i, ohmios] of [100, 220, 330].entries()) {
                if (await p.locator('#resistoresContainer input').count() <= i) await p.click('#agregarResistorBtn');
                await p.locator('#resistoresContainer input').nth(i).fill(String(ohmios));
            }
            await p.click('button[type=submit]');
        }
    },
    estadistica: {
        url: `${YALIBAT}/PROYECTOESTADISTICAI/`, ...tarjeta(1000),
        async antes(p) {
            await p.fill('#datos', '11 12 14 15 15 17 18 19 21 22 22 23 25 26 28 30 31 33 34 35 36 38');
            await p.click('#btnCalcular');
            await p.waitForTimeout(5000); // espera a que se quite el aviso
        }
    },
    'circuitos-prima': { url: `${ROD}/circuitos-prima/`, ...tarjeta(1000) },
    'frecuencia-prima': {
        url: `${ROD}/frecuencia-prima/`, ...tarjeta(1000),
        antes: (p) => p.evaluate(() => document.querySelector('.graficas').scrollIntoView())
    },
    'lockbyte-prima': {
        url: `${ROD}/lockbyte-prima/`, ...tarjeta(1000),
        distinto: 0.2 // las fechas siempre cambian
    },
    'flujo-prima': { url: `${ROD}/flujo-prima/`, ...tarjeta(1000) },
    'futbol-prima': { url: `${ROD}/futbol-prima/`, ...tarjeta(1000) },
    lockbyte: { url: `${ROD}/PROYSMEESTRE3/`, ...tarjeta(900) },
    conta2: { url: `${ROD}/conta2/`, ...tarjeta(1000) },
    ekipment: { url: 'https://www.ekipment-gt.com/quienes-somos', ...tarjeta(960), espera: 4000 }
};

// Mismo azar y misma hora siempre: así la captura no cambia si el proyecto no cambió.
function fijarAzar() {
    let s = 314;
    const azar = () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    Math.random = azar;
    Crypto.prototype.getRandomValues = (lista) => {
        const bytes = new Uint8Array(lista.buffer, lista.byteOffset, lista.byteLength);
        for (let i = 0; i < bytes.length; i++) bytes[i] = azar() * 256;
        return lista;
    };
    Date.prototype.toLocaleTimeString = () => '15:14:00';
}

// Convierte a WebP y mide cuánto cambió contra la imagen guardada.
async function convertir(taller, png, anterior) {
    return taller.evaluate(async ([nueva, vieja]) => {
        const pintar = async (src) => {
            const img = new Image();
            img.src = src;
            await img.decode();
            const lienzo = new OffscreenCanvas(img.width, img.height);
            const ctx = lienzo.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(img, 0, 0);
            return { lienzo, datos: ctx.getImageData(0, 0, img.width, img.height) };
        };
        const { lienzo, datos } = await pintar(nueva);
        let cambio = 1;
        const antes = vieja && await pintar(vieja).catch(() => null);
        if (antes && antes.datos.width === datos.width && antes.datos.height === datos.height) {
            let distintos = 0;
            for (let i = 0; i < datos.data.length; i += 4) {
                const d = [0, 1, 2].some((c) => Math.abs(datos.data[i + c] - antes.datos.data[i + c]) > 40);
                if (d) distintos++;
            }
            cambio = distintos / (datos.data.length / 4);
        }
        const blob = await lienzo.convertToBlob({ type: 'image/webp', quality: 0.85 });
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let texto = '';
        for (const b of bytes) texto += String.fromCharCode(b);
        return { cambio, webp: btoa(texto) };
    }, [`data:image/png;base64,${png.toString('base64')}`, anterior && `data:image/webp;base64,${anterior.toString('base64')}`]);
}

(async () => {
    const pedidas = process.argv.slice(2);
    const nombres = pedidas.length ? pedidas : Object.keys(CAPTURAS);
    const navegador = await chromium.launch();
    const taller = await navegador.newPage();
    let fallas = 0;

    await Promise.all(nombres.map(async (nombre) => {
        const { url, ancho, w, h, antes, espera = 1200, distinto = DISTINTO } = CAPTURAS[nombre];
        const contexto = await navegador.newContext({
            viewport: { width: ancho, height: Math.round(ancho * h / w) }, deviceScaleFactor: w / ancho, locale: 'es-GT'
        });
        try {
            await contexto.addInitScript(fijarAzar);
            if (global.prepararContexto) await global.prepararContexto(contexto);
            const pagina = await contexto.newPage();
            const respuesta = await pagina.goto(url, { waitUntil: 'load', timeout: 45000 });
            if (!respuesta.ok()) throw new Error(`respondió ${respuesta.status()}`);
            await pagina.waitForTimeout(espera);
            await antes?.(pagina, navegador);
            await pagina.waitForTimeout(400);
            const png = await pagina.screenshot({ clip: { x: 0, y: 0, width: ancho, height: ancho * h / w } });
            const archivo = path.join(IMG, `${nombre}.webp`);
            const { cambio, webp } = await convertir(taller, png, fs.existsSync(archivo) ? fs.readFileSync(archivo) : null);
            if (cambio > distinto) fs.writeFileSync(archivo, Buffer.from(webp, 'base64'));
            console.log(`${cambio > distinto ? 'nueva' : 'igual'}  ${nombre}  ${(cambio * 100).toFixed(2)}%`);
        } catch (error) {
            fallas++; // se queda la imagen que ya había
            console.log(`FALLÓ  ${nombre}: ${error.message.split('\n')[0]}`);
        }
        await contexto.close();
    }));

    await navegador.close();
    if (fallas) process.exitCode = 1;
})();
