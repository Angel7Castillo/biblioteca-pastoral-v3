(() => {
  const sendVisit = (path, referrer) => {
    fetch('/api/visita', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, referrer }),
      keepalive: true,
    }).catch(() => {});
  };

  sendVisit(window.location.pathname, document.referrer || 'Directo');

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('.btn-store-microsoft') : null;
    if (target) {
      sendVisit('/store/microsoft', window.location.href);
    }
  });
})();
