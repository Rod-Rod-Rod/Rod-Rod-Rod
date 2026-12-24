// La puerta se abre con una hora. La pista cambia según lo que ya se hizo en las otras páginas.
(function () {
    const HORA = '314';
    const PISTAS = [
        ['En la mesa de arriba saben algo. Juega una ronda.'],
        ['Hay una bola sin número rodando en ', '../atrapanumero/', 'Atrapa el número', '. Atrapa tres planetas y sale.'],
        ['La bola traía una hora. Escríbela como dato en el ', '../contragenerator/', 'generador de contraseñas', '.'],
        ['Ya le quitaron el seguro. Pon la hora que traía la bola.']
    ];
    const puerta = document.getElementById('hoja');
    const cifras = [...document.querySelectorAll('.cifra')];
    const aviso = document.getElementById('aviso-puerta');
    const quieto = matchMedia('(prefers-reduced-motion: reduce)');
    let tecleado = '';
    let abierta = false;

    // Igual que en el generador: la mitad de arriba cae y descubre el número nuevo.
    function girar(cifra, nuevo) {
        const viejo = cifra.dataset.valor;
        cifra.dataset.valor = nuevo;
        cifra.querySelector('b').textContent = nuevo;
        cifra.querySelectorAll('i').forEach((mitad) => mitad.remove());
        if (quieto.matches) return;
        const mitad = (lado, valor, de, a, espera, curva) => {
            const i = document.createElement('i');
            i.className = lado;
            i.dataset.valor = valor;
            cifra.append(i);
            return i.animate({ transform: [`perspective(12em) rotateX(${de}deg)`, `perspective(12em) rotateX(${a}deg)`] },
                { duration: 130, delay: espera, easing: curva, fill: 'both' }).finished.then(() => i);
        };
        mitad('abajo', viejo, 0, 0, 130, 'linear').then((i) => i.remove());
        mitad('arriba', viejo, 0, -90, 0, 'ease-in').then((i) => i.remove());
        mitad('abajo', nuevo, 90, 0, 130, 'ease-out').then((i) => i.remove());
    }

    function mostrarPista() {
        const paso = Math.min(Pasos.leer(), 3);
        const [antes, enlace, nombre, despues] = PISTAS[paso];
        const pista = document.getElementById('pista');
        pista.textContent = antes;
        if (enlace) {
            const a = document.createElement('a');
            a.href = enlace;
            a.textContent = nombre;
            pista.append(a, despues);
        }
        puerta.classList.toggle('entreabierta', paso === 3);
    }

    function abrir() {
        if (abierta) return;
        abierta = true;
        try { sessionStorage.setItem('puerta', HORA); } catch { /* sin almacenamiento */ }
        aviso.textContent = 'La puerta cede sola.';
        puerta.classList.add('abierta');
        puerta.scrollIntoView({ block: 'center' });
        setTimeout(() => { location.href = 'puerta.html'; }, quieto.matches ? 600 : 1900);
    }

    function revisar() {
        const puesta = cifras.map((c) => c.dataset.valor).join('');
        if (puesta === HORA) abrir();
    }

    cifras.forEach((cifra) => cifra.addEventListener('click', () => {
        if (abierta) return;
        girar(cifra, (Number(cifra.dataset.valor) + 1) % 10);
        revisar();
    }));

    // También se puede escribir la hora con el teclado, como en el menú del juego.
    document.addEventListener('keydown', (e) => {
        if (abierta || !/^\d$/.test(e.key) || e.target.matches('input, textarea')) return;
        tecleado = (tecleado + e.key).slice(-3);
        if (tecleado !== HORA) return;
        cifras.forEach((cifra, i) => girar(cifra, HORA[i]));
        abrir();
    });
    addEventListener('pageshow', () => {
        abierta = false;
        puerta.classList.remove('abierta');
        aviso.textContent = '';
        mostrarPista();
    });
    addEventListener('paso', mostrarPista);
})();
