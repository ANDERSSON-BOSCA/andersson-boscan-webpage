# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev          # Start dev server (Vite, port 5173)
pnpm build        # Type-check + production build (vue-tsc && vite build)
pnpm preview      # Preview production build locally
```

No test runner is configured yet.

## Environment

Copy `.env.example` to `.env` and set:

```
VITE_API_BASE_URL=http://localhost:8100/api
VITE_GHL_WEBHOOK_CONTACT=<GHL contact webhook URL>
VITE_GHL_WEBHOOK_OPPORTUNITY=<GHL opportunity webhook URL>
```

## Domains / Hosting

- **Hosting: Vercel** (proyecto `andersson-boscan-webpage`, team
  `proyectos-de-diego`, conectado al repo: push a `main` = deploy de
  producción). Las reglas de hosting viven en **`vercel.json`** (301 de
  dominios alternos, rewrites de la SPA, 404 real vía `404.html`, cabeceras).
  `public/_redirects` y `public/_headers` son el equivalente Netlify: se
  conservan mientras el sitio viejo siga vivo; al apagar Netlify se pueden
  borrar. Hasta entonces, **todo cambio de rutas se hace en los dos lados**.
- **Primary**: `https://boscanymoni.com`
- Aliases (301 al primario): `anderssonboscan.com`, `anderssonboscan.ec`,
  `monivelasquezv.com` (y sus `www.`)
- Always use `boscanymoni.com` as canonical in SEO files (sitemap, robots, llms.txt, og:url)

## SEO / GEO (auditoría 2026-10-18)

- **Metas por ruta**: título, description, canonical, OG/Twitter y robots se
  actualizan en el `beforeEach` de `src/router/index.ts` (constante
  `CANONICAL_BASE`). `index.html` solo trae los valores de la portada. Rutas
  internas (`/login`, `/integraciones`, 404) llevan `meta.noindex: true`.
- **404 real**: las rutas de la SPA están enumeradas (rewrite con alternancia
  en `vercel.json`; una por una en `public/_redirects` para Netlify) y todo lo
  demás cae en `public/404.html` con código 404. **Si se agrega una ruta nueva
  al router hay que añadirla también en `vercel.json` y `_redirects`**, o dará 404.
- `public/_redirects` además hace 301 de los dominios alternos al canónico y
  301 de `/periodismo/investigaciones/` → `/periodismo/`.
- `public/_headers`: cabeceras de seguridad y caché immutable para `/assets/`.
- **`llms.txt` y `llms-full.txt`**: presentan a Andersson y Mónica como
  periodistas de investigación, listan los 35 expedientes y dejan la
  publicidad al final **sin precios**. Con una entrega nueva de periodismo,
  regenerar la lista de expedientes (títulos/descriptions de
  `public/periodismo/investigaciones/*/index.html`).
- **Nombre de marca**: "Boscán & La Moni" o "Andersson Boscán y Mónica
  Velásquez". Nunca "Andersson y Moni Boscán" (era el error que arrastraba
  todo el SEO). El JSON-LD comercial comparte la organización
  `@id https://boscanymoni.com/periodismo/#organizacion` con el lado
  periodismo: no romper ese enlace.

## Acceso de Andersson

- El login vive en la **ruta secreta `/acceso-eureka`** (noindex, sin enlaces
  entrantes, no listada en robots ni sitemap). Si se cambia la ruta, actualizar
  router, `public/_redirects`, `GUIA-ANDERSSON.md` y el logout de
  `IntegracionesView`.
- **Panel interno** (desde 2026-12-01): login en `/acceso-eureka` → sidebar
  (`src/components/PanelLayout.vue`) con `/metricas`, `/mcp` (Editar el sitio),
  `/integraciones` (TikTok), Clipper y Cerrar sesión. Las tres rutas llevan
  `requiresAuth`. El correo y la contraseña se validan **solo en el servidor**
  (`api/tiktok/sesion` → `sesionPanel()` contra `PANEL_ACCESO_HASH`: SHA-256 de
  `correo:contraseña`, varios separados por coma), que firma una sesión
  `<vence>.<hmac>` de 30 días con `TIKTOK_API_SECRET`. `api/metricas`,
  `api/acceso-mcp` y `api/subir` aceptan esa sesión (`authorized()`); el router
  revisa que no esté vencida. Nunca volver a comparar el hash en el navegador:
  con una contraseña débil se rompe en segundos.
- `.claude/settings.json` (del repo) permite git add/commit/push/revert, pnpm
  y los dos scripts de `scripts/` sin prompts; bloquea `push --force`,
  `reset --hard` y editar `public/periodismo/` a mano. Su hook `SessionStart`
  hace `git pull --ff-only` al abrir Claude, para que Andersson parta siempre
  de lo publicado.
- **Skills del proyecto** (`.claude/skills/`): `publicar` (build de control →
  commit → push → `scripts/esperar-deploy.sh` espera a que cambie el id de
  `https://boscanymoni.com/version.json`, o revert para deshacer) y
  `subir-entrega` (aplica una entrega de periodismo con
  `scripts/actualizar-periodismo.py` y publica). Están escritas para hablarle
  a Andersson sin jerga.
- **Aviso de versión nueva**: el build escribe `dist/version.json` (plugin
  `versionJson` en `vite.config.ts`) y `AvisoActualizacion.vue` (montado en
  `App.vue`) lo consulta; si el id no coincide con `__ID_BUILD__`, muestra un
  modal bloqueante y fuerza la recarga.
- Andersson **no tiene cuenta propia de GitHub ni es colaborador del repo**:
  trabaja con una **deploy key con escritura** ("acceso-andersson", creada
  2026-10-19) que solo abre este repositorio. Clona por SSH con
  `core.sshCommand` apuntando a su llave (`~/.ssh/boscanymoni`); los push y
  revert salen por git, sin MCP. `GUIA-ANDERSSON.md` trae los pasos. Si la
  llave se filtra: `gh repo deploy-key list --repo yeyodev1/andersson-boscan-webpage`
  y `gh repo deploy-key delete <id>` la cortan al instante.
- **Conector MCP del sitio** (la vía principal de Andersson, sin terminal):
  `api/mcp/[clave].ts` es un servidor MCP (streamable HTTP sin estado) que lee,
  edita y publica vía API de GitHub: cada `publicar_cambios` es **un** commit a
  `main` → Vercel despliega. Herramientas: ver_archivos, leer_archivo,
  buscar_texto (recorre los archivos: GitHub no indexa el repo), publicar_cambios,
  habilitar_pagina (añade una ruta validada a `vercel.json` y `_redirects` sin
  abrir el archivo), estado_publicacion (lee el status "Vercel" del commit),
  deshacer_ultima_publicacion, ver_subidas, enlace_de_subida. **Andersson
  empuja directo a `main`: hacer `git pull` antes de trabajar en local.**
  Bloquea `api/`, `scripts/`, `.github/`, `.claude/`, `.env*`, config de build
  y la clave de IndexNow. La página `/mcp` (noindex, con login) pide la URL a `api/acceso-mcp.ts`
  (sesión del panel o `MCP_CODIGO`) para pegarla en claude.ai → Conectores.
  Variables **solo en Vercel** (el repo es público): `MCP_CODIGO`, `MCP_CLAVE`
  (la parte secreta de la URL; cambiarla corta el conector al instante) y
  `GITHUB_TOKEN`.
- **El conector sí edita `public/periodismo/`** (desde 2026-10-29: Andersson
  quiere publicar notas con su diseño y multimedia). Cada página de periodismo
  que entra se pasa por `ajustarPeriodismo()` (port idempotente de los pasos 2
  y 3 de `actualizar-periodismo.py`: URLs a `/periodismo/` y enlaces de
  `/ajustes-periodismo/` con los `?v=` de la portada). Si cambia esa lógica en
  el script, cambiarla también ahí. La identidad visual de cada nota es su
  `assets/css/fmt/<formato>.css`; las instrucciones del conector piden no
  tocar las hojas comunes por una sola nota.
- **Multimedia por el conector** (sin almacenamiento externo, decisión de
  Diego): los binarios van al repo, máx. 25 MB c/u; los videos, a YouTube
  embebido. Entran por `publicar_cambios` como `{ruta, subida|desde_url|blob|base64}`.
  `subida` sale de la página `/mcp` (sección "Subir"): el
  navegador abre .zip/carpetas, achica fotos > 4 MB (límite de Vercel por
  petición) y las manda a `api/subir.ts`, que crea blobs de git y los anota en
  la ref oculta `refs/subidas/pendientes` (no es rama: no despliega ni sale en
  GitHub). Al publicarlas, el conector las quita de ahí. `blob` es para el
  sandbox de Claude: `enlace_de_subida` firma un token de 1 h con `MCP_CLAVE`.
- ⚠ Los ~212 `.mp4`/`.m4a` que referencian las notas de periodismo no están
  en el repo y dan 404 en producción (pendiente: pasarlos a YouTube embebido).
- `.mcp.json` configura el MCP de GitHub con `Authorization: Bearer ${GITHUB_PAT}`.
  Es solo para Diego: Andersson no tiene cuenta de GitHub y no lo usa (sin la
  variable, ese MCP falla al arrancar con 400 y no pasa nada más). En la Mac de
  Diego, `~/.zshenv` exporta `GITHUB_PAT` desde `gh auth token` (no caduca).

## Routes

| Path | View | Notes |
|------|------|-------|
| `/` | `PortadaView.vue` | Portada minimalista: logo, pareja, expedientes (carpetas) que aparecen al pasar el mouse y se pueden arrastrar, dos botones: "Quiero periodismo" → `/periodismo`, "Quiero publicidad" → `/publicidad` |
| `/periodismo` | — (estático) | Sitio de investigaciones que entrega Andersson, servido desde `public/periodismo/`. No es una ruta de Vue: ver "Periodismo" abajo. |
| `/publicidad` | `CampanaView.vue` | Funnel de ventas v3: hero, configurador de 3 pasos, recomendación, checkout por carril, briefing y chat. "Quiero publicidad" es un `<a href>` normal, igual que "Quiero periodismo": sin transición (la cortina de GSAP dejaba la página en blanco). |
| `/media-kit` | `MediaKitView.vue` | El media kit de 10 secciones. Material de apoyo, ya no es la puerta de entrada; se enlaza desde el funnel y desde "Media kit 2026" en la portada. |
| `/quienes-somos` | `QuienesSomosView.vue` | Standalone about page |
| `/agendar` | `AgendarView.vue` | GHL calendar embed (qualified leads only) |
| `/metricas` | `MetricasView.vue` | Panel interno: tráfico (contador propio `public/visita.js` → `api/visita.ts` → Mongo, y Vercel Observability con `VERCEL_TOKEN_METRICAS`). |
| `/precios` | `PreciosView.vue` | Full pricing table — gated behind contact form; skips gate if `mk_contact_given` in localStorage |

## Periodismo (sitio estático, no Vue)

`public/periodismo/` es el sitio que entrega Andersson: 221 páginas — la portada,
35 expedientes y 185 transcripciones — con su propio CSS, su JS plano y su juego
WebGL en `assets/game/`. Se sube tal cual; no pasa por el build de Vite.

**No convertirlo a componentes Vue.** Ese HTML lo *genera* Andersson con
`python3 build.py` desde `content/expedientes/<caso>.json`. Un port a Vue sería
un fork que se separa en cada corrección suya. Para actualizar: él manda una
entrega nueva y se reemplaza la carpeta entera.

- **Entrega nueva = `python3 -I scripts/actualizar-periodismo.py <carpeta|zip>`.**
  Hace todo lo que se describe abajo (reemplazo, URLs, ajustes, `?v=`
  conservados, llms.txt/llms-full.txt) y se detiene si desaparece un
  expediente salvo con `--permitir-bajas`. Verificado: con la entrega actual
  "en crudo" reproduce byte a byte lo publicado. Los expedientes nuevos no se
  añaden a las carpetas de `PortadaView`.
- Las rutas internas de la entrega son relativas, así que funciona bajo
  `/periodismo/` sin tocarle nada. Lo único reescrito son las URLs absolutas de
  SEO: `https://boscanymoni.com/` → `https://boscanymoni.com/periodismo/` en
  canonical, `og:url`, `sitemap.xml`, `feed.xml`, `llms.txt` y `robots.txt`.
  Si llega una entrega nueva, hay que repetir ese reemplazo.
- **No hay ruta `/periodismo` en el router.** Los enlaces hacia el sitio son
  `<a href>` normales, no `RouterLink`: tiene que haber navegación real del
  navegador para salir de la SPA. Las carpetas de `PortadaView` abren
  `/periodismo/investigaciones/<slug>/`.
- En dev, el plugin `periodismoEstatico` de `vite.config.ts` sirve esas rutas;
  sin él el fallback de SPA de Vite devuelve el 404 de la app. En producción lo
  resuelve el hosting, más las dos reglas de `public/_redirects`.
- Los ajustes nuestros sobre la entrega (titular del juego que no tape a los
  personajes, corcho vectorial, tarjetas más grandes, luces y flecha en
  "¿Quieres que investiguemos algo?") viven en `public/ajustes-periodismo/`,
  fuera de la carpeta de la entrega. Si llega una entrega nueva, volver a añadir
  `<link rel="stylesheet" href="/ajustes-periodismo/ajustes.css">` después de
  `game.css` en `public/periodismo/index.html`.
- `ajustes-periodismo/letra.js` sube el tamaño de letra de toda la entrega (ver
  "Tipografía" abajo) y `ajustes-periodismo/encaje.css` corrige lo poco que no
  entra con la letra grande (cabecera y lista de créditos). Los dos están
  enlazados antes de `</head>` en las 221 páginas (portada + `investigaciones/**`).
  Con una entrega nueva hay que re-inyectar ambos (`perl` sobre `</head>`), y
  subir el `?v=` al cambiar CSS o JS para saltar caché.
  `ajustes.css` sigue siendo solo de la portada: tiene reglas sobre `.obj`, `.cta`
  y `.mesa` que en un reportaje harían daño.
- `6e60fdfa0d2c5fad49aa11dbf1d063a5.txt` es la clave de IndexNow: no borrar ni
  renombrar.
- Requisitos del hosting (del documento de entrega): respuestas `206 Partial
  Content` para los audios recortados, MIME de `.m4a`, `.vtt` y `.webp`, y caché
  larga solo para `assets/`.


## Publicidad (funnel v3)

- **Nombres de archivo sin "ad" ni "publicidad".** Los bloqueadores de anuncios
  cortan cualquier descarga cuya URL parezca publicidad (`/publicidad/`, `AdChat`,
  `ads`, `banner`, `sponsor`…). Si cae un solo archivo, la vista entera no carga
  y `/publicidad` queda en blanco. Ya pasó con `components/publicidad/AdChat.vue`.
  Por eso la vista es `CampanaView.vue` y el resto `useCampana`, `useConsultas`,
  `catalogo`, `respuestas`, `ChatConsultas`. La URL `/publicidad` sí puede
  quedarse: los bloqueadores no bloquean el documento principal. Lo mismo
  aplica a clases CSS: no usar `.ad`, `.ads`, `.publicidad`, `.banner`.

- **Fuente única de verdad comercial**: `src/config/catalogo.ts` (productos, precios, reglas `AD_RULES`, categorías con brand safety, opciones del configurador). Nunca hardcodear precios en componentes.
- **Base aprobada del chat**: `src/config/respuestas.ts`. El asistente solo responde desde ahí; si no hay coincidencia confiable escala a humano (formulario → webhook contacto con tag `pregunta-humana-publicidad` + transcript).
- **Estado**: `useAdFunnel()` en `src/composables/useCampana.ts` (singleton, persiste en `localStorage.ad_funnel_state`) y `useAdChat()` en `src/composables/useConsultas.ts` (`localStorage.ad_chat`). El chat es `src/components/campana/ChatConsultas.vue`. Preguntar nunca saca al cliente del checkout.
- **Carriles**: A = 1 mes (self-serve), B = 6/12 meses bajo umbral, C = presupuesto ≥ 3000/mes + ≥ 6 meses + brand safety approved + decisor → habilita `/agendar`.
- **Webhooks**: `src/services/GhlWebhookService.ts` (fetch a `VITE_GHL_WEBHOOK_CONTACT` / `VITE_GHL_WEBHOOK_OPPORTUNITY`, con campos `ad_*` y tags del handoff). Pago online aún no integrado: el flujo A promete "enlace de pago por correo".
- **Analítica**: `trackAdEvent()` hace push a `window.dataLayer` con los eventos `ad_*` del handoff §11. `ad_zoom_booked` lo dispara `AgendarView` al detectar el booking.
- **Etapas de pipeline**: `syncStage(etapa)` en `useCampana.ts` empuja "Configurador iniciado", "Recomendación generada", "Checkout iniciado / propuesta enviada" y "Pregunta pendiente" a GHL *en cuanto se conoce el correo*, con dedupe en `localStorage.ad_stage_sent`. Sin ese push temprano GHL no puede recordar carritos abandonados (§8A): el tag `checkout-abandonado` lo aplica un workflow de GHL sobre las oportunidades que se quedan en "Checkout iniciado".
- **Candado del calendario**: el carril C escribe `localStorage.ad_zoom_unlocked`. El guard de `/agendar` bloquea a quien tenga `ad_funnel_state` sin esa llave y lo devuelve a `/publicidad`. Quien llega por el media kit (sin estado de funnel) mantiene el flujo de siempre.
- **Pago**: no hay pasarela. El carril A cierra con `ad_checkout_status: 'payment_pending'` y etapa "Pago pendiente"; el enlace de pago lo manda un workflow de GHL.

## Tipografía

El cliente pidió letra grande en todas partes y que el usuario pueda agrandarla
más desde su navegador. Dos reglas, una sola curva:

- **Todo en `rem`, nunca en `px`.** `html` se queda en `font-size: 100%`
  (`src/styles/global.scss`) para que el rem parta del tamaño que el usuario
  tenga configurado. Nunca poner ahí `62.5%` ni un valor en px: rompe el que el
  texto crezca con la configuración del navegador.
- **La curva** (misma en `src/` y en `ajustes-periodismo/letra.js`):
  `nuevo = viejo + (40 - viejo) / 4` para tamaños menores a 40px; de 40px para
  arriba no se toca. La letra chica sube mucho y los titulares casi nada, así que
  la jerarquía se mantiene. En números: 11px→1.14rem, 13px→1.23rem, 15px→1.33rem,
  17px→1.42rem, 20px→1.56rem, 24px→1.75rem, 32px→2.13rem.
- Si hay que volver a subirla, se cambia `BONO`/`TOPE` en los dos lados y se
  vuelve a medir el desborde horizontal a 1920/1440/1280/1024/834/390 px y con
  `font-size` de raíz en 16/20/24px. La app y periodismo están verificados sin
  desborde en esa matriz.

## Header Rule

**Only `MediaKitView` uses `<MKHeader />`** (its "Inicio" apunta a `/media-kit`). All other views (PortadaView, CampanaView, AgendarView, PreciosView, QuienesSomosView) have their own minimal topbar. Never add MKHeader to sub-pages — causes double header collision.

## Lead Capture Flow

1. **Modal Step 1** → contact info → fires `VITE_GHL_WEBHOOK_CONTACT` → stores `mk_contact_given` in localStorage
2. **Qualify Gate** → friendlier tone; user types `"Estoy interesado, [nombre]"`; auto-filled if returning visitor; offers "Solo quiero ver precios" escape to `/precios`
3. **Modal Step 2** → qualification form → fires `VITE_GHL_WEBHOOK_OPPORTUNITY`
4. **Success (Step 3)** → CTA to `/agendar`

**localStorage key:** `mk_contact_given` — JSON `{ nombre, apellido, correo, telefono }` — shared between modal, `/precios` gate, and `/agendar` guard

## AgendarView Guard

On mount `/agendar` checks:
1. Query params present (`firstName`/`email`/`phone`) → load calendar pre-filled
2. No params but localStorage exists → `router.replace('/agendar?firstName=...') ` (auto-fill from storage)
3. Neither → show friendly redirect screen for 3s then push to `/`

## GHL Integration

- **Contact webhook** (`VITE_GHL_WEBHOOK_CONTACT`): fires on Step 1 of lead modal
- **Opportunity webhook** (`VITE_GHL_WEBHOOK_OPPORTUNITY`): fires on Step 2 with full scoring payload
- **Calendar widget ID**: `nTTnsK8xbyunduMneyc3`
- **Booking detected via**: `postMessage` array `['msgsndr-booking-complete', {...}]`
- **Disqualification**: only if `presupuesto === 'menos_500'`
- **Pipeline**: "Media Kit Andersson y Moni" — stages: Nuevo Lead Caliente, Nuevo Lead Tibio, Lead Frío, Cita Agendada, Negociando, Ganado, Perdido

## Architecture

Vue 3 + TypeScript SPA using Composition API, Pinia, Vue Router 4, and Axios. Package manager is **pnpm**.

### Key patterns

**API layer** (`src/services/httpBase.ts`): All HTTP services extend `APIBase`. It auto-attaches `Authorization: Bearer <token>` from `localStorage.access_token`, normalizes the base URL to always end in `/api`, and dispatches a global `auth:token-expired` custom event on 401. Errors are normalized to `{ status, message, data }` (see `src/types/index.ts`). Never use axios directly — extend `APIBase` instead.

**Auth flow**: Token stored in `localStorage` as `access_token`. Router guard (`src/router/index.ts`) redirects unauthenticated users away from routes with `meta.requiresAuth`. The Pinia user store (`src/stores/user.ts`) exposes `hydrate()` (call on app boot), `setUser()`, and `clear()` (also clears localStorage).

**Styles**: Global SCSS is imported once in `main.ts`. All components get `@/styles/index.scss` auto-injected via Vite's `additionalData`, so color variables and font mixins are available everywhere without explicit imports.

**Path alias**: `@` maps to `src/`.

### Adding a new feature

1. Create a service in `src/services/` extending `APIBase`
2. Add a Pinia store in `src/stores/` if state is needed
3. Add views in `src/views/` and register routes in `src/router/index.ts` with `meta: { requiresAuth: true }` for protected routes
4. Define shared types in `src/types/index.ts`

# CLAUDE.md - Token Efficient Rules

1. Think before acting. Read existing files before writing code.
2. Be concise in output but thorough in reasoning.
3. Prefer editing over rewriting whole files.
4. Do not re-read files you have already read unless the file may have changed.
5. Test your code before declaring done.
6. No sycophantic openers or closing fluff.
7. Keep solutions simple and direct.
8. User instructions always override this file.
