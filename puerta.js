// Aquí va el enlace de itch.io. Mientras esté vacío, el botón "Jugar" no sale.
const JUEGO = '';
if (JUEGO) {
    const boton = document.getElementById('juego');
    boton.href = JUEGO;
    boton.hidden = false;
}

// La puerta no se ve hasta que la bola cae en la casilla verde de la mesa.
(function () {
    const FRASE = '3deba350f9033121a0e6fe4811f839f67db7fce1bae8f49a2d3d65f5728c45e7'; // solo la huella: la frase no está aquí
    const LARGO = 20;
    const seccion = document.getElementById('puerta');
    const hoja = document.getElementById('hoja');
    const campo = document.getElementById('frase');
    const aviso = document.getElementById('aviso-puerta');
    const quieto = matchMedia('(prefers-reduced-motion: reduce)');
    let abierta = false;

    const celdas = Array.from({ length: LARGO }, () => {
        const celda = document.createElement('span');
        celda.className = 'cifra';
        celda.dataset.valor = '';
        celda.setAttribute('aria-hidden', 'true');
        celda.append(document.createElement('b'));
        campo.before(celda);
        return celda;
    });

    // Igual que en el generador: la mitad de arriba cae y descubre la letra nueva.
    function girar(celda, nuevo) {
        const viejo = celda.dataset.valor;
        if (viejo === nuevo) return;
        celda.dataset.valor = nuevo;
        celda.querySelector('b').textContent = nuevo;
        celda.querySelectorAll('i').forEach((mitad) => mitad.remove());
        if (quieto.matches) return;
        const mitad = (lado, valor, de, a, espera, curva) => {
            const i = document.createElement('i');
            i.className = lado;
            i.dataset.valor = valor;
            celda.append(i);
            i.animate({ transform: [`perspective(12em) rotateX(${de}deg)`, `perspective(12em) rotateX(${a}deg)`] },
                { duration: 130, delay: espera, easing: curva, fill: 'both' }).finished.then(() => i.remove());
        };
        mitad('abajo', viejo, 0, 0, 130, 'linear');
        mitad('arriba', viejo, 0, -90, 0, 'ease-in');
        mitad('abajo', nuevo, 90, 0, 130, 'ease-out');
    }

    function pintar() {
        const letras = [...campo.value.toUpperCase()];
        celdas.forEach((celda, i) => {
            girar(celda, letras[i] || '');
            celda.classList.toggle('sigue', i === Math.min(letras.length, LARGO - 1));
        });
    }

    // Da igual si se escribe con mayúsculas o sin tilde.
    async function huella(texto) {
        const limpio = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(limpio));
        return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }

    async function revisar() {
        const texto = campo.value;
        if (abierta) return;
        if (texto.length < LARGO) {
            aviso.textContent = '';
            return;
        }
        if (await huella(texto) === FRASE) return abrir();
        aviso.textContent = 'Esa no es.';
        mirilla.classList.add('duda');
        if (!quieto.matches) {
            campo.parentElement.animate({ transform: ['none', 'translateX(-8px)', 'translateX(8px)', 'translateX(-4px)', 'none'] }, 300);
        }
    }

    function abrir() {
        abierta = true;
        campo.blur();
        try { sessionStorage.setItem('puerta', '314'); } catch { /* sin almacenamiento */ }
        aviso.textContent = 'La puerta cede sola.';
        hoja.classList.add('abierta');
        hoja.scrollIntoView({ block: 'center' });
        setTimeout(() => {
            mostrar();
            scrollTo({ top: 0, behavior: 'instant' });
        }, quieto.matches ? 600 : 1900);
    }

    // Una sola cosa a la vez: nada, la puerta o lo que hay del otro lado.
    function mostrar() {
        let pasada = false;
        try { pasada = sessionStorage.getItem('puerta') === '314'; } catch { /* sin almacenamiento */ }
        document.getElementById('abierta').hidden = !pasada;
        seccion.hidden = pasada || !Pasos.puerta();
        document.getElementById('nada').hidden = pasada || Pasos.puerta();
        hoja.classList.toggle('entreabierta', Pasos.leer() >= 5);
        const luces = Pasos.luces();
        const total = luces.filter(Boolean).length;
        document.querySelectorAll('#tragaluz path').forEach((luz, i) => luz.classList.toggle('prendida', luces[i]));
        document.getElementById('luces').textContent = `${total} de 5 luces encendidas`;
        document.getElementById('pista').textContent = Pasos.pista();
        ayudar(Pasos.pedidas());
        seccion.style.setProperty('--luz', total / 5);
    }

    // El Crupier suelta una pista más cada vez. Con la última sale el enlace y se va el botón.
    const ayudas = document.getElementById('ayudas');
    const otra = document.getElementById('otra-pista');
    let dadas = 0;
    function ayudar(cuantas) {
        const { textos, enlace } = Pasos.ayudas();
        dadas = Math.min(cuantas, textos.length);
        const lineas = textos.slice(0, dadas).map((texto) => {
            const p = document.createElement('p');
            p.textContent = texto;
            return p;
        });
        otra.hidden = dadas === textos.length;
        if (otra.hidden) {
            const a = document.createElement('a');
            [a.textContent, a.href] = enlace;
            lineas.push(a);
        }
        ayudas.replaceChildren(...lineas);
    }
    otra.addEventListener('click', () => {
        Pasos.pedidas(dadas + 1);
        ayudar(dadas + 1);
        if (otra.hidden) ayudas.querySelector('a').focus();
    });

    // El ojo de la mirilla sigue el puntero y, al escribir, la casilla que toca.
    const iris = document.getElementById('iris');
    const mirilla = iris.ownerSVGElement;
    mirilla.addEventListener('animationend', () => mirilla.classList.remove('duda'));
    function mirar(x, y) {
        if (seccion.hidden || quieto.matches) return;
        const caja = mirilla.getBoundingClientRect();
        const dx = x - caja.left - caja.width / 2;
        const dy = y - caja.top - caja.height / 2;
        const lejos = Math.max(120, Math.hypot(dx, dy));
        iris.style.transform = `translate(${dx / lejos * 24}px, ${dy / lejos * 8}px)`;
    }
    addEventListener('pointermove', (e) => mirar(e.clientX, e.clientY));

    // El reloj de la cámara nunca llega a las 3:15.
    const reloj = document.getElementById('reloj');
    let segundo = 0;
    setInterval(() => {
        segundo = (segundo + 1) % 60;
        reloj.textContent = `3:14:${String(segundo).padStart(2, '0')}`;
    }, 1000);

    // Comparte la portada, no la puerta: quien llegue tiene que encontrarla.
    document.getElementById('compartir').addEventListener('click', async () => {
        const text = 'Hay una puerta escondida en este portafolio. La abrí a las 3:14. ¿La encuentras?';
        const url = new URL('./', location.href).href;
        const estado = document.getElementById('compartido');
        if (navigator.share) {
            try { return await navigator.share({ text, url }); } catch (error) { if (error.name === 'AbortError') return; }
        }
        try {
            await navigator.clipboard.writeText(`${text} ${url}`);
            estado.textContent = 'Copiado. Pégalo donde quieras.';
        } catch {
            estado.textContent = `${text} ${url}`;
        }
    });

    campo.addEventListener('input', () => {
        pintar();
        const casilla = celdas[Math.min(campo.value.length, LARGO - 1)].getBoundingClientRect();
        mirar(casilla.left + casilla.width / 2, casilla.top + casilla.height / 2);
        revisar();
    });
    document.getElementById('cerradura').addEventListener('submit', (e) => {
        e.preventDefault();
        if (campo.value.length < LARGO) aviso.textContent = `Le faltan ${LARGO - campo.value.length} caracteres.`;
    });
    document.getElementById('renacer').addEventListener('click', () => Pasos.borrar());
    addEventListener('pageshow', () => {
        abierta = false;
        campo.value = '';
        aviso.textContent = '';
        hoja.classList.remove('abierta');
        pintar();
        mostrar();
    });
})();
