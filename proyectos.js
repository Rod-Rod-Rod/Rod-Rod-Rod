// Una sola cuadrícula: el filtro esconde lo que no es de ese tipo. Sin JavaScript se ve todo.
const filtros = [...document.querySelectorAll('.filtros a')];
const cuadricula = document.getElementById('cuadricula');
const mas = document.getElementById('mas');
const historia = document.getElementById('desarrollo');

function mostrar(tipo) {
    filtros.forEach((filtro) => {
        const elegido = filtro.hash === '#' + tipo;
        if (elegido) filtro.setAttribute('aria-current', 'true');
        else filtro.removeAttribute('aria-current');
    });
    cuadricula.querySelectorAll('[data-tipo]').forEach((item) => {
        item.hidden = tipo !== 'todos' && !item.dataset.tipo.split(' ').includes(tipo);
    });
    mas.hidden = !mas.querySelector('li:not([hidden])');
    // Lo que está en desarrollo se cuenta completo en vez de salir como tarjeta.
    historia.hidden = tipo !== 'desarrollo';
    cuadricula.hidden = tipo === 'desarrollo';
}

function elegidoEnEnlace() {
    const existe = filtros.some((filtro) => filtro.hash === location.hash);
    return existe ? location.hash.slice(1) : 'todos';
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
