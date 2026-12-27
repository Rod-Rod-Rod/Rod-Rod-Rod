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

// Atrás de cada proyecto va su versión Prima, copiada de la sección Versiones Prima.
document.querySelectorAll('[data-prima]').forEach((item) => {
    const prima = document.getElementById(item.dataset.prima + '-prima');
    const nombre = item.querySelector('h2').textContent;
    const frente = document.createElement('div');
    const reverso = document.createElement('div');
    const giro = document.createElement('div');
    giro.className = 'giro';
    frente.className = 'tarjeta';
    reverso.className = 'tarjeta reverso';
    frente.append(...item.childNodes);
    reverso.append(...prima.cloneNode(true).childNodes);
    reverso.querySelector('.hecho').textContent = 'Versión propia y mejorada de mi proyecto de la universidad.';
    reverso.querySelector('.botones a:last-child').remove();

    function voltear(aPrima) {
        giro.classList.toggle('volteada', aPrima);
        frente.inert = aPrima;
        reverso.inert = !aPrima;
    }
    function boton(texto, detalle, cara, aPrima) {
        const nuevo = document.createElement('button');
        nuevo.type = 'button';
        nuevo.className = 'btn';
        nuevo.textContent = texto;
        nuevo.setAttribute('aria-label', `${texto} de ${detalle}`);
        nuevo.addEventListener('click', () => {
            voltear(aPrima);
            (aPrima ? reverso : frente).querySelector('button').focus({ preventScroll: true });
        });
        cara.querySelector('.botones').append(nuevo);
    }
    boton('Ver versión Prima', nombre, frente, true);
    boton('Volver al original', nombre, reverso, false);
    voltear(false);

    giro.append(frente, reverso);
    item.classList.replace('tarjeta', 'voltea');
    item.append(giro);
});
