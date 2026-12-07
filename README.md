# Biblioteca Pastoral v3

> Suite pastoral **Offline-First**, 100% libre y gratuita para la obra cristiana: estudio bíblico multiversión, Concordancia Strong Hebreo/Griego, series y calendario de predicación, editor homilético enriquecido, exportación a PDF/DOCX/Markdown y Modo Púlpito.

Desarrollado por **Tech Service — Desarrollo de Aplicaciones** (Ángel Castillo · *"Tecnología al Servicio de la Obra Cristiana"*, Romanos 12:6-8).

---

## Arquitectura y Stack

- **Arquitectura**: Clean Architecture (`src/domain`, `src/application`, `src/infrastructure`, `src/main`)
- **Stack**: TypeScript (`strict`) · React · Vite · Tailwind CSS v4 · Tiptap · Zod · SQLite (FTS5) · Vitest · Playwright
- **Plataformas**: Web PWA · Windows Desktop (Tauri 2.0) · Android (Capacitor)
- **Especificación funcional (SDD)**: Ver [`spec.md`](./spec.md)
- **Guía para agentes y colaboradores**: Ver [`AGENTS.md`](./AGENTS.md)

---

## Prerrequisitos

- Node.js `>= 20` y npm `>= 10`
- Git
- *(Opcional para builds nativos)* Rust + Tauri CLI (Windows) / Android SDK + JDK 17+ (Android)

---

## Instalación y Arranque Local (desde cero)

```bash
# 1. Clonar el repositorio
git clone <URL_DEL_REPOSITORIO>
cd biblioteca-pastoral-v3

# 2. Configurar variables de entorno (opcionales)
cp .env.example .env

# 3. Instalar dependencias
npm install

# 4. Iniciar en modo desarrollo
npm run dev
```

La aplicación quedará disponible en: `http://localhost:5173`

---

## Variables de Entorno

Todas las variables opcionales están documentadas en [`.env.example`](./.env.example):

| Variable | Requerida | Descripción |
| :--- | :---: | :--- |
| `VITE_BIBLE_API_BASE_URL` | No | Endpoint opcional para traducciones online adicionales (la app funciona 100% offline con `RVR1909`). |
| `VITE_SENTRY_DSN` | No | DSN opcional de Sentry para monitoreo de errores en producción (desactivado por defecto). |

---

## Scripts y Calidad

```bash
npm test                 # Suite de tests unitarios e integración (Vitest)
npm run test:coverage    # Tests con reporte de cobertura (>= 80%)
npm run test:e2e         # Tests End-to-End y verificación visual (Playwright)
npm run lint             # Linter y formato
npm run typecheck        # Verificación estricta de tipos TypeScript
npm run build            # Compilación de producción
```

---

## Estructura del Proyecto

```text
.
├── docs/                # Documentación técnica y checklist de entrega
├── src/
│   ├── domain/          # Entidades, Value Objects y reglas de negocio puras
│   ├── application/     # Casos de uso, DTOs Zod y Puertos
│   ├── infrastructure/  # Adaptadores (IndexedDB, Biblias, Strong, Exportadores, UI)
│   └── main/            # Composition Root y arranque
├── tests/               # Tests unitarios, integración y E2E
├── .env.example         # Plantilla de variables de entorno
├── AGENTS.md            # Reglas y contexto para agentes IA
├── CHANGELOG.md         # Historial de cambios por versión
└── spec.md              # Especificación viva (SDD)
```

---

## Flujo de Trabajo en Git y Contribución

- Rama principal estable: `main`.
- Crear ramas por tarea: `feat/<nombre>`, `fix/<nombre>`, `docs/<nombre>`, `refactor/<nombre>`.
- Usar **Conventional Commits**: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
- Todo cambio debe mantener lint, verificación de tipos y tests en verde.

---

## Licencia y Uso

Software 100% libre y gratuito para la obra cristiana, sin anuncios y con privacidad local total.
