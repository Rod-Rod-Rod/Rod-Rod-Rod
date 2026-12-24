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
        '«Hay una puerta al final de esta página. No tiene manija.»',
        '«Dejaste de contar las vueltas. Eso es bueno. Contar duele.»'
    ];
    let bola, estela, paleta = 0, meta = 0, jugando = false, vidas = 3, combo = 0, puntos = 0;
    let rondas = 0, brillo = 0, visible = true, antes = 0;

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
        estela.push([bola.x, bola.y]);
        if (estela.length > 14) estela.shift();
        if (Math.hypot(bola.x, bola.y) < BORDE || bola.x * bola.vx + bola.y * bola.vy < 0) return;

        const angulo = Math.atan2(bola.y, bola.x);
        const golpe = giro(angulo - paleta);
        if (jugando && Math.abs(golpe) > PALETA + 0.07) return perder();
        const rapidez = Math.min(1.9, Math.hypot(bola.vx, bola.vy) * (jugando ? 1.035 : 1));
        const salida = angulo + Math.PI + golpe * 1.3 + (Math.random() - 0.5) * 0.9;
        bola = {
            x: Math.cos(angulo) * BORDE, y: Math.sin(angulo) * BORDE,
            vx: Math.cos(salida) * rapidez, vy: Math.sin(salida) * rapidez
        };
        brillo = 1;
        if (jugando) puntos += 10 * ++combo;
    }

    function perder() {
        combo = 0;
        if (--vidas > 0) return sacar();
        jugando = false;
        lienzo.classList.remove('jugando');
        boton.hidden = false;
        boton.textContent = 'Jugar otra vez';
        voz.textContent = `${puntos} puntos. ${FRASES[Math.min(++rondas, FRASES.length - 1)]}`;
        sacar();
        if (quieto.matches) dibujar();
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
            ctx.strokeStyle = i === 0 ? '#1f7a45' : i % 2 ? '#b3202a' : '#1c1c1c';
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

    const hora = new Date();
    voz.textContent = hora.getHours() === 3 && hora.getMinutes() === 14
        ? '«Tú tampoco puedes dormir.»'
        : 'La mesa está vacía. La bola gira sola.';
    sacar();
    requestAnimationFrame(cuadro);
})();
