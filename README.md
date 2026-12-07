# Biblioteca Pastoral

> Suite pastoral **Offline-First**, 100% libre y gratuita para la obra cristiana: estudio bíblico multiversión (`RVR1909` offline + respaldo online), Concordancia Strong Hebreo/Griego, series y calendario de predicación, editor homilético enriquecido, descarga directa de **PDF (A4)** con datos del autor y Modo Púlpito.

Desarrollado por **Tech Service — Desarrollo de Aplicaciones** (Ángel Castillo · *"Tecnología al Servicio de la Obra Cristiana"*, Romanos 12:6-8).

---

## Arquitectura y Stack

- **Arquitectura**: Clean Architecture (`src/domain`, `src/application`, `src/infrastructure`, `src/main`) con Test de Asimetría automatizado.
- **Stack**: TypeScript (`"strict": true`) · React 18 · Vite 6 · Tailwind CSS v4 · Tiptap · Zod · SQLite (`sql.js`) · jsPDF · Vitest · Playwright.
- **Distribución actual**:
  - **Windows Desktop (Tauri 2.0)** — publicación oficial en **Microsoft Store** (`com.techservice.bibliotecapastoral`).
  - **Web PWA (Demo en línea)** — disponible en `/app` con soporte offline (`manifest.webmanifest` + `sw.js`).
  - **Portal Web (`portal/`)** — página institucional con descarga exclusiva para Microsoft Store, acceso a la Demo en línea, encuesta ministerial (`/encuesta`) y panel de métricas protegido por entorno (`/m3tr1c4s`).
- **Especificación funcional (SDD)**: [`spec.md`](./spec.md)
- **Guía de ingeniería**: [`AGENTS.md`](./AGENTS.md)

---

## Prerrequisitos

- Node.js `>= 20` y npm `>= 10`
- Git
- *(Opcional para compilar instalador nativo Windows)* Rust (`cargo`) + Tauri CLI 2

---

## Instalación y Arranque Local (desde cero)

```bash
# 1. Clonar el repositorio
git clone https://github.com/Angel7Castillo/biblioteca-pastoral-v3.git
cd biblioteca-pastoral-v3

# 2. Configurar variables de entorno (opcionales para la app; requeridas solo para /m3tr1c4s)
cp .env.example .env

# 3. Instalar dependencias
npm install

# 4. Iniciar la aplicación en modo desarrollo
npm run dev
```

La aplicación quedará disponible en `http://localhost:5173`.

---

## Portal Web (`/`, `/encuesta`, `/m3tr1c4s`, `/app`)

```bash
# Compilar la demo web en dist/
npm run build

# Definir token administrativo y URL de Microsoft Store y levantar el portal
PORTAL_ADMIN_TOKEN="tu-token-seguro" PORTAL_MS_STORE_URL="https://apps.microsoft.com/..." npm run portal:start
```

---

## Empaquetado Windows (Tauri 2.0)

```bash
# Desarrollo en ventana nativa Windows
npm run tauri:dev

# Compilar instaladores Windows (.msi / .exe NSIS)
npm run tauri:build
```

Los iconos oficiales y configuración de ventana con CSP estricto residen en `src-tauri/`.

---

## Scripts de Calidad y CI/CD

```bash
npm run typecheck        # Verificación estricta de tipos TypeScript
npm run typecheck:core   # Test de Asimetría (domain + application sin infrastructure)
npm run lint             # ESLint 9 con reglas de fronteras por capa
npm test                 # Suite unitaria e integración (Vitest)
npm run test:coverage    # Cobertura V8 (>= 80%)
npm run test:e2e         # Flujos críticos en navegador real (Playwright)
npm run build            # Compilación de producción
```

El pipeline automático en [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) ejecuta todas estas comprobaciones más `npm audit --omit=optional` en cada push/PR.

---

## Variables de Entorno

Documentadas en [`.env.example`](./.env.example):

| Variable | Requerida | Descripción |
| :--- | :---: | :--- |
| `VITE_BIBLE_API_BASE_URL` | No | Endpoint opcional para traducciones online adicionales (`RVR1909` funciona 100% offline). |
| `VITE_SENTRY_DSN` | No | DSN opcional para reporte de errores en producción. |
| `PORTAL_PORT` / `PORTAL_HOST` | No | Puerto (`4173`) y host (`127.0.0.1`) de `portal/server.mjs`. |
| `PORTAL_ADMIN_TOKEN` | Solo `/m3tr1c4s` | Token Bearer para consultar `GET /api/metrics`. Si falta, falla cerrado (`503`). |
| `PORTAL_MS_STORE_URL` | No | URL de la ficha oficial de Microsoft Store. |
| `PORTAL_DATA_DIR` | No | Carpeta donde se guardan visitas y encuestas (`portal/data` por defecto). |

---

## Licencia y Uso

Software **100% libre y gratuito** para la obra cristiana, sin anuncios y con privacidad local total.
