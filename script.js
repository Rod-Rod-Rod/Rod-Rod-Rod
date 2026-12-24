// Los mensajes del formulario llegan por Formspree (ver INSTRUCCIONES-CONTACTO.md).
const contactForm = document.getElementById('contactForm');
const submitBtn = document.getElementById('submitBtn');
const formMessage = document.getElementById('formMessage');

function mostrar(texto, tipo) {
    formMessage.textContent = texto;
    formMessage.className = tipo;
}

contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(contactForm));
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';
    mostrar('', '');

    try {
        const respuesta = await fetch(contactForm.action, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ ...datos, _replyto: datos.email, _subject: datos.subject })
        });
        if (!respuesta.ok) throw new Error(respuesta.status);
        mostrar('Mensaje enviado. Te contactaré pronto.', 'bien');
        contactForm.reset();
    } catch {
        mostrar('No se pudo enviar. Intenta de nuevo o escríbeme a personalwork.rod@gmail.com.', 'mal');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Enviar mensaje';
    }
});
