// Mini mesa de Circunferencia: la bola gira sola hasta que alguien se sienta a jugar.
(function () {
    const lienzo = document.getElementById('mesa');
    const boton = document.getElementById('jugar');
    const voz = document.getElementById('crupier');
    const ctx = lienzo.getContext('2d');
    const quieto = matchMedia('(prefers-reduced-motion: reduce)');
    const VUELTA = Math.PI * 2;
    const BORDE = 0.8;      // hasta dónde llega la bola (1 es el radio de la mesa)
    const PALETA = 0.34;    // media paleta, en radianes
    const FRASES = [
        '«Bienvenido. Primera vez, ¿verdad?»',
        '«Bienvenido de nuevo. ¿La de siempre?»',
        '«Te guardé tu lugar. Nadie más lo quiso.»',
        '«Dejaste de contar las vueltas. Eso es bueno. Contar duele.»'
    ];
    const VERDE = VUELTA / 74;            // centro de la casilla verde
    const JUGADAS_VERDES = [4, 10, 30];   // en estos combos el rebote va directo al verde
    let bola, estela, paleta = 0, meta = 0, jugando = false, vidas = 3, combo = 0, puntos = 0;
    let rondas = 0, brillo = 0, verde = 0, atraida = false, visible = true, antes = 0;

    const giro = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // deja el ángulo entre -PI y PI

    function sacar() {
        const a = Math.random() * VUELTA;
        const v = jugando ? 0.75 : 0.6;
        bola = { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v };
        estela = [];
    }

    // Punto del borde al que va la bola: lo usa la paleta cuando juega sola.
    function destino() {
        const { x, y, vx, vy } = bola;
        const a = vx * vx + vy * vy;
        const b = x * vx + y * vy;
        const t = (-b + Math.sqrt(b * b - a * (x * x + y * y - BORDE * BORDE))) / a;
        return Math.atan2(y + vy * t, x + vx * t);
    }

    function mover(dt) {
        if (!jugando) meta = destino();
        paleta += giro(meta - paleta) * Math.min(1, dt * (jugando ? 22 : 5));
        bola.x += bola.vx * dt;
        bola.y += bola.vy * dt;
        brillo = Math.max(0, brillo - dt * 3);
        verde = Math.max(0, verde - dt * 4);
        estela.push([bola.x, bola.y]);
        if (estela.length > 14) estela.shift();
        if (Math.hypot(bola.x, bola.y) < BORDE || bola.x * bola.vx + bola.y * bola.vy < 0) return;

        if (atraida) return caerEnVerde();
        const angulo = Math.atan2(bola.y, bola.x);
        const golpe = giro(angulo - paleta);
        if (jugando && Math.abs(golpe) > PALETA + 0.07) return perder();
        const rapidez = Math.min(1.9, Math.hypot(bola.vx, bola.vy) * (jugando ? 1.035 : 1));
        // Rebota como en un espejo; pegarle con la orilla de la paleta la desvía más.
        let desvio = giro(angulo - Math.atan2(bola.vy, bola.vx)) + golpe * 0.9 + (Math.random() - 0.5) * 0.3;
        desvio = Math.max(-0.9, Math.min(0.9, desvio));
        if (jugando) {
            puntos += 10 * ++combo;
            atraida = JUGADAS_VERDES.includes(combo);
            if (atraida) desvio = giro(VERDE - angulo - Math.PI) / 2;
            else if (JUGADAS_VERDES.includes(combo + 1)) desvio = lejosDelVerde(angulo, desvio);
        }
        const salida = angulo + Math.PI + desvio;
        bola = {
            x: Math.cos(angulo) * BORDE, y: Math.sin(angulo) * BORDE,
            vx: Math.cos(salida) * rapidez, vy: Math.sin(salida) * rapidez
        };
        brillo = 1;
    }

    function perder() {
        combo = 0;
        if (--vidas > 0) return sacar();
        voz.textContent = `${puntos} puntos. ${FRASES[Math.min(++rondas, FRASES.length - 1)]}`;
        if (Pasos.leer() === 0 && rondas > 1) escapar();
        terminar();
    }

    // Quien pierde dos partidas ya se quedó a jugar: la bola se sale de la mesa, rompe la pantalla y deja un anuncio.
    async function escapar() {
        Pasos.guardar(1);
        const anuncio = document.getElementById('anuncio');
        if (quieto.matches) return anuncio.showModal();

        boton.disabled = true;
        const caja = lienzo.getBoundingClientRect();
        const x = caja.left + caja.width / 2 * (1 + bola.x);
        const y = caja.top + caja.height / 2 * (1 + bola.y);
        const fuera = document.createElement('div');
        fuera.className = 'bola-fuera';
        document.body.append(fuera);
        await fuera.animate([
            { transform: `translate(${x}px, ${y}px) scale(0.12)` },
            { transform: `translate(${(x + innerWidth / 2) / 2}px, ${Math.min(y, innerHeight / 2) - 60}px) scale(0.5)`, offset: 0.6 },
            { transform: `translate(${innerWidth / 2}px, ${innerHeight / 2}px) scale(2.6)` }
        ], { duration: 850, easing: 'ease-in', fill: 'both' }).finished;

        const grieta = romper();
        fuera.remove();
        document.querySelector('main').animate(
            { transform: ['translate(0)', 'translate(-14px, 9px)', 'translate(12px, -8px)', 'translate(-7px, 4px)', 'translate(0)'] },
            { duration: 380 });
        setTimeout(() => {
            boton.disabled = false;
            anuncio.showModal();
        }, 750);
        anuncio.addEventListener('close', () => grieta.remove(), { once: true });
    }

    // Vidrio roto: rayos torcidos desde el centro y anillos que los unen.
    function romper() {
        const ancho = innerWidth;
        const alto = innerHeight;
        const largo = Math.hypot(ancho, alto) / 2;
        const rayos = Array.from({ length: 13 }, (_, i) => {
            const base = (i + Math.random() * 0.7) / 13 * VUELTA;
            return [0.03, 0.12, 0.26, 0.5, 1].map((d) => {
                const a = base + (Math.random() - 0.5) * 0.22;
                return [ancho / 2 + Math.cos(a) * d * largo, alto / 2 + Math.sin(a) * d * largo].map(Math.round);
            });
        });
        let trazo = rayos.map((r) => `M${r.join('L')}`).join('');
        for (const nivel of [0, 1, 2]) {
            rayos.forEach((r, i) => {
                if (nivel < 2 || Math.random() < 0.5) trazo += `M${r[nivel]}L${rayos[(i + 1) % rayos.length][nivel]}`;
            });
        }
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const linea = document.createElementNS(svg.namespaceURI, 'path');
        svg.setAttribute('class', 'grieta');
        svg.setAttribute('aria-hidden', 'true');
        linea.setAttribute('d', trazo);
        svg.append(linea);
        document.body.append(svg);
        return svg;
    }

    function dibujar() {
        const lado = lienzo.width;
        const R = lado / 2 - 2;
        ctx.setTransform(R, 0, 0, R, lado / 2, lado / 2);
        ctx.clearRect(-1.1, -1.1, 2.2, 2.2);
        const circulo = (r, color) => {
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, VUELTA);
            ctx.fillStyle = color;
            ctx.fill();
        };
        circulo(1, '#000');
        const casillas = 37;
        for (let i = 0; i < casillas; i++) {
            ctx.beginPath();
            ctx.arc(0, 0, 0.92, i / casillas * VUELTA + 0.008, (i + 1) / casillas * VUELTA - 0.008);
            ctx.lineWidth = 0.11;
            ctx.strokeStyle = i === 0 ? (verde > 0.3 ? '#5dffa5' : '#1f7a45') : i % 2 ? '#b3202a' : '#1c1c1c';
            ctx.stroke();
        }
        circulo(0.855, '#06140d');

        ctx.beginPath();
        ctx.arc(0, 0, 0.835, paleta - PALETA, paleta + PALETA);
        ctx.lineWidth = 0.045;
        ctx.lineCap = 'round';
        ctx.strokeStyle = brillo > 0.4 ? '#fff' : '#f4f1ea';
        ctx.stroke();
        ctx.lineCap = 'butt';

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f4f1ea';
        if (jugando) {
            texto(puntos, 0.24, 0);
            if (combo > 1) texto(`COMBO ${combo}`, 0.1, -0.26);
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc((i - 1) * 0.12, 0.24, 0.035, 0, VUELTA);
                ctx.fillStyle = i < vidas ? '#f4f1ea' : '#2c352f';
                ctx.fill();
            }
        }

        estela.forEach(([x, y], i) => {
            ctx.beginPath();
            ctx.arc(x, y, 0.045 * i / estela.length, 0, VUELTA);
            ctx.fillStyle = `rgb(244 241 234 / ${i / estela.length * 0.35})`;
            ctx.fill();
        });
        ctx.beginPath();
        ctx.arc(bola.x, bola.y, 0.05, 0, VUELTA);
        ctx.fillStyle = '#fff';
        ctx.fill();
    }

    // Las letras se dibujan en píxeles: con un tamaño menor que 1 el navegador las deforma.
    function texto(t, alto, y) {
        ctx.save();
        ctx.scale(0.01, 0.01);
        ctx.font = `${alto * 100}px 'Archivo Black', 'Arial Black', sans-serif`;
        ctx.fillText(t, 0, y * 100);
        ctx.restore();
    }

    function cuadro(ahora) {
        requestAnimationFrame(cuadro);
        const dt = Math.min(0.033, (ahora - antes) / 1000);
        antes = ahora;
        if (!visible || (quieto.matches && !jugando)) return;
        mover(dt);
        dibujar();
    }

    lienzo.addEventListener('pointermove', (e) => {
        if (!jugando) return;
        const caja = lienzo.getBoundingClientRect();
        meta = Math.atan2(e.clientY - caja.top - caja.height / 2, e.clientX - caja.left - caja.width / 2);
    });
    lienzo.addEventListener('keydown', (e) => {
        const lado = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!jugando || !lado) return;
        e.preventDefault();
        meta = paleta + lado * 0.6;
    });
    boton.addEventListener('click', () => {
        jugando = true;
        vidas = 3;
        combo = puntos = 0;
        boton.hidden = true;
        lienzo.classList.add('jugando'); // en celular el dedo mueve la paleta en vez de la página
        lienzo.focus({ preventScroll: true });
        voz.textContent = 'Sigue la bola por el borde para devolverla.';
        sacar();
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(lienzo);
    new ResizeObserver(() => {
        lienzo.width = lienzo.height = Math.round(lienzo.clientWidth * Math.min(2, devicePixelRatio));
        dibujar();
    }).observe(lienzo);

    document.getElementById('cerrar-anuncio').addEventListener('click', () => {
        document.getElementById('anuncio').close();
    });
    document.getElementById('reclamar').addEventListener('click', (e) => {
        e.target.hidden = true;
        document.getElementById('anuncio-texto').textContent = 'Tarde. Ya va por el espacio, entre planetas con número.';
    });

    // Lo que dice el Crupier al entrar: orienta sin decir a dónde ir.
    function pista() {
        const paso = Pasos.leer();
        if (paso >= 5) return '«Veinte caracteres. Ya te los dieron.»';
        if (paso >= 3) return Pasos.puerta() ? '«Esa carta no se lee con los ojos.»' : '«Cuatro seguidas y cae en el verde.»';
        if (paso === 2) return '«De diez brillos, el 3, el 4 y el 10 son la misma estrella.»';
        if (paso === 1) return '«Tu bola ya va por el espacio. Las demás llevan número.»';
        return Pasos.puerta() ? '«Falta que pierdas. Todos pierden.»' : 'La mesa está vacía. La bola gira sola.';
    }

    // Antes de una jugada verde, la bola no debe caer pegada a esa casilla: el tiro saldría de lado.
    function lejosDelVerde(angulo, desvio) {
        const opciones = [desvio, -desvio, 0.65, -0.65, 0.9, -0.9];
        return opciones.find((d) => Math.abs(giro(angulo + Math.PI + 2 * d - VERDE)) > 1.2) ?? desvio;
    }

    function caerEnVerde() {
        const conocida = Pasos.puerta();
        atraida = false;
        verde = 3;
        if (conocida && combo < 30) {
            voz.textContent = combo === 4 ? '«Otra vez el verde. Qué raro.»' : '«Diez. El verde ya te conoce.»';
            const salida = VERDE + Math.PI + (Math.random() - 0.5);
            bola.vx = Math.cos(salida) * 1.1;
            bola.vy = Math.sin(salida) * 1.1;
            return;
        }
        if (combo === 30) lloverFichas();
        terminar();
        voz.textContent = conocida ? `${puntos} puntos. «Treinta. Ya vete a dormir.»` : '«Cayó en el verde. Nunca cae en el verde.»';
        Pasos.hallarPuerta();
        if (!conocida) setTimeout(() => { location.href = 'puerta.html'; }, 1600);
    }

    function terminar() {
        jugando = false;
        combo = 0;
        lienzo.classList.remove('jugando');
        boton.hidden = false;
        boton.textContent = 'Jugar otra vez';
        sacar();
        if (quieto.matches) dibujar();
    }

    function lloverFichas() {
        if (quieto.matches) return;
        for (let i = 0; i < 60; i++) {
            const ficha = document.createElement('div');
            ficha.className = `ficha-cae ${['roja', 'negra', 'verde'][i % 3]}`;
            ficha.style.left = `${Math.random() * 100}%`;
            document.body.append(ficha);
            ficha.animate({ transform: ['translateY(-4rem)', `translateY(110vh) rotate(${Math.random() * 1080}deg)`] },
                { duration: 1500 + Math.random() * 1500, delay: Math.random() * 1500, easing: 'ease-in', fill: 'both' })
                .finished.then(() => ficha.remove());
        }
    }

    const hora = new Date();
    voz.textContent = pista();
    if (Pasos.puerta()) {
        const enlace = document.createElement('a');
        enlace.href = 'puerta.html';
        enlace.textContent = 'Volver a la puerta';
        voz.append(' ', enlace);
    }
    if (Pasos.leer() === 0 && hora.getHours() === 3 && hora.getMinutes() === 14) voz.textContent = '«Tú tampoco puedes dormir.»';
    sacar();
    requestAnimationFrame(cuadro);
})();
