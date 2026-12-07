# Checklist Maestro de Entrega — Sistema BIG (Biblioteca Pastoral v3)

> Usa este checklist como **Quality Gate final** antes de dar por cerrada una versión o desplegar a producción.

---

## Fase 1 — Requisitos y SDD
- [ ] `spec.md` está actualizado y coincide con el comportamiento real del sistema.
- [ ] Todos los requisitos *Must have* del MVP (MoSCoW) están completos y validados.
- [ ] Los criterios de aceptación Given / When / Then pasan sin excepciones.

## Fase 2 — Arquitectura y Contexto
- [ ] Se respeta Clean Architecture (`domain / application / infrastructure / main`).
- [ ] **Test de Asimetría**: `domain` y `application` no importan nada de `infrastructure`.
- [ ] `AGENTS.md` refleja los comandos, stack y reglas reales del repositorio.

## Fase 3 — Implementación y UX
- [ ] Estados de UI completos (vacío, cargando, error, éxito) y diseño responsive.
- [ ] Contratos de datos / esquemas Zod sincronizados con el código.
- [ ] Código limpio: sin `console.log`, sin código muerto y cumpliendo SOLID / KISS / DRY / YAGNI.

## Fase 4 — Calidad, Testing y Ojos
- [ ] Suite completa en verde (Unit + Integration + E2E críticos).
- [ ] Cobertura `>= 80%` global y `100%` en reglas críticas de negocio (aislamiento multi-perfil y migración v1/v2 → v3).
- [ ] Verificación visual realizada en navegador real sin errores en consola.
- [ ] Observabilidad configurada (logs estructurados + monitoreo de errores opcional).

## Fase 5 — Seguridad (OWASP)
- [ ] Cero secretos, tokens, keystores ni archivos `.env` en el repositorio.
- [ ] Validación de esquemas Zod activa en todas las entradas, backups y respuestas externas.
- [ ] Sanitización estricta contra XSS en el editor enriquecido y vistas de lectura/púlpito.
- [ ] Auditoría de dependencias (`npm audit`) sin vulnerabilidades críticas/altas.

## Fase 6 — Infraestructura, GitHub y Entrega Profesional
- [ ] Repositorio en GitHub limpio: rama `main` estable, `.gitignore` correcto, historial con Conventional Commits y sin archivos basura.
- [ ] `README.md` y `CHANGELOG.md` completos: otro programador puede clonar, copiar `.env.example`, instalar y levantar la app + tests sin preguntar nada.
- [ ] Cero rutas absolutas o dependencias de la máquina local en el código o scripts.
- [ ] Esquema IndexedDB versionado, índices verificados y backups v3 + importador v1/v2 probados.
- [ ] Pipeline CI/CD en verde (lint, tipos, tests, seguridad y build).
- [ ] `.env.example` completo y actualizado con todas las variables requeridas.
