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
    // Cinco luces: la puerta, el anuncio, la bola, la carta y la frase.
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
    borrar() {
        try {
            localStorage.removeItem('circunferencia-puerta');
            localStorage.removeItem('circunferencia-ruta');
            sessionStorage.removeItem('puerta');
        } catch { /* sin almacenamiento */ }
    }
};
