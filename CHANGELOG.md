# Changelog — Biblioteca Pastoral

Todos los cambios relevantes de **Biblioteca Pastoral** (`com.techservice.bibliotecapastoral`) se documentan siguiendo [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Conventional Commits](https://www.conventionalcommits.org/).

## [3.0.0] — 2026-12-07

### Fase 1 — Especificación y Base BIG
- Inicialización limpia desde cero siguiendo el Sistema BIG (Camino B).
- Creación de [`spec.md`](./spec.md), [`AGENTS.md`](./AGENTS.md), [`README.md`](./README.md), [`docs/CHECKLIST_ENTREGA.md`](./docs/CHECKLIST_ENTREGA.md), `.gitignore` y `.env.example`.

### Fase 2 — Arquitectura Limpia y Test de Asimetría
- Configuración de TypeScript `strict`, Vite 6, Tailwind CSS v4, ESLint 9 (`no-restricted-imports` por capa) y Vitest con cobertura V8 (`>= 80%`).
- Núcleo `src/domain/` sin dependencias externas y puertos puros en `src/application/ports/`.
- Verificación del **Test de Asimetría** (`npm run typecheck:core` y `tests/architecture/asymmetry.test.ts`).

### Fase 3 — MVP y Slices Verticales 1–3
- Persistencia SQLite local (`sql.js`) con aislamiento multi-perfil (`userId`), CRUD de bosquejos, series, calendario, notas bíblicas y respaldo v3 con migración retrocompatible v1/v2.
- Biblia `RVR1909` 100% offline + consulta híbrida online (`Bolls`) con caché LRU y Concordancia Strong offline.
- Editor enriquecido Tiptap, Modo Púlpito (Claro/Oscuro/Sepia) y soporte en 6 idiomas (`es`, `en`, `pt`, `de`, `fr`, `hi`).

### Fase 4 — Calidad, Testing E2E y Observabilidad
- Pruebas E2E en Playwright Chromium, verificación visual en navegador real (Modo Claro/Oscuro Tailwind v4) y telemetría local sin secretos.

### Fase 5 — Seguridad OWASP Top 10, Identidad Visual y Mejoras UX
- Remediación OWASP completa (`zod@^4.6.7`, `vitest@^5.1.2`, 0 vulnerabilidades en `npm audit --omit=optional`, guardas anti-BOLA, DOMPurify, CSP estricto, límite de 10 MB y protección prototype-pollution en backups, CSPRNG).
- Identidad visual oficial **Midnight Sapphire & Oro** con escudo de V2 y título limpio `Biblioteca Pastoral`.
- Navegación responsive sin scroll horizontal (sidebar colapsable + barra inferior móvil con menú *Más*).
- Vista independiente de Lista y Editor de bosquejos, creación/edición de series en línea, selector explícito de bosquejo destino, notas buscables/insertables, modal de perfil ministerial (datos de autor) y **descarga directa de PDF real en A4** con `jsPDF`.

### Fase 6 — Infraestructura, CI/CD, Windows Tauri 2.0 y Portal Web
- Pipeline CI/CD en GitHub Actions (`.github/workflows/ci.yml`).
- Soporte PWA 100% offline (`public/manifest.webmanifest` + `public/sw.js`).
- Empaquetado nativo Windows con Tauri 2.0 (`src-tauri/`) con CSP estricto e iconos oficiales de Microsoft Store.
- Portal Web rediseñado (`portal/`) enfocado exclusivamente en descarga oficial de **Microsoft Store (Windows)** + **Demo en Línea (`/app`)**, encuesta ministerial (`/encuesta`) y panel de métricas (`/m3tr1c4s`) protegido por `PORTAL_ADMIN_TOKEN`.
