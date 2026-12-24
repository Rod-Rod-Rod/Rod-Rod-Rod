// La puerta no se ve hasta que alguien toca diez veces la casilla verde de la mesa.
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
        setTimeout(() => { location.href = 'puerta.html'; }, quieto.matches ? 600 : 1900);
    }

    function mostrar() {
        const paso = Pasos.leer();
        seccion.hidden = paso < 4;
        hoja.classList.toggle('entreabierta', paso >= 5);
    }

    campo.addEventListener('input', () => {
        pintar();
        revisar();
    });
    document.getElementById('cerradura').addEventListener('submit', (e) => {
        e.preventDefault();
        if (campo.value.length < LARGO) aviso.textContent = `Le faltan ${LARGO - campo.value.length} caracteres.`;
    });
    addEventListener('paso', mostrar);
    addEventListener('pageshow', () => {
        abierta = false;
        campo.value = '';
        aviso.textContent = '';
        hoja.classList.remove('abierta');
        pintar();
        mostrar();
        if (location.hash === '#puerta' && !seccion.hidden) seccion.scrollIntoView();
    });
})();
