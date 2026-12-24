// Hasta dónde llegó cada quien. Atrapa el número y el generador guardan aquí también,
// porque las tres páginas comparten dirección.
const Pasos = {
    leer() {
        try { return Number(localStorage.getItem('circunferencia-paso')) || 0; } catch { return 0; }
    },
    guardar(paso) {
        try { localStorage.setItem('circunferencia-paso', Math.max(paso, this.leer())); } catch { /* sin almacenamiento */ }
    },
    borrar() {
        try {
            localStorage.removeItem('circunferencia-paso');
            sessionStorage.removeItem('puerta');
        } catch { /* sin almacenamiento */ }
    }
};
