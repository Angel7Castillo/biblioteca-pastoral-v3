# Changelog — Biblioteca Pastoral v3

Todos los cambios relevantes de **Biblioteca Pastoral v3** (`com.techservice.bibliotecapastoral`) se documentan en este archivo siguiendo [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Conventional Commits](https://www.conventionalcommits.org/).

## [Unreleased]

### Fase 1 — Especificación y Base BIG
- Inicialización limpia del proyecto Biblioteca Pastoral v3 desde cero siguiendo el Sistema BIG (Camino B).
- Creación de [`spec.md`](./spec.md), [`AGENTS.md`](./AGENTS.md), [`README.md`](./README.md), [`docs/CHECKLIST_ENTREGA.md`](./docs/CHECKLIST_ENTREGA.md), `.gitignore` y `.env.example`.
- Aprobación de **Gate 1** con stack decidido: TypeScript (`strict`), React, Vite, Tailwind CSS v4, Tiptap, SQLite Real + FTS5 y Módulo Web de acompañamiento (Encuesta + Panel de Métricas).

### Fase 2 — Arquitectura Limpia y Test de Asimetría
- Configuración de TypeScript `strict`, Vite 6, Tailwind CSS v4, ESLint 9 (con `no-restricted-imports` por capa) y Vitest 3 con cobertura V8 (`>= 80%`).
- Implementación del núcleo `src/domain/` sin dependencias externas (`BibleRef`, `TeachingStatus`, `BibleVersion`, `MinisterProfile`, `Series`, `Teaching`, `BibleNote`, `StrongEntry`, errores de dominio).
- Definición de puertos puros en `src/application/ports/` (`IMinisterProfileRepository`, `ISeriesRepository`, `ITeachingRepository`, `IBibleNoteRepository`, `IBibleRepository`, `IStrongConcordanceRepository`, `IDocumentExporter`, `ISqlStorageEngine`).
- Verificación del **Test de Asimetría** (`npm run typecheck:core` y `tests/architecture/asymmetry.test.ts`) con 100% de cobertura de líneas/funciones en `src/domain/`.
