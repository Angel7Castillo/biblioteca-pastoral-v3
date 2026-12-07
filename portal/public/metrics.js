(() => {
  const authForm = document.getElementById('authForm');
  const authCard = document.getElementById('authCard');
  const authStatus = document.getElementById('authStatus');
  const dashboard = document.getElementById('dashboard');
  if (!authForm || !authCard || !authStatus || !dashboard) return;

  let activeToken = '';
  let lastPayload = null;

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(value);
  };

  function createBarList(containerId, items, goldAccent = false) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.textContent = '';
    if (!items || items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'chart-empty';
      empty.textContent = 'Aún no hay respuestas registradas.';
      container.appendChild(empty);
      return;
    }
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'bar-row';

      const head = document.createElement('div');
      head.className = 'bar-head';
      const label = document.createElement('span');
      label.textContent = item.label;
      const meta = document.createElement('strong');
      meta.textContent = `${item.count} (${item.pct}%)`;
      head.append(label, meta);

      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = goldAccent ? 'bar-fill bar-fill-gold' : 'bar-fill';
      fill.style.width = `${Math.min(100, Math.max(0, item.pct))}%`;
      track.appendChild(fill);

      row.append(head, track);
      container.appendChild(row);
    }
  }

  function populateSelect(selectId, defaultLabel, values) {
    const sel = document.getElementById(selectId);
    if (!(sel instanceof HTMLSelectElement)) return;
    const prev = sel.value;
    sel.textContent = '';
    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = defaultLabel;
    sel.appendChild(allOpt);
    for (const val of values) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      sel.appendChild(opt);
    }
    sel.value = values.includes(prev) ? prev : '';
  }

  function getFilteredSurveys() {
    if (!lastPayload) return [];
    const roleEl = document.getElementById('filterRole');
    const intentEl = document.getElementById('filterIntent');
    const emailEl = document.getElementById('filterEmailOnly');
    const roleVal = roleEl instanceof HTMLSelectElement ? roleEl.value : '';
    const intentVal = intentEl instanceof HTMLSelectElement ? intentEl.value : '';
    const emailOnly = emailEl instanceof HTMLInputElement ? emailEl.checked : false;

    return lastPayload.surveys.filter((item) => {
      if (roleVal && item.rol !== roleVal) return false;
      if (intentVal && item.intencionUso !== intentVal) return false;
      if (emailOnly && !(item.email && item.email.trim())) return false;
      return true;
    });
  }

  function renderVoiceAndTable() {
    const filtered = getFilteredSurveys();
    setText('filterSummary', `Mostrando ${filtered.length} de ${lastPayload ? lastPayload.surveys.length : 0} respuestas`);

    const voiceGrid = document.getElementById('voiceGrid');
    if (voiceGrid) {
      voiceGrid.textContent = '';
      const withQuotes = filtered.filter((s) => s.frustracionActual || s.funcionDeseada || s.sugerencias);
      if (withQuotes.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'chart-empty';
        empty.textContent = 'Sin comentarios abiertos para el filtro actual.';
        voiceGrid.appendChild(empty);
      } else {
        for (const item of withQuotes.slice(0, 12)) {
          const card = document.createElement('article');
          card.className = 'voice-card';
          const meta = document.createElement('div');
          meta.className = 'voice-meta';
          meta.textContent = `${item.rol || 'Sin rol'} · ${item.pais || 'Sin país'} · ${(item.timestamp || '').slice(0, 10)}`;
          card.appendChild(meta);

          if (item.frustracionActual) {
            const p = document.createElement('p');
            p.textContent = `Frustración hoy: "${item.frustracionActual}"`;
            card.appendChild(p);
          }
          if (item.funcionDeseada || item.sugerencias) {
            const p = document.createElement('p');
            p.className = 'voice-wish';
            p.textContent = `Función pedida: "${item.funcionDeseada || item.sugerencias}"`;
            card.appendChild(p);
          }
          voiceGrid.appendChild(card);
        }
      }
    }

    const tbody = document.getElementById('surveysBody');
    if (!tbody) return;
    tbody.textContent = '';
    for (const item of filtered) {
      const tr = document.createElement('tr');
      const cells = [
        (item.timestamp || '').slice(0, 10),
        `${item.nombre || 'Anónimo'} (${item.rol || '-'})`,
        item.frecuencia || '-',
        Array.isArray(item.herramientasActuales) && item.herramientasActuales.length
          ? item.herramientasActuales.join(', ')
          : '-',
        item.intencionUso || '-',
        item.email || '-',
      ];
      for (const text of cells) {
        const td = document.createElement('td');
        td.textContent = text;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }

  function renderDashboard(json) {
    lastPayload = json;
    const { summary, distributions } = json;
    setText('kpiSurveys', summary.totalSurveys);
    setText('kpiConversion', `${summary.surveyConversionPct}% de visitas`);
    setText('kpiAdoption', `${summary.adoptionRatePct}%`);
    setText('kpiTopRole', summary.topRole.label);
    setText('kpiTopRoleSub', `${summary.topRole.count} (${summary.topRole.pct}%)`);
    setText('kpiTopPain', summary.topPain.label);
    setText('kpiTopPainSub', `${summary.topPain.count} menciones (${summary.topPain.pct}%)`);
    setText('kpiVisits', summary.totalVisits);
    setText('kpiStore', summary.storeClicks);
    setText('kpiDemo', summary.demoVisits);
    setText('kpiContacts', summary.contactsCount);

    createBarList('chartIntent', distributions.intencionUso, true);
    createBarList('chartRoles', distributions.roles);
    createBarList('chartTools', distributions.herramientasActuales);
    createBarList('chartPains', distributions.dolores);
    createBarList('chartFeatures', distributions.funcionesValoradas, true);
    createBarList('chartStudy', distributions.estudioProfundo);
    createBarList('chartPulpit', distributions.usoEnPulpito);

    populateSelect('filterRole', 'Todos los roles', distributions.roles.map((r) => r.label));
    populateSelect('filterIntent', 'Todas las intenciones', distributions.intencionUso.map((i) => i.label));
    renderVoiceAndTable();
  }

  function safeCsvCell(value) {
    const raw = Array.isArray(value) ? value.join(' | ') : String(value ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${neutralized.replace(/"/g, '""')}"`;
  }

  function triggerDownload(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function loadMetrics(token) {
    const resp = await fetch('/api/metrics', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await resp.json();
    if (!resp.ok) {
      throw new Error(json.error || 'Token inválido o no configurado.');
    }
    renderDashboard(json);
  }

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const tokenInput = document.getElementById('adminToken');
    const token = tokenInput instanceof HTMLInputElement ? tokenInput.value.trim() : '';
    authStatus.className = 'status-msg';
    try {
      await loadMetrics(token);
      activeToken = token;
      authCard.style.display = 'none';
      dashboard.classList.remove('dashboard-hidden');
    } catch (err) {
      authStatus.textContent = err instanceof Error ? err.message : 'Error al cargar métricas.';
      authStatus.className = 'status-msg err';
    }
  });

  document.getElementById('filterRole')?.addEventListener('change', renderVoiceAndTable);
  document.getElementById('filterIntent')?.addEventListener('change', renderVoiceAndTable);
  document.getElementById('filterEmailOnly')?.addEventListener('change', renderVoiceAndTable);
  document.getElementById('btnRefresh')?.addEventListener('click', () => {
    if (activeToken) void loadMetrics(activeToken);
  });

  document.getElementById('btnExportCsv')?.addEventListener('click', () => {
    const rows = getFilteredSurveys();
    const headers = [
      'fecha', 'rol', 'frecuencia', 'nombre', 'pais', 'iglesia',
      'herramientasActuales', 'estudioProfundo', 'usoEnPulpito',
      'dolores', 'frustracionActual', 'intencionUso',
      'funcionesValoradas', 'funcionDeseada', 'email',
    ];
    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push(headers.map((h) => safeCsvCell(h === 'fecha' ? r.timestamp : r[h])).join(','));
    }
    triggerDownload(`\uFEFF${lines.join('\r\n')}`, 'investigacion-biblioteca-pastoral.csv', 'text/csv;charset=utf-8');
  });

  document.getElementById('btnExportJson')?.addEventListener('click', () => {
    if (!lastPayload) return;
    triggerDownload(JSON.stringify(lastPayload, null, 2), 'investigacion-biblioteca-pastoral.json', 'application/json');
  });
})();
