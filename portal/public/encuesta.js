(() => {
  const form = document.getElementById('surveyForm');
  const statusEl = document.getElementById('surveyStatus');
  if (!(form instanceof HTMLFormElement) || !statusEl) return;

  function buildPayload(formEl) {
    const fd = new FormData(formEl);
    return {
      rol: String(fd.get('rol') || ''),
      frecuencia: String(fd.get('frecuencia') || ''),
      nombre: String(fd.get('nombre') || ''),
      pais: String(fd.get('pais') || ''),
      iglesia: String(fd.get('iglesia') || ''),
      herramientasActuales: fd.getAll('herramientasActuales').map(String),
      estudioProfundo: String(fd.get('estudioProfundo') || ''),
      usoEnPulpito: String(fd.get('usoEnPulpito') || ''),
      dolores: fd.getAll('dolores').map(String),
      frustracionActual: String(fd.get('frustracionActual') || ''),
      intencionUso: String(fd.get('intencionUso') || ''),
      funcionesValoradas: fd.getAll('funcionesValoradas').map(String),
      funcionDeseada: String(fd.get('funcionDeseada') || ''),
      email: String(fd.get('email') || ''),
    };
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusEl.className = 'status-msg';
    const payload = buildPayload(form);

    try {
      const resp = await fetch('/api/encuesta/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await resp.json();
      if (!resp.ok) {
        statusEl.textContent = json.error || 'No se pudo enviar la encuesta.';
        statusEl.className = 'status-msg err';
        return;
      }
      form.reset();
      statusEl.textContent =
        '¡Muchas gracias por participar! Tus respuestas ayudan a construir una mejor Biblioteca Pastoral gratuita. Puedes probar la Demo en Línea ahora mismo.';
      statusEl.className = 'status-msg ok';
      statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch {
      statusEl.textContent = 'Error de conexión al enviar la encuesta.';
      statusEl.className = 'status-msg err';
    }
  });
})();
