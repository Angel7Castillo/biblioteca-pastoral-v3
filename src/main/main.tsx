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

const isTauriDesktop =
  typeof window !== 'undefined' &&
  ('__TAURI_INTERNALS__' in window ||
    window.location.hostname === 'tauri.localhost' ||
    window.location.protocol === 'tauri:');

if ('serviceWorker' in navigator) {
  if (isTauriDesktop) {
    // En Tauri Desktop los assets ya son 100% locales. Un Service Worker en WebView2
    // intercepta fetch('http://tauri.localhost/') fuera del protocolo custom y choca con IIS/localhost:80.
    window.addEventListener('load', () => {
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
        .catch(() => {});
      if ('caches' in window) {
        void caches
          .keys()
          .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
          .catch(() => {});
      }
    });
  } else if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('./sw.js').catch(() => {
        // Fallo silencioso si el entorno no soporta Service Workers
      });
    });
  }
}
