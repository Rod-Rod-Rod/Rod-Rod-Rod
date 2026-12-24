// Pasa las capturas con las flechas o los cuadritos. En celular también se deslizan con el dedo.
const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

document.querySelectorAll('.galeria').forEach((galeria) => {
    const pista = galeria.querySelector('.pista');
    const total = pista.children.length;
    const cuadritos = galeria.querySelectorAll('.cuadritos button');
    let actual = 0;

    function marcar(i) {
        actual = i;
        cuadritos.forEach((cuadrito, n) => {
            if (n === i) cuadrito.setAttribute('aria-current', 'true');
            else cuadrito.removeAttribute('aria-current');
        });
    }

    function ir(i) {
        const destino = (i + total) % total;
        pista.scrollTo({ left: destino * pista.clientWidth, behavior: suave });
        marcar(destino);
    }

    cuadritos.forEach((cuadrito, i) => cuadrito.addEventListener('click', () => ir(i)));
    galeria.querySelector('.anterior').addEventListener('click', () => ir(actual - 1));
    galeria.querySelector('.siguiente').addEventListener('click', () => ir(actual + 1));

    // Espera a que termine el movimiento para saber en cuál quedó.
    let espera;
    pista.addEventListener('scroll', () => {
        clearTimeout(espera);
        espera = setTimeout(() => {
            if (pista.clientWidth) marcar(Math.round(pista.scrollLeft / pista.clientWidth));
        }, 120);
    });
    new ResizeObserver(() => pista.scrollTo({ left: actual * pista.clientWidth })).observe(pista);
    marcar(0);
});
