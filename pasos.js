// Hasta dónde llegó cada quien. Atrapa el número y el generador guardan aquí también,
// porque las tres páginas comparten dirección.
const Pasos = {
    leer() {
        try { return Number(localStorage.getItem('circunferencia-ruta')) || 0; } catch { return 0; }
    },
    guardar(paso) {
        try { localStorage.setItem('circunferencia-ruta', Math.max(paso, this.leer())); } catch { /* sin almacenamiento */ }
    },
    borrar() {
        try {
            localStorage.removeItem('circunferencia-ruta');
            sessionStorage.removeItem('puerta');
        } catch { /* sin almacenamiento */ }
    }
};
