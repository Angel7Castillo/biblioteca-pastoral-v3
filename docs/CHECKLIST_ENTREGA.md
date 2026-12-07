# Checklist Maestro de Entrega — Sistema BIG (Biblioteca Pastoral v3)

> Quality Gate final verificado para el lanzamiento `v3.0.0`.

---

## Fase 1 — Requisitos y SDD
- [x] `spec.md` está actualizado y coincide con el comportamiento real del sistema.
- [x] Todos los requisitos *Must have* del MVP (MoSCoW) están completos y validados.
- [x] Los criterios de aceptación Given / When / Then pasan sin excepciones.

## Fase 2 — Arquitectura y Contexto
- [x] Se respeta Clean Architecture (`domain / application / infrastructure / main`).
- [x] **Test de Asimetría**: `domain` y `application` no importan nada de `infrastructure` (`npm run typecheck:core`).
- [x] `AGENTS.md` refleja los comandos, stack y reglas reales del repositorio.

## Fase 3 — Implementación y UX
- [x] Estados de UI completos (vacío, cargando, error, éxito) y diseño responsive sin scroll horizontal.
- [x] Contratos de datos / esquemas Zod sincronizados con el código.
- [x] Código limpio: sin `console.log`, sin código muerto y cumpliendo SOLID / KISS / DRY / YAGNI.

## Fase 4 — Calidad, Testing y Ojos
- [x] Suite completa en verde (Unit + Integration + E2E críticos en Chromium).
- [x] Cobertura `>= 80%` global y `100%` en reglas críticas de negocio (aislamiento multi-perfil y migración v1/v2 → v3).
- [x] Verificación visual realizada en navegador real sin errores en consola.
- [x] Observabilidad configurada (logs estructurados + monitoreo de errores opcional).

## Fase 5 — Seguridad (OWASP)
- [x] Cero secretos, tokens, keystores ni archivos `.env` en el repositorio.
- [x] Validación de esquemas Zod activa en todas las entradas, backups y respuestas externas.
- [x] Sanitización estricta contra XSS en el editor enriquecido y vistas de lectura/púlpito.
- [x] Auditoría de dependencias (`npm audit --omit=optional`) con 0 vulnerabilidades.

## Fase 6 — Infraestructura, GitHub y Entrega Profesional
- [x] Repositorio en GitHub limpio: rama `main` estable, `.gitignore` correcto, historial con Conventional Commits y sin archivos basura.
- [x] `README.md` y `CHANGELOG.md` completos para clonar, configurar y levantar la app + portal + tests sin ayuda externa.
- [x] Cero rutas absolutas o dependencias de la máquina local en el código o scripts.
- [x] Esquema SQLite versionado, índices verificados y backups v3 + importador v1/v2 probados.
- [x] Pipeline CI/CD configurado en `.github/workflows/ci.yml` (lint, tipos, tests, seguridad y build).
- [x] `.env.example` completo y actualizado con todas las variables de la app y del portal (`/m3tr1c4s`).
