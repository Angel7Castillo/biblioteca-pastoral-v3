# Especificación del Proyecto (SDD) — Biblioteca Pastoral v3

> **Metodología**: Sistema BIG — Fase 1 (`M017`, `M018`, `M102`) · **Nivel SDD**: Spec-Anchored  
> **Estado**: `Aprobado (Gate 1)` · **Versión objetivo**: `3.0.0`  
> **Identificador de Paquete (`applicationId`)**: `com.techservice.bibliotecapastoral`  
> **Marca y Autoría**: Tech Service — Desarrollo de Aplicaciones (`Tech Service` · Ángel Castillo · `servicios.angelcastillo@gmail.com` · *"Tecnología al Servicio de la Obra Cristiana"*, Romanos 12:6-8)  
> **Naturaleza del Software**: 100% Libre y Gratuito para la Obra Cristiana (sin costo, sin anuncios, privacidad 100% local).

---

## 1. Problema y Objetivo

- **Problema que resuelve**: Pastores, maestros y predicadores necesitan estudiar las Escrituras con rigor exegético (comparación de traducciones, Concordancia Strong Hebreo/Griego, notas por versículo), organizar series y calendarios de predicación, redactar bosquejos estructurados y predicar desde un Modo Púlpito limpio **sin depender de internet ni exponer sus datos en la nube**. La v2 demostró valor real en producción, pero arrastra limitaciones estructurales: almacenamiento basado en `localStorage` (~5 MB de techo), respaldos JSON que no incluyen notas bíblicas ni perfiles, CSS monolítico difícil de mantener y ausencia de calendario de predicación, gestión avanzada de series y exportación multi-formato (PDF/DOCX/Markdown).
- **Usuario objetivo (Personas)**:
  - **Pastor / Predicador local**: Prepara sermones semanales, organiza series anuales y predica desde laptop, tablet o celular en Modo Púlpito.
  - **Maestro de Escuela Bíblica / Líder de grupo**: Realiza estudio exegético con Concordancia Strong, guarda notas por versículo y exporta guías de estudio para imprimir o compartir.
  - **Familia / Equipo ministerial en un mismo dispositivo**: Varios ministros comparten el mismo equipo y requieren aislamiento total de perfiles locales (*Multi-Tenant Local*).
- **Propuesta de valor**: Una suite pastoral **Offline-First** rápida, moderna y sin límites artificiales de almacenamiento, capaz de importar íntegramente los respaldos de v1 y v2 sin pérdida de datos, ofreciendo en un solo lugar estudio bíblico profundo, planificación homilética (series + calendario), edición enriquecida, exportación profesional y Modo Púlpito.

---

## 2. Alcance del MVP v3.0 (Matriz MoSCoW)

Se parte desde cero aplicando Clean Architecture estricta y extrayendo únicamente el conocimiento de dominio de v2 (cero código legacy ni deuda técnica).

| Prioridad | Funcionalidad | Origen vs v2 | Notas / Límite |
| :--- | :--- | :--- | :--- |
| **Must have (v3.0)** | **Persistencia local escalable (SQLite Real + FTS5)** | Mejora crítica | Reemplaza `localStorage` (~5 MB) por **SQLite real con FTS5** (archivo `.db` nativo en Windows Tauri / Android Capacitor y SQLite WASM/OPFS + fallback IndexedDB en Web PWA). Búsqueda instantánea `< 10 ms` y aislamiento estricto por `userId`. |
| **Must have (v3.0)** | **Gestión completa de Enseñanzas/Bosquejos** | Conservado + Mejorado | CRUD, estados (`DRAFT`, `IN_PROGRESS`, `COMPLETED`, `ARCHIVED`), favoritos, etiquetas, referencias bíblicas, conteo de palabras y búsqueda rápida. |
| **Must have (v3.0)** | **Editor Enriquecido Homilético Moderno (Tiptap)** | Mejorado | Editor profesional basado en **Tiptap (ProseMirror)** con bloques nativos para citas bíblicas, léxico Strong, ilustraciones y aplicación práctica, autoguardado seguro y salida limpia a Markdown/DOCX/PDF. |
| **Must have (v3.0)** | **Lector Bíblico Híbrido Multiversión + Comparador Paralelo** | Conservado + Mejorado | `RVR1909` 100% offline embebida + catálogo de versiones online con caché LRU en IndexedDB y fallback offline transparente. |
| **Must have (v3.0)** | **Concordancia Strong (Hebreo/Griego) + Glosario Teológico Offline** | Conservado | Búsqueda por código (`H1–H8674`, `G1–G5624`), lema o término en español, 100% offline. |
| **Must have (v3.0)** | **Notas Bíblicas Exegéticas por Versículo** | Conservado + Mejorado | Notas vinculadas a `BibleRef`, etiquetables, buscables y aisladas por perfil ministerial. |
| **Must have (v3.0)** | **Perfiles Ministeriales Locales (Multi-Tenant Local)** | Conservado | Creación, edición y cambio de perfil ministerial con aislamiento 100% verificado entre usuarios. |
| **Must have (v3.0)** | **Backup Completo v3 + Importador Retrocompatible (v1 y v2)** | Mejora crítica | Exporta/importa un paquete JSON v3 unificado (`profile`, `series`, `teachings`, `bibleNotes`) validado con Zod. Importa respaldos legacy v1 y v2 sin pérdida de datos. |
| **Must have (v3.0)** | **Modo Púlpito Renovado** | Mejorado | Pantalla completa, alto contraste (claro/oscuro/sepia), ajuste tipográfico en vivo, indicador de progreso de lectura y cronómetro pastoral configurable (`15–90 min`) con alertas visuales discretas. |
| **Must have (v3.0)** | **Series de Predicación Avanzadas** | Nuevo | Entidad dedicada `Series` (título, descripción, fecha inicio/fin, color/tema, orden de sermones, progreso de predicación). |
| **Must have (v3.0)** | **Calendario de Predicación** | Nuevo | Vista mensual y agenda de sermones programados por `preachDate`, creación rápida desde fecha y filtro por serie/estado. |
| **Must have (v3.0)** | **Exportación Multi-Formato (PDF / DOCX / Markdown + Impresión)** | Nuevo + Mejorado | Exportación limpia lista para imprimir o compartir: PDF (impresión/generación limpia), `.docx` editable y `.md` (Markdown). |
| **Must have (v3.0)** | **Rediseño UI/UX con Design System Limpio y Responsive** | Nuevo | Tokens de diseño consistentes, modo claro por defecto + modo oscuro, navegación fluida en escritorio y móvil, WCAG AA. |
| **Must have (v3.0)** | **Internacionalización (i18n) modular en 6 idiomas** | Conservado + Mejorado | `es`, `en`, `pt`, `de`, `fr`, `hi` en archivos JSON/TS modulares por idioma (sin monolito único). |
| **Should have (v3.1)** | **Empaquetado nativo Windows (Tauri 2.0 `.msix` / `.exe`) y Android (Capacitor `.aab`/`.apk`)** | Conservado | Nueva publicación en Microsoft Store (separada de V2; migración vía importador v2→v3) + Android Google Play (`com.techservice.bibliotecapastoral`). |
| **Should have (v3.1)** | **Módulo Web de Acompañamiento: Encuesta Pastoral + Panel de Métricas rediseñados** | Mejorado | Rediseño UI/UX moderno de `/encuesta` y del Panel de Métricas (`/m3tr1c4s`) con autenticación endurecida vía variables de entorno (cero secretos en código fuente). Se construye tras completar el núcleo de la App V3. |
| **Should have (v3.1)** | **PWA instalable con Service Worker offline real** | Mejora | Caché de assets estáticos + precarga offline confiable en navegadores de escritorio y móvil. |
| **Could have (v3.2)** | **Búsqueda global unificada (`Ctrl+K`)** | Nuevo | Buscar simultáneamente en bosquejos, series, notas bíblicas, versículos y Strong desde una paleta de comandos. |
| **Could have (v3.2)** | **Plantillas de bosquejo homilético** | Nuevo | Plantillas predefinidas (Expositivo, Temático, Biográfico, Estudio Bíblico) al crear una nueva enseñanza. |
| **Won't have (v3.0)** | **Sincronización en la nube / cuentas con servidor remoto** | Fuera de alcance | La privacidad 100% local y el costo $0 de servidor son principios rectores de v3.0. |
| **Won't have (v3.0)** | **Asistente con IA / LLMs externos** | Fuera de alcance | No se incluye en v3.0 para mantener operación 100% offline, sin costos de API y sin dependencia externa. |
| **Won't have (v3.0)** | **Monetización, paywalls o anuncios** | Prohibido por dominio | El producto es 100% libre y gratuito para la obra cristiana. |

---

## 3. Requisitos

### 3.1 Requisitos Funcionales (RF)
- **RF-01 (Perfiles Ministeriales)**: El sistema debe permitir crear, editar (Nombre y apellido, Rol, Ministerio/Iglesia, Teléfono y Correo), seleccionar y eliminar perfiles ministeriales locales manteniendo aislamiento estricto de datos (`userId`) en todas las entidades.
- **RF-02 (Enseñanzas y Bosquejos)**: El sistema debe permitir crear, editar, duplicar, archivar, eliminar, marcar como favorito y filtrar bosquejos por texto, estado, serie, etiqueta o rango de fechas, separando la **Vista de Lista** y la **Vista de Editor** de forma independiente.
- **RF-03 (Editor Homilético)**: El editor debe soportar formato enriquecido seguro (encabezados, negrita, cursiva, listas, citas bíblicas destacadas, notas de aplicación), contador de palabras/tiempo estimado de lectura e inserción directa desde el lector bíblico, la concordancia Strong y las notas bíblicas mediante selector explícito de bosquejo destino.
- **RF-04 (Lector Bíblico y Comparador)**: El sistema debe permitir leer cualquier capítulo de `RVR1909` sin conexión, buscar palabras clave en toda la Biblia offline, consultar versiones adicionales con caché local LRU y comparar un versículo en paralelo entre múltiples traducciones.
- **RF-05 (Concordancia Strong)**: El sistema debe permitir buscar entradas Hebreas (`H...`) y Griegas (`G...`) por código, transliteración o palabra en español y ver su definición exegética completa offline.
- **RF-06 (Notas Bíblicas)**: El sistema debe permitir crear, etiquetar, buscar por texto/referencia/etiqueta, insertar en un bosquejo seleccionado y eliminar notas asociadas a una referencia bíblica validada (`BibleRef`).
- **RF-07 (Series Avanzadas)**: El sistema debe permitir crear series de predicación con metadatos (título, descripción, tema/color, fechas estimadas), asignar y reordenar bosquejos dentro de la serie y visualizar el avance (`completados / total`).
- **RF-08 (Calendario de Predicación)**: El sistema debe mostrar los bosquejos programados por `preachDate` en vista mensual y lista agenda, permitiendo reprogramar fechas y crear un bosquejo directamente en una fecha seleccionada.
- **RF-09 (Exportación PDF A4)**: La interfaz de exportación ofrece **PDF / Vista de Impresión en formato A4 (`@page { size: A4 }`)** limpia, incluyendo título, pasaje, serie, fecha, **bloque de Autor del perfil ministerial** (nombre y apellido, rol, ministerio/iglesia, teléfono y correo) y cuerpo formateado.
- **RF-10 (Modo Púlpito)**: El sistema debe ofrecer una vista libre de distracciones para predicación con control de tamaño de letra, tema de contraste, desplazamiento suave y cronómetro configurable con alertas visuales de tiempo restante.
- **RF-11 (Respaldo v3 y Migración v1/v2)**: El sistema debe exportar un respaldo JSON v3 completo por perfil (perfil + series + enseñanzas + notas) e importar respaldos v3, v2 (`biblioteca-pastoral-backup` v2.0) y v1 legacy validando estrictamente con Zod y sin duplicar ni corromper registros existentes.
- **RF-12 (Internacionalización)**: El sistema debe permitir cambiar en vivo entre los 6 idiomas (`es`, `en`, `pt`, `de`, `fr`, `hi`) persistiendo la preferencia local.
- **RF-13 (Módulo Web: Encuesta y Panel de Métricas — Fase posterior al núcleo App)**: Rediseñar la Encuesta Pastoral (`/encuesta`) y el Panel de Métricas de administración con visualización clara de respuestas, descargas y visitas, filtros, exportación CSV/JSON y autenticación segura basada en variables de entorno (sin credenciales en el repositorio público).

### 3.2 Requisitos No Funcionales (RNF — Atributos de Calidad)
- **Rendimiento**:
  - Arranque inicial interactivo `< 1.5s` en entorno local/PWA mediante *code-splitting* de datos pesados (`RVR1909` y `Strong`).
  - Búsqueda de versículos offline y filtrado de enseñanzas `< 150ms` p95.
  - Almacenamiento IndexedDB capaz de sostener `>= 1,000` sermones y `>= 5,000` notas sin degradación ni error de cuota `localStorage`.
- **Seguridad y Privacidad**:
  - Validación estricta con **Zod** en todas las fronteras (inputs de usuario, importación de backups JSON, respuestas de APIs bíblicas externas).
  - Sanitización estricta de HTML/contenido enriquecido (prevención de XSS; cero `dangerouslySetInnerHTML` sin sanitizar).
  - Cero telemetría invasiva, cero secretos en código fuente y cero rutas absolutas hardcodeadas.
- **Disponibilidad / Offline-First**:
  - 100% operativo sin conexión para bosquejos, series, calendario, notas, `RVR1909`, Strong, Modo Púlpito, exportación y backups.
  - Fallback automático y silencioso a `RVR1909` cuando se solicita una traducción online sin conexión.
- **Accesibilidad / UX**:
  - Cumplimiento **WCAG 2.2 AA** (contraste `>= 4.5:1`, navegación por teclado, etiquetas ARIA, estados de foco visibles).
  - Diseño responsive completo para Desktop (`>= 1024px`), Tablet (`768–1023px`) y Móvil (`360–767px`).
  - Estados de UI completos en cada vista: vacío, cargando, error recuperable y confirmación de éxito.
- **Mantenibilidad**:
  - Clean Architecture verificable mediante **Test de Asimetría**.
  - Cobertura de tests `>= 80%` global y `100%` en lógica crítica de dominio, aislamiento multi-perfil y migración v1/v2 → v3.
  - Archivos fuente `< 500` líneas (techo duro `< 800`), funciones `< 50` líneas.

### 3.3 Requisitos de Dominio
- **Gratuidad Total**: Software 100% libre y gratuito para la obra cristiana. Prohibido incluir anuncios, suscripciones, paywalls o solicitudes de pago.
- **Terminología Comercial Tech Service**: En cualquier texto o documentación del ecosistema Tech Service está prohibido usar *"Vitalicio"*, *"Vitalicia"* o *"Lifetime"* (usar **"Pago Único"** solo cuando aplique a otros productos).
- **Continuidad de Identidad en Tiendas**: En Windows se registrará como **nueva publicación en Microsoft Store** (por lo que el importador v2 → v3 es indispensable dado el aislamiento MSIX), manteniendo además la compatibilidad de publicación en Google Play (`com.techservice.bibliotecapastoral`) y la actualización posterior de la web existente (`bibliotecapastoral.org`).
- **Respeto Legal de Traducciones Bíblicas**: Solo embebemos offline textos de Dominio Público (como `RVR1909`). Las versiones modernas con derechos de autor solo se consultan online con aviso de atribución y caché temporal acotada (LRU).

---

## 4. Historias de Usuario y Criterios de Aceptación (BDD)

### HU-01: Aislamiento Multi-Perfil Ministerial
- **Como** pastor que comparte computadora con otro maestro **quiero** cambiar a mi perfil ministerial **para** ver únicamente mis bosquejos, series y notas bíblicas.
- **Criterios de aceptación**:
  - **Dado** que existen los perfiles `Pastor A` y `Maestra B` con enseñanzas y notas distintas, **Cuando** `Pastor A` está activo y consulta el listado de enseñanzas, series, calendario o notas, **Entonces** el sistema retorna exclusivamente los registros cuyo `userId === Pastor A.id`.
  - **Caso límite / Error**: **Dado** que `Pastor A` intenta editar o eliminar un `teachingId` perteneciente a `Maestra B`, **Cuando** se invoca el caso de uso, **Entonces** el dominio rechaza la operación con `ForbiddenAccessError` sin modificar los datos de `Maestra B`.

### HU-02: Persistencia Escalable y Migración desde v2 / v1
- **Como** usuario actual de Biblioteca Pastoral v2 **quiero** importar mi archivo JSON de respaldo v2 (o v1) en v3 **para** migrar todos mis bosquejos sin perder información.
- **Criterios de aceptación**:
  - **Dado** un archivo JSON válido en formato `biblioteca-pastoral-backup` v2.0 con 25 enseñanzas (incluyendo etiquetas, series como texto y referencias bíblicas), **Cuando** lo importo en mi perfil activo en v3, **Entonces** las 25 enseñanzas se guardan en IndexedDB asociadas a mi `userId` activo, se crean automáticamente las entidades `Series` equivalentes si existían nombres de serie y se muestra un resumen con registros importados y omitidos.
  - **Caso límite / Error**: **Dado** un archivo JSON corrupto, truncado o con esquema inválido, **Cuando** intento importarlo, **Entonces** la validación Zod rechaza el archivo de forma atómica, informa el motivo claro al usuario y deja intactos los datos previos.

### HU-03: Gestión de Series y Calendario de Predicación
- **Como** pastor **quiero** agrupar mis bosquejos en series y programarlos en un calendario **para** planificar el trimestre de predicación de la iglesia.
- **Criterios de aceptación**:
  - **Dado** que creé la serie `"Romanos: Vida en el Espíritu"` y asigné 4 bosquejos con `preachDate` en los domingos del mes, **Cuando** abro el Calendario de Predicación en ese mes, **Entonces** cada domingo muestra el bosquejo asignado con el color de su serie y su estado (`DRAFT` / `IN_PROGRESS` / `COMPLETED`).
  - **Caso límite / Error**: **Dado** que elimino una serie que tiene bosquejos asociados, **Cuando** confirmo la eliminación, **Entonces** los bosquejos **no se eliminan**; simplemente quedan desvinculados (`seriesId = null`) preservando el contenido pastoral.

### HU-04: Estudio Bíblico Offline y Concordancia Strong
- **Como** predicador sin acceso a internet **quiero** leer `RVR1909`, consultar códigos Strong y guardar notas por versículo **para** preparar mi exégesis en cualquier lugar.
- **Criterios de aceptación**:
  - **Dado** que el dispositivo está sin conexión a internet, **Cuando** abro Juan 3 en `RVR1909`, busco el código `G26` (`agape`) y guardo una nota en `Juan 3:16`, **Entonces** el capítulo, la entrada léxica y la nota se cargan y persisten en `< 150ms` sin errores de red.
  - **Caso límite / Error**: **Dado** que solicito una versión online (ej. `NVI`) sin conexión y sin caché previa, **Cuando** el adaptador falla al conectar, **Entonces** hace fallback automático a `RVR1909` mostrando un aviso discreto al usuario.

### HU-05: Exportación Multi-Formato (PDF / DOCX / Markdown)
- **Como** maestro bíblico **quiero** exportar mi bosquejo a PDF, DOCX o Markdown **para** imprimirlo o compartir la guía con el equipo de enseñanza.
- **Criterios de aceptación**:
  - **Dado** un bosquejo con título, pasaje base, serie, subtítulos, listas y citas bíblicas, **Cuando** selecciono exportar en `.docx`, `.md` o PDF, **Entonces** se genera un archivo descargable bien estructurado que conserva la jerarquía del contenido y metadatos sin etiquetas HTML crudas ni caracteres rotos.
  - **Caso límite / Error**: **Dado** un bosquejo con título vacío o caracteres especiales de sistema de archivos (`/\:*?"<>|`), **Cuando** se exporta, **Entonces** el nombre de archivo se sanea automáticamente y la exportación se completa correctamente.

### HU-06: Modo Púlpito con Cronómetro
- **Como** predicador frente a la congregación **quiero** activar el Modo Púlpito **para** leer mi bosquejo con letra grande, alto contraste y control de tiempo.
- **Criterios de aceptación**:
  - **Dado** un bosquejo abierto, **Cuando** activo Modo Púlpito y configuro el cronómetro en `35 min`, **Entonces** la interfaz oculta paneles laterales, permite ajustar tamaño de fuente (`A-` / `A+`) y tema de contraste, y el cronómetro avisa visualmente al llegar a 5 minutos restantes y al cumplirse el tiempo sin sonidos disruptivos.

---

## 5. Contratos de Datos y Dominio

### Entidades y Value Objects (`src/domain/`)
- **`MinisterProfile` (antes `User`)**: `id`, `name`, `churchName?`, `role?`, `avatarColor`, `createdAt`, `updatedAt`.
- **`Series` (nueva entidad de dominio)**: `id`, `userId`, `title`, `description`, `color`, `startDate?`, `endDate?`, `createdAt`, `updatedAt`.
- **`Teaching`**: `id`, `userId`, `title`, `content` (estructurado/sanitizado), `summary`, `biblicalReferences: BibleRef[]`, `tags: string[]`, `seriesId: string | null`, `seriesOrder: number | null`, `status: TeachingStatus`, `preachDate: string | null` (`YYYY-MM-DD`), `isFavorite: boolean`, `wordCount: number`, `estimatedMinutes: number`, `createdAt`, `updatedAt`.
- **`BibleNote`**: `id`, `userId`, `reference: BibleRef`, `content`, `tags: string[]`, `createdAt`, `updatedAt`.
- **`StrongEntry`**: `code` (`H...` / `G...`), `testament` (`OT` | `NT`), `lemma`, `transliteration`, `pronunciation`, `definition`, `usage`.
- **Value Objects**:
  - `BibleRef`: referencia bíblica inmutable y validada (`bookId`, `chapter`, `verseStart`, `verseEnd?`).
  - `BibleVersion`: catálogo inmutable de versiones offline/online con atribución legal.
  - `TeachingStatus`: `DRAFT | IN_PROGRESS | COMPLETED | ARCHIVED`.
- **Contrato de Backup v3 (`biblioteca-pastoral-backup`, `version: "3.0"`)**:
  ```json
  {
    "format": "biblioteca-pastoral-backup",
    "version": "3.0",
    "exportedAt": "ISO-8601",
    "profile": { "id": "...", "name": "..." },
    "series": [],
    "teachings": [],
    "bibleNotes": []
  }
  ```
  *(El caso de uso `ImportBackup` detecta automáticamente `version: "3.0"`, `version: "2.0"` y arreglos/objetos legacy v1.)*

---

## 6. Arquitectura y Stack Decidido

- **Arquitectura**: Clean Architecture estricta en 4 capas:
  - `src/domain/`: Entidades, Value Objects, Excepciones de dominio y Puertos (`repositories/`, `services/`). **Cero imports externos.**
  - `src/application/`: Casos de uso y DTOs validados con Zod. Solo importa de `src/domain/`.
  - `src/infrastructure/`: Adaptadores IndexedDB (Dexie o `idb`), adaptadores bíblicos (`RVR1909` offline + híbrido LRU), adaptador Strong, exportadores (`Markdown`, `DOCX`, `PDF`), i18n y UI React.
  - `src/main/`: Composition Root (inyección de dependencias) y arranque de la aplicación.
- **Stack Decidido**:
  - **Lenguaje y Build**: TypeScript 5.x (`"strict": true`) + React 18/19 + Vite 6.
  - **Estilos / Design System**: **Tailwind CSS v4** + primitivos accesibles (WCAG AA) + `lucide-react`.
  - **Editor Homilético**: **Tiptap (ProseMirror)** con extensiones limpias para citas bíblicas, términos Strong, listas y exportación estructurada.
  - **Persistencia**: **SQLite real + FTS5** detrás de los puertos de Clean Architecture (`tauri-plugin-sql` en Windows, `@capacitor-community/sqlite` en Android y adaptador SQLite WASM / IndexedDB en Web PWA), con esquema versionado e índices por `userId`, `seriesId`, `preachDate` y `reference`.
  - **Validación**: `zod`.
  - **Exportación**: `docx` (para `.docx` nativo offline), generador puro para `.md` y plantilla de impresión/PDF limpia.
  - **Testing y Calidad**: Vitest + Testing Library (Unit/Integration `>= 80%`) + Playwright (E2E y verificación visual) + ESLint + Prettier.
  - **Empaquetado Multiplataforma y Portal Web (v3.1)**: Tauri 2.0 (Windows `.msix`/`.exe`), Capacitor 6+ (Android `.aab`/`.apk`) y rediseño del Módulo Web (`Encuesta` + `Panel de Métricas` seguro).
- **Riesgos y Supuestos**:
  - **Datos bíblicos offline**: Se reutilizarán exclusivamente los activos de datos públicos (`es_rvr1909.json` y datos Strong) verificando su integridad y cargándolos bajo demanda (*lazy chunks*) para no penalizar el bundle inicial.
  - **Compatibilidad de nombres en series v2 → v3**: En v2 `series` era un `string | null`; al importar un backup v2 en v3 se crearán entidades `Series` deduplicadas por nombre normalizado para ese `userId`.
