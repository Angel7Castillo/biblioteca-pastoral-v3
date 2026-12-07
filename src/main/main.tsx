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
