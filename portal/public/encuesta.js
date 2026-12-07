(() => {
  const form = document.getElementById('surveyForm');
  const statusEl = document.getElementById('surveyStatus');
  if (!form || !statusEl) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusEl.className = 'status-msg';
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const resp = await fetch('/api/encuesta/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await resp.json();
      if (!resp.ok) {
        statusEl.textContent = json.error || 'No se pudo enviar la encuesta.';
        statusEl.className = 'status-msg err';
        return;
      }
      form.reset();
      statusEl.textContent = '¡Gracias por compartir tu experiencia! Tu encuesta fue registrada.';
      statusEl.className = 'status-msg ok';
    } catch {
      statusEl.textContent = 'Error de conexión al enviar la encuesta.';
      statusEl.className = 'status-msg err';
    }
  });
})();
