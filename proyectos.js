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

// Arma una tarjeta de dos caras. Cada cara lleva una barra que la voltea.
function voltear(item, reverso, textos) {
    const nombre = item.querySelector('h2, h3').textContent;
    const frente = document.createElement('div');
    const giro = document.createElement('div');
    const caras = [frente, reverso];
    let vueltas = 0;

    giro.className = 'giro';
    frente.className = 'tarjeta';
    reverso.className = 'tarjeta reverso';
    frente.append(...item.childNodes);
    reverso.inert = true;

    caras.forEach((cara, i) => {
        const barra = document.createElement('button');
        barra.type = 'button';
        barra.className = 'voltear';
        barra.textContent = textos[i];
        barra.setAttribute('aria-label', `${textos[i]} de ${nombre}`);
        barra.addEventListener('click', () => {
            const otra = caras[1 - i];
            vueltas++; // siempre suma, para que gire hacia el mismo lado
            giro.style.transform = `rotateY(${vueltas * 180}deg)`;
            otra.inert = false;
            otra.querySelector('.voltear').focus({ preventScroll: true });
            cara.inert = true;
        });
        cara.querySelector('.botones').before(barra);
    });

    giro.append(frente, reverso);
    item.classList.replace('tarjeta', 'voltea');
    item.append(giro);
}

// Atrás de cada proyecto va su versión Prima, copiada de la sección Versiones Prima.
document.querySelectorAll('[data-prima]').forEach((item) => {
    const prima = document.getElementById(item.dataset.prima + '-prima');
    const reverso = document.createElement('div');
    reverso.append(...prima.cloneNode(true).childNodes);
    reverso.querySelector('.hecho').textContent = 'Versión propia y mejorada de mi proyecto de la universidad.';
    reverso.querySelector('.botones a:last-child').remove();
    voltear(item, reverso, ['Ver versión Prima', 'Volver al original']);
});

// Atrás de cada práctica va un fragmento de su código.
document.querySelectorAll('.minis > li').forEach((item) => {
    const reverso = document.createElement('div');
    reverso.append(item.querySelector('.codigo'), item.querySelector('.botones').cloneNode(true));
    voltear(item, reverso, ['Ver el código', 'Volver al resultado']);
});
