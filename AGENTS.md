# AGENTS.md — Contexto y Reglas para Agentes (Biblioteca Pastoral v3)

> **Basado en**: Sistema BIG — Fase 2 (`M024`, `M060`, `M061`)  
> **Producto**: Biblioteca Pastoral v3 (`com.techservice.bibliotecapastoral`) — 100% Libre y Gratuito para la Obra Cristiana (`Tech Service — Desarrollo de Aplicaciones · Ángel Castillo`).

---

## 1. Propósito del Proyecto
- **Descripción**: Suite pastoral Offline-First de estudio bíblico, exégesis Strong, planificación homilética (series y calendario), edición enriquecida, exportación multi-formato y Modo Púlpito con aislamiento multi-perfil local.
- **Fuente de verdad funcional**: Leer y actualizar [`spec.md`](./spec.md) antes de cambiar reglas de negocio, entidades o contratos.

---

## 2. Stack y Comandos Exactos
- **Lenguaje / Framework**: TypeScript (`"strict": true`) + React + Vite + Tailwind CSS v4 + Tiptap + Zod
- **Persistencia local**: SQLite Real + FTS5 (nativo en Windows Tauri / Android Capacitor; adaptador Web SQLite WASM / IndexedDB detrás de puertos Clean Architecture) con índices por `userId`
- **Empaquetado multiplataforma**: Web PWA + Tauri 2.0 (Windows `.msix`) + Capacitor (Android `.aab`/`.apk`)
- **Comandos** *(se activan a partir de Fase 2)*:
  - Instalar dependencias: `npm install`
  - Desarrollo local: `npm run dev`
  - Tests unitarios / integración: `npm test`
  - Tests + Cobertura (`>= 80%`): `npm run test:coverage`
  - Tests E2E (Playwright): `npm run test:e2e`
  - Lint y verificación de tipos: `npm run lint && npm run typecheck`
  - Build producción: `npm run build`

---

## 3. Arquitectura Obligatoria (Clean Architecture)
```text
src/
├── domain/          # Entidades, Value Objects, Excepciones y Puertos (0 imports externos)
├── application/     # Casos de uso y DTOs Zod (solo depende de domain)
├── infrastructure/  # Adaptadores (IndexedDB, Biblias, Strong, Exportadores, i18n, UI React)
└── main/            # Composition Root (inyección de dependencias y arranque)
```
- **Regla de Dependencia**: `domain` y `application` NUNCA importan nada de `infrastructure` ni de React/Vite/Tauri/Capacitor.
- **Test de Asimetría**: Si se elimina `infrastructure`, `domain` y `application` deben compilar y pasar todos sus tests unitarios.

---

## 4. Flujo de Trabajo Obligatorio (SDD + TDD)
1. **Spec primero**: Actualizar `spec.md` antes de añadir o cambiar funcionalidades.
2. **TDD**: Escribir test que falle (**RED**) → implementación mínima (**GREEN**) → refactorizar (**IMPROVE**).
3. **Cobertura mínima**: `>= 80%` global y `100%` en lógica crítica (aislamiento multi-perfil, migración v1/v2 → v3, referencias bíblicas).
4. **Verificación visual**: Para cambios de UI, verificar la app corriendo en navegador real (sin errores en consola).

---

## 5. Git, GitHub y Estándar de Entrega
- Trabajar siempre con **Git + GitHub** desde el inicio: rama `main` estable y ramas por tarea (`feat/...`, `fix/...`, `docs/...`, `refactor/...`).
- Usar **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`) en commits pequeños y atómicos.
- Mantener actualizados `README.md`, `.env.example` y `CHANGELOG.md` para que cualquier desarrollador pueda clonar, configurar y ejecutar la app y sus tests en su máquina sin dependencias locales.

---

## 6. Restricciones y Seguridad (Lo que NUNCA debes hacer)
- Nunca hardcodear secretos, API keys, contraseñas, keystores ni rutas locales (`C:\Users\...`, `T:\Proyectos\...`).
- Nunca desactivar modo estricto (`"strict": true`) ni saltarse hooks de Git (`--no-verify`).
- Nunca confiar en datos externos o backups importados: validar siempre con esquemas Zod y sanitizar HTML antes de renderizar.
- Nunca dejar `console.log`, `debugger` ni errores tragados silenciosamente.
- Mantener funciones `< 50` líneas, archivos `< 500` líneas (techo `< 800`) y principios SOLID / KISS / DRY / YAGNI.
- **Terminología Tech Service**: Prohibido usar *"Vitalicio"*, *"Vitalicia"* o *"Lifetime"* en textos visibles al usuario.
