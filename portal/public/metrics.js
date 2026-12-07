(() => {
  const authForm = document.getElementById('authForm');
  const authCard = document.getElementById('authCard');
  const authStatus = document.getElementById('authStatus');
  const dashboard = document.getElementById('dashboard');
  const surveysBody = document.getElementById('surveysBody');
  if (!authForm || !authCard || !authStatus || !dashboard || !surveysBody) return;

  const createCell = (text) => {
    const td = document.createElement('td');
    td.textContent = text || '-';
    return td;
  };

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const tokenInput = document.getElementById('adminToken');
    const token = tokenInput instanceof HTMLInputElement ? tokenInput.value.trim() : '';
    authStatus.className = 'status-msg';

    try {
      const resp = await fetch('/api/metrics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await resp.json();
      if (!resp.ok) {
        authStatus.textContent = json.error || 'Token inválido o no configurado.';
        authStatus.className = 'status-msg err';
        return;
      }

      document.getElementById('kpiVisits').textContent = String(json.summary.totalVisits);
      document.getElementById('kpiStore').textContent = String(json.summary.storeClicks);
      document.getElementById('kpiDemo').textContent = String(json.summary.demoVisits);
      document.getElementById('kpiSurveys').textContent = String(json.summary.totalSurveys);

      surveysBody.innerHTML = '';
      for (const item of json.surveys) {
        const tr = document.createElement('tr');
        tr.appendChild(createCell((item.timestamp || '').slice(0, 10)));
        tr.appendChild(createCell(item.nombre));
        tr.appendChild(createCell(item.rol));
        tr.appendChild(createCell(item.iglesia));
        tr.appendChild(createCell(item.pais));
        tr.appendChild(createCell(`${item.valoracion}/5`));
        tr.appendChild(createCell(item.sugerencias));
        surveysBody.appendChild(tr);
      }

      authCard.style.display = 'none';
      dashboard.style.display = 'block';
    } catch {
      authStatus.textContent = 'No se pudo conectar con el servidor de métricas.';
      authStatus.className = 'status-msg err';
    }
  });
})();
