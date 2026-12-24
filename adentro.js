// Aquí va el enlace de itch.io. Mientras esté vacío, el botón "Jugar" no sale.
const JUEGO = '';
if (JUEGO) {
    const boton = document.getElementById('juego');
    boton.href = JUEGO;
    boton.hidden = false;
}

let hora;
try { hora = sessionStorage.getItem('puerta'); } catch { /* sin almacenamiento */ }
if (hora === '314') {
    document.getElementById('cerrada').hidden = true;
    document.getElementById('abierta').hidden = false;
}
document.getElementById('renacer').addEventListener('click', () => Pasos.borrar());
