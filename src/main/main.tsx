import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@infrastructure/ui/App';
import { installGlobalErrorHandlers } from '@infrastructure/observability/telemetry';
import '@infrastructure/ui/styles/index.css';

installGlobalErrorHandlers();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('No se encontró el elemento #root para montar Biblioteca Pastoral v3.');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => {
      // Fallo silencioso si el entorno (ej. WebView local) no soporta Service Workers
    });
  });
}
