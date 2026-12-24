let hora;
try { hora = sessionStorage.getItem('puerta'); } catch { /* sin almacenamiento */ }
if (hora === '314') {
    document.getElementById('cerrada').hidden = true;
    document.getElementById('abierta').hidden = false;
}
document.getElementById('renacer').addEventListener('click', () => Pasos.borrar());
