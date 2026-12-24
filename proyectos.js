// Muestra solo el grupo elegido. Sin JavaScript se ven todos.
const filtros = document.querySelectorAll('.filtros a');

function mostrar(id) {
    filtros.forEach((filtro) => {
        const elegido = filtro.hash === '#' + id;
        filtro.classList.toggle('btn-lleno', elegido);
        if (elegido) filtro.setAttribute('aria-current', 'true');
        else filtro.removeAttribute('aria-current');
        document.querySelector(filtro.hash).hidden = !elegido;
    });
}

function elegidoEnEnlace() {
    const existe = [...filtros].some((filtro) => filtro.hash === location.hash);
    return existe ? location.hash.slice(1) : 'personal';
}

filtros.forEach((filtro) => {
    filtro.addEventListener('click', (e) => {
        e.preventDefault();
        history.replaceState(null, '', filtro.hash);
        mostrar(filtro.hash.slice(1));
    });
});

window.addEventListener('hashchange', () => mostrar(elegidoEnEnlace()));
mostrar(elegidoEnEnlace());
