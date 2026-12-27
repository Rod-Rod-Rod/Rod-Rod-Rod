// Hasta dónde llegó cada quien. Atrapa el número y el generador guardan aquí también,
// porque las tres páginas comparten dirección.
const Pasos = {
    leer() {
        try { return Number(localStorage.getItem('circunferencia-ruta')) || 0; } catch { return 0; }
    },
    guardar(paso) {
        try { localStorage.setItem('circunferencia-ruta', Math.max(paso, this.leer())); } catch { /* sin almacenamiento */ }
    },
    puerta() {
        try { return localStorage.getItem('circunferencia-puerta') === 'si'; } catch { return false; }
    },
    hallarPuerta() {
        try { localStorage.setItem('circunferencia-puerta', 'si'); } catch { /* sin almacenamiento */ }
    },
    // Cinco luces: la puerta, la bola que se escapa, la bola blanca, la carta y la frase.
    luces() {
        const paso = this.leer();
        return [this.puerta(), paso >= 1, paso >= 2, paso >= 3, paso >= 5];
    },
    // Lo que dice el Crupier: orienta sin decir a dónde ir.
    pista() {
        const paso = this.leer();
        if (paso >= 5) return '«Veinte caracteres. Ya te los dieron.»';
        if (paso >= 3) return this.puerta() ? '«Esa carta no se lee con los ojos.»' : '«Cuatro seguidas y cae en el verde.»';
        if (paso === 2) return '«De diez brillos, el 3, el 4 y el 10 son la misma estrella.»';
        if (paso === 1) return '«Tu bola ya va por el espacio. Las demás llevan número.»';
        return this.puerta() ? '«Falta que pierdas. Todos pierden.»' : 'La mesa está vacía. La bola gira sola.';
    },
    // Más ayuda para quien se atore, de vaga a clara. La última dice a dónde ir, nunca la frase.
    ayudas() {
        const paso = this.leer();
        if (paso >= 5) return {
            textos: ['«Te los dio la misma máquina que inventa contraseñas.»', '«Escribe otra vez el texto de la carta como dato tuyo en el Generador de contraseñas. Los espacios cuentan.»'],
            enlace: ['Ir al Generador de contraseñas', '../contragenerator/']
        };
        if (paso >= 3) return {
            textos: ['«La carta es una imagen. Hay una máquina que saca las palabras de las imágenes.»', '«Lo que diga la carta no abre esta puerta. Cuéntaselo a la máquina que inventa contraseñas.»', '«Pega la carta en Imagen a texto. Lo que salga, escríbelo como dato tuyo en el Generador de contraseñas.»'],
            enlace: ['Ir a Imagen a texto', '../ocrgratuito/']
        };
        if (paso === 2) return {
            textos: ['«No juegues. Mira el cielo de Atrapa el número.»', '«Cuenta los brillos: van de diez en diez. Toca la estrella que brilla de tercera, de cuarta y de décima.»'],
            enlace: ['Ir a Atrapa el número', '../atrapanumero/']
        };
        if (paso === 1) return {
            textos: ['«Busca el juego donde se atrapan números. Tu bola no lleva ninguno.»', '«Junta 3 puntos en Atrapa el número. Cuando salga una bola blanca, tócala.»'],
            enlace: ['Ir a Atrapa el número', '../atrapanumero/']
        };
        return {
            textos: ['«La mesa de la entrada. Deja ir la bola, y vuelve a sentarte.»', '«Pierde dos partidas seguidas en la mesa del inicio.»'],
            enlace: ['Ir a la mesa', 'index.html']
        };
    },
    // Cuántas ayudas se han pedido en este paso. Al avanzar empieza de cero.
    pedidas(cuantas) {
        const paso = this.leer();
        try {
            if (cuantas !== undefined) localStorage.setItem('circunferencia-ayuda', `${paso}:${cuantas}`);
            const [de, van] = (localStorage.getItem('circunferencia-ayuda') || '').split(':').map(Number);
            return de === paso ? van || 0 : 0;
        } catch { return cuantas || 0; }
    },
    borrar() {
        try {
            localStorage.removeItem('circunferencia-puerta');
            localStorage.removeItem('circunferencia-ruta');
            localStorage.removeItem('circunferencia-ayuda');
            sessionStorage.removeItem('puerta');
        } catch { /* sin almacenamiento */ }
    }
};
