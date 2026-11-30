<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { tiktokService, type TiktokAccount } from '../services/TiktokService'

const route = useRoute()
const router = useRouter()
const REDIRECT = `${window.location.origin}/integraciones`
// Client key: público por diseño (va en la URL de autorización). El secret vive solo en el backend.
const CLIENT_KEY = (import.meta.env.VITE_TIKTOK_CLIENT_KEY as string | undefined) ?? ''
// Target Users del sandbox. `nombre` empareja cuentas conectadas antes de guardar el @.
const CUENTAS = [
  { handle: 'anderssonboscan' },
  { handle: 'boscanymoni' },
  { handle: 'monivelasquezv', nombre: 'Mónica Velásquez' },
  { handle: 'hachiboscan' },
  { handle: 'yeyodev' },
]

const seccion = ref<'tiktok' | 'sitio'>('tiktok')
const cargando = ref(true)
const sinClave = ref(false)
const aviso = ref<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
const cuentas = ref<TiktokAccount[]>([])
const estado = ref<Record<string, string>>({}) // feedback de "Copiar token" por cuenta
const tokenManual = ref<Record<string, string>>({}) // si el portapapeles falla, se muestra para copiar a mano

const filas = computed(() => {
  const usadas = new Set<string>()
  const lista = CUENTAS.map(({ handle, nombre }) => {
    const account = cuentas.value.find((a) => a.handle === handle || (!a.handle && nombre && a.display_name === nombre))
    if (account) usadas.add(account.open_id)
    return { handle, account }
  })
  for (const a of cuentas.value) if (!usadas.has(a.open_id)) lista.push({ handle: a.handle || a.display_name || 'cuenta', account: a })
  return lista
})
const conectadas = computed(() => filas.value.filter((f) => f.account).length)
const fecha = (ms?: number) => (ms ? new Date(ms).toLocaleDateString('es', { dateStyle: 'long' }) : '')

const salir = (renovar = false) => {
  for (const k of ['access_token', 'tiktok_panel_key']) localStorage.removeItem(k)
  router.replace(renovar ? '/acceso-eureka?renovar=1' : '/acceso-eureka')
}

const cargar = async () => {
  try {
    cuentas.value = await tiktokService.getAccounts()
  } catch {
    aviso.value = { tipo: 'error', texto: 'No se pudieron cargar las cuentas. Recarga la página.' }
  } finally {
    cargando.value = false
  }
}

const conectar = (handle: string) => {
  const state = crypto.randomUUID()
  localStorage.setItem('tiktok_csrf_state', state)
  localStorage.setItem('tiktok_handle', handle)
  const params = new URLSearchParams({
    client_key: CLIENT_KEY,
    scope: 'user.info.basic,video.upload,video.publish',
    response_type: 'code',
    redirect_uri: REDIRECT,
    state,
    disable_auto_auth: '1', // siempre muestra "Switch account" para elegir la cuenta
  })
  window.location.href = `https://www.tiktok.com/v2/auth/authorize/?${params}`
}

const canjear = async (code: string) => {
  const handle = localStorage.getItem('tiktok_handle') ?? undefined
  localStorage.removeItem('tiktok_handle')
  try {
    const data = await tiktokService.exchangeToken(code, REDIRECT, handle)
    aviso.value = data.error
      ? { tipo: 'error', texto: data.error_description || data.error }
      : { tipo: 'ok', texto: `${data.display_name ?? 'La cuenta'} quedó conectada.` }
    await cargar()
  } catch (e: any) {
    aviso.value = { tipo: 'error', texto: e?.message || 'No se pudo conectar la cuenta. Inténtalo de nuevo.' }
  }
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()
const marcar = (id: string, texto: string) => {
  clearTimeout(timers.get(id))
  estado.value[id] = texto
  timers.set(id, setTimeout(() => (estado.value[id] = ''), 3000))
}
// "token": el token del momento (24 h). "enlace": URL de 1 año que devuelve un token fresco cada vez que se abre.
const copiar = async (id: string, tipo: 'token' | 'enlace' = 'token') => {
  let token: string
  try {
    token = tipo === 'token' ? await tiktokService.getAccessToken(id) : (await tiktokService.getEnlace(id)).enlace
  } catch (e: any) {
    return e?.status === 401 ? salir(true) : marcar(id, 'No se pudo obtener')
  }
  try {
    await navigator.clipboard.writeText(token)
    marcar(id, tipo === 'token' ? '✓ Token copiado (sirve 24 h)' : '✓ Enlace copiado (dura 1 año)')
  } catch {
    tokenManual.value[id] = token
    marcar(id, 'Cópialo del recuadro')
  }
}

// Confirmación con <dialog> nativo: foco, Esc y fondo inerte los da el navegador.
const dlg = ref<HTMLDialogElement>()
const pregunta = ref<{ titulo: string; texto: string; accion: string; hacer: () => unknown }>()
const confirmar = (p: NonNullable<typeof pregunta.value>) => {
  pregunta.value = p
  dlg.value!.showModal()
}
// La acción corre SOLO con clic en el botón de confirmar; Esc, Cancelar o clic fuera no hacen nada.
const aceptar = () => {
  dlg.value!.close()
  pregunta.value?.hacer()
}
const desconectar = (id: string, handle: string) =>
  confirmar({
    titulo: `¿Desconectar @${handle}?`,
    texto: 'Se borra su token. Para volver a usarla tendrás que pulsar Conectar.',
    accion: 'Desconectar',
    hacer: async () => {
      await tiktokService.deleteAccount(id).catch(() => (aviso.value = { tipo: 'error', texto: 'No se pudo desconectar.' }))
      await cargar()
    },
  })

onMounted(async () => {
  // Sin la sesión firmada (logins anteriores) "Copiar token" no funciona. Aviso en vez de redirigir: sin bucles.
  sinClave.value = !localStorage.getItem('tiktok_panel_key')
  const { code, state, error, error_description } = route.query as Record<string, string | undefined>
  if (code || error) router.replace({ path: '/integraciones' }) // no dejar el code en la URL
  if (error) aviso.value = { tipo: 'error', texto: error_description || error }
  else if (code && state !== localStorage.getItem('tiktok_csrf_state'))
    aviso.value = { tipo: 'error', texto: 'La conexión expiró o se abrió en otra ventana. Pulsa Conectar otra vez.' }
  else if (code) {
    localStorage.removeItem('tiktok_csrf_state')
    return canjear(code)
  }
  cargar()
})
</script>

<template>
  <div class="panel">
    <aside class="sidebar">
      <div class="marca">
        <span class="logo" aria-hidden="true">B&amp;M</span>
        <span><strong>Boscán &amp; La Moni</strong><small>Panel de integraciones</small></span>
      </div>
      <nav aria-label="Secciones del panel">
        <button type="button" class="item" :aria-current="seccion === 'tiktok' ? 'page' : undefined" @click="seccion = 'tiktok'">
          <i class="fa-brands fa-tiktok" aria-hidden="true"></i> TikTok <span class="badge">{{ conectadas }}/{{ filas.length }}</span>
        </button>
        <a class="item" href="https://clipper.boscanymoni.com" target="_blank" rel="noopener">
          <i class="fa-solid fa-scissors" aria-hidden="true"></i> Clipper <i class="fa-solid fa-arrow-up-right-from-square badge" aria-hidden="true"></i>
        </a>
        <button type="button" class="item" :aria-current="seccion === 'sitio' ? 'page' : undefined" @click="seccion = 'sitio'">
          <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i> Editar el sitio
        </button>
      </nav>
      <button
        type="button"
        class="item salir"
        aria-label="Cerrar sesión"
        @click="confirmar({ titulo: '¿Cerrar sesión?', texto: 'Tendrás que volver a entrar con tu correo y contraseña.', accion: 'Cerrar sesión', hacer: salir })"
      >
        <i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i> <span>Cerrar sesión</span>
      </button>
    </aside>

    <main class="contenido">
      <section v-if="seccion === 'tiktok'" aria-labelledby="t-tiktok">
        <header class="encabezado">
          <div>
            <h1 id="t-tiktok">Cuentas de TikTok</h1>
            <p>Conecta cada cuenta una vez y copia su token cuando lo necesites.</p>
          </div>
          <span class="resumen" :class="{ ok: conectadas === filas.length }">{{ conectadas }} de {{ filas.length }} conectadas</span>
        </header>

        <p v-if="sinClave" class="aviso error" role="status">
          Para usar <strong>Copiar token</strong>, entra una vez más.
          <button type="button" class="btn primario" @click="salir(true)">Volver a entrar</button>
        </p>
        <p v-if="aviso" class="aviso" :class="aviso.tipo" role="status">
          {{ aviso.texto }}
          <button type="button" aria-label="Cerrar aviso" @click="aviso = null">×</button>
        </p>

        <p v-if="cargando" class="cargando" role="status"><span class="spinner" aria-hidden="true"></span> Cargando cuentas…</p>
        <ul v-else class="cuentas">
          <li v-for="{ handle, account } in filas" :key="handle" class="cuenta">
            <img v-if="account?.avatar_url" :src="account.avatar_url" alt="" class="avatar" />
            <span v-else class="avatar vacio" aria-hidden="true"><i class="fa-brands fa-tiktok"></i></span>
            <div class="texto">
              <strong>@{{ handle }}</strong>
              <small v-if="account" class="ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Conectada · hasta el {{ fecha(account.refresh_expires_at) }}</small>
              <small v-else>Sin conectar</small>
            </div>
            <div v-if="account" class="acciones">
              <span class="copia">
                <button type="button" class="btn primario" :aria-label="`Copiar token de @${handle}`" @click="copiar(account.open_id)">
                  <i class="fa-regular fa-copy" aria-hidden="true"></i> Copiar token
                </button>
                <button type="button" class="btn secundario" :aria-label="`Copiar enlace de 1 año de @${handle}`" @click="copiar(account.open_id, 'enlace')">
                  <i class="fa-solid fa-link" aria-hidden="true"></i> Enlace 1 año
                </button>
                <span class="estado" role="status">{{ estado[account.open_id] }}</span>
              </span>
              <button type="button" class="btn icono" :aria-label="`Desconectar @${handle}`" @click="desconectar(account.open_id, handle)">
                <i class="fa-solid fa-trash" aria-hidden="true"></i>
              </button>
            </div>
            <button v-else type="button" class="btn secundario" @click="conectar(handle)">
              <i class="fa-solid fa-link" aria-hidden="true"></i> Conectar
            </button>
            <label v-if="account && tokenManual[account.open_id]" class="manual">
              Token de @{{ handle }} (selecciónalo y cópialo)
              <input type="text" readonly :value="tokenManual[account.open_id]" @focus="($event.target as HTMLInputElement).select()" />
            </label>
          </li>
        </ul>

        <aside class="ayuda" aria-labelledby="t-ayuda">
          <h2 id="t-ayuda">¿Cómo conecto una cuenta?</h2>
          <ol>
            <li>Pulsa <strong>Conectar</strong> en la cuenta.</li>
            <li>En TikTok toca <strong>Switch account</strong> y entra con <em>esa</em> cuenta (con el QR desde el celular es lo más rápido).</li>
            <li>Pulsa <strong>Continue</strong>. Vuelves aquí y la cuenta sale <strong>Conectada</strong>.</li>
          </ol>
          <p>El <strong>token</strong> sirve <strong>24 h</strong> (límite de TikTok). Para automatizar usa el <strong>Enlace 1 año</strong>: cada vez que tu automatización lo abre, recibe un token nuevo. Funciona 365 días sin tocar nada.</p>
        </aside>
      </section>

      <section v-else aria-labelledby="t-sitio">
        <header class="encabezado">
          <div>
            <h1 id="t-sitio">Editar el sitio tú mismo</h1>
            <p>Le pides los cambios a Claude en lenguaje normal: él los hace, revisa que no se rompa nada, los publica y te avisa cuando ya se ven en la web.</p>
          </div>
        </header>
        <div class="ayuda">
          <ol>
            <li>En la Terminal: <code>cd ~/andersson-boscan-webpage &amp;&amp; claude</code></li>
            <li>Pide el cambio como un mensaje: <em>"cambia el precio del TikTok patrocinado a… y publícalo"</em>.</li>
            <li>Investigaciones: <em>"sube mi entrega nueva de periodismo, está en Descargas"</em>.</li>
            <li>Para deshacer: <em>"deshaz lo último que publicaste"</em>.</li>
          </ol>
          <p>La guía completa (y cómo preparar tu computadora la primera vez) está en <code>GUIA-ANDERSSON.md</code>, en la raíz del proyecto.</p>
        </div>
      </section>
    </main>

    <dialog ref="dlg" class="modal" aria-labelledby="m-titulo" closedby="any">
      <h3 id="m-titulo">{{ pregunta?.titulo }}</h3>
      <p>{{ pregunta?.texto }}</p>
      <form method="dialog" class="modal-acciones">
        <button class="btn fantasma" autofocus>Cancelar</button>
        <button type="button" class="btn peligro" @click="aceptar">{{ pregunta?.accion }}</button>
      </form>
    </dialog>
  </div>
</template>

<style lang="scss" scoped>
$rojo: #fe2c55;
$cian: #25f4ee;
$panel: #141418;
$borde: rgba(255, 255, 255, 0.08);
$suave: #9a9aa3;

.panel { display: flex; min-height: 100dvh; background: #0b0b0d; color: #f5f5f7; }

.sidebar {
  position: sticky; top: 0;
  display: flex; flex-direction: column; gap: 2rem;
  inline-size: 17rem; flex-shrink: 0; block-size: 100dvh;
  padding: 1.75rem 1rem;
  background: $panel; border-inline-end: 1px solid $borde;
  nav { display: flex; flex-direction: column; gap: 0.25rem; flex: 1; }
}
.marca {
  display: flex; align-items: center; gap: 0.75rem; padding-inline: 0.5rem; line-height: 1.2;
  span:last-child { display: flex; flex-direction: column; }
  small { color: $suave; font-size: 0.85rem; }
}
.logo {
  display: grid; place-items: center; inline-size: 2.5rem; block-size: 2.5rem;
  border-radius: 0.75rem; background: linear-gradient(135deg, $cian, $rojo);
  color: #000; font-weight: 800; font-size: 0.85rem;
}
.item {
  display: flex; align-items: center; gap: 0.75rem;
  inline-size: 100%; min-block-size: 2.75rem; padding: 0.6rem 0.75rem;
  border: 0; border-radius: 0.6rem; background: none;
  color: $suave; font: inherit; text-decoration: none; cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
  i:first-child { inline-size: 1.25rem; text-align: center; }
  &:hover { background: rgba(255, 255, 255, 0.05); color: #fff; }
  &[aria-current='page'] { background: rgba($rojo, 0.12); color: #fff; box-shadow: inset 3px 0 0 $rojo; }
}
.badge { margin-inline-start: auto; padding: 0.1rem 0.5rem; border-radius: 999px; background: rgba(255, 255, 255, 0.08); font-size: 0.8rem; }
.salir:hover { color: #ff6b81; }

.contenido { flex: 1; min-inline-size: 0; max-inline-size: 60rem; padding: 2.5rem clamp(1rem, 4vw, 3.5rem) 4rem; }
.encabezado {
  display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-block-end: 2rem;
  h1 { font-size: 2rem; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 0.35rem; }
  p { color: $suave; margin: 0; max-inline-size: 38rem; line-height: 1.5; }
}
.resumen {
  padding: 0.4rem 0.9rem; border-radius: 999px; border: 1px solid $borde; color: $suave; font-size: 0.9rem; white-space: nowrap;
  &.ok { color: #4ade80; border-color: rgba(74, 222, 128, 0.35); }
}
.aviso {
  display: flex; align-items: center; gap: 0.75rem; margin: 0 0 1.25rem; padding: 0.9rem 1rem; border-radius: 0.75rem;
  &.ok { background: rgba(74, 222, 128, 0.1); border: 1px solid rgba(74, 222, 128, 0.35); color: #86efac; }
  &.error { background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.35); color: #fca5a5; }
  button { margin-inline-start: auto; }
  button:not(.btn) { border: 0; background: none; color: inherit; font-size: 1.4rem; cursor: pointer; }
}
.cargando { display: flex; align-items: center; gap: 0.75rem; color: $suave; }
.spinner { inline-size: 1.1rem; block-size: 1.1rem; border: 2px solid rgba(255, 255, 255, 0.15); border-block-start-color: $rojo; border-radius: 50%; animation: girar 0.8s linear infinite; }
@keyframes girar { to { rotate: 360deg; } }

.cuentas { list-style: none; margin: 0; padding: 0; border: 1px solid $borde; border-radius: 1rem; background: $panel; }
.cuenta {
  display: flex; flex-wrap: wrap; align-items: center; gap: 0.9rem 1rem; padding: 1.1rem 1.25rem;
  & + & { border-block-start: 1px solid $borde; }
}
.avatar { inline-size: 2.75rem; block-size: 2.75rem; border-radius: 50%; object-fit: cover; }
.vacio { display: grid; place-items: center; background: rgba(255, 255, 255, 0.06); color: $suave; }
.texto {
  display: flex; flex-direction: column; gap: 0.3rem; flex: 1 1 12rem; min-inline-size: 0;
  strong { font-size: 1.05rem; overflow-wrap: anywhere; }
  small { font-size: 0.85rem; color: $suave; &.ok { color: #4ade80; } }
}
.acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
.copia { position: relative; display: inline-flex; flex-wrap: wrap; gap: 0.5rem; }
.estado { position: absolute; inset-block-start: 100%; inset-inline-end: 0; margin-block-start: 0.3rem; font-size: 0.8rem; color: $cian; white-space: nowrap; }
.manual {
  display: flex; flex-direction: column; gap: 0.4rem; inline-size: 100%; font-size: 0.85rem; color: $suave;
  input { padding: 0.6rem 0.75rem; border-radius: 0.5rem; border: 1px solid $borde; background: #0e0e11; color: #fff; font: 0.85rem ui-monospace, monospace; }
}

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;
  min-block-size: 2.5rem; min-inline-size: 2.5rem; padding: 0.55rem 1rem;
  border: 1px solid transparent; border-radius: 0.6rem;
  font: inherit; font-weight: 600; font-size: 0.95rem; white-space: nowrap; cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;
}
.primario { background: $rojo; color: #fff; &:hover { background: #e0244a; } }
.secundario { background: none; color: #fff; border-color: rgba(255, 255, 255, 0.2); &:hover { border-color: $rojo; background: rgba($rojo, 0.08); } }
.icono { padding: 0; background: none; color: $suave; border-color: $borde; &:hover { color: #ff6b81; } }
.fantasma { background: rgba(255, 255, 255, 0.08); color: #fff; }
.peligro { background: #ef4444; color: #fff; &:hover { background: #dc2626; } }
.item, .btn, .aviso button { &:focus-visible { outline: 2px solid $cian; outline-offset: 2px; } }

.ayuda {
  margin-block-start: 1.5rem; padding: 1.25rem 1.5rem; border: 1px dashed $borde; border-radius: 1rem; color: $suave; line-height: 1.6;
  h2 { font-size: 1.05rem; color: #fff; margin: 0 0 0.5rem; }
  ol { margin: 0 0 0.75rem; padding-inline-start: 1.3rem; }
  p { margin: 0; }
  strong, code { color: #fff; }
  code { background: rgba(255, 255, 255, 0.08); padding: 0.1rem 0.4rem; border-radius: 0.3rem; }
}

.modal {
  inline-size: min(26rem, calc(100% - 2rem)); margin: auto; padding: 1.75rem; // el reset global quita el margin que centra el <dialog>
  border: 1px solid $borde; border-radius: 1rem; background: $panel; color: #f5f5f7;
  h3 { margin: 0 0 0.5rem; font-size: 1.25rem; }
  p { margin: 0 0 1.5rem; color: $suave; line-height: 1.5; }
  &:modal { overscroll-behavior: contain; }
  &::backdrop { background: rgba(0, 0, 0, 0.7); overflow: hidden; overscroll-behavior: contain; }
}
.modal-acciones { display: flex; justify-content: flex-end; gap: 0.75rem; }

@media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 2.4s; } }
@media (forced-colors: active) { .item[aria-current='page'] { outline: 2px solid CanvasText; } }

// Celular: el sidebar pasa a barra superior.
@media (max-width: 48rem) {
  .panel { flex-direction: column; }
  .sidebar {
    z-index: 10; inline-size: auto; block-size: auto;
    flex-direction: row; flex-wrap: wrap; align-items: center; gap: 0.75rem;
    padding: 0.75rem 1rem; border-inline-end: 0; border-block-end: 1px solid $borde;
    nav { flex-direction: row; flex: 1 1 100%; order: 3; overflow-x: auto; }
  }
  .marca small { display: none; }
  .item { inline-size: auto; white-space: nowrap; &[aria-current='page'] { box-shadow: inset 0 -3px 0 $rojo; } }
  .salir { margin-inline-start: auto; span { display: none; } }
  .contenido { padding-block-start: 1.5rem; }
  .encabezado h1 { font-size: 1.6rem; }
}
</style>
