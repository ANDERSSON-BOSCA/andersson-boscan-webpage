<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { tiktokService, type TiktokAccount } from '../services/TiktokService'

const route = useRoute()
const router = useRouter()

// Client key de la app de TikTok: es público por diseño (va en la URL de
// autorización). El client_secret NO vive aquí: lo guarda el backend.
const CLIENT_KEY = (import.meta.env.VITE_TIKTOK_CLIENT_KEY as string | undefined) ?? ''

// Cuentas de TikTok del sandbox (Target Users). `nombre` empareja cuentas conectadas antes de guardar el @.
const CUENTAS_TIKTOK = [
  { handle: 'anderssonboscan' },
  { handle: 'boscanymoni' },
  { handle: 'monivelasquezv', nombre: 'Mónica Velásquez' },
  { handle: 'hachiboscan' },
  { handle: 'yeyodev' },
]

type Seccion = 'tiktok' | 'sitio'
const seccion = ref<Seccion>('tiktok')

const cargando = ref(true)
const conectando = ref(false)
const errorMsg = ref<string | null>(null)
const cuentas = ref<TiktokAccount[]>([])

const filas = computed(() => {
  const usadas = new Set<string>()
  const lista = CUENTAS_TIKTOK.map((c) => {
    const account = cuentas.value.find((a) => a.handle === c.handle || (!a.handle && c.nombre && a.display_name === c.nombre))
    if (account) usadas.add(account.open_id)
    return { handle: c.handle, account }
  })
  for (const a of cuentas.value) if (!usadas.has(a.open_id)) lista.push({ handle: a.handle || a.display_name || 'cuenta', account: a })
  return lista
})
const conectadas = computed(() => filas.value.filter((f) => f.account).length)

const fechaLarga = (ms?: number) =>
  ms ? new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

// ── Sesión ──────────────────────────────────────────────
const showLogoutModal = ref(false)
const salir = (renovar = false) => {
  localStorage.removeItem('access_token')
  localStorage.removeItem('tiktok_panel_key')
  router.replace(renovar ? '/acceso-eureka?renovar=1' : '/acceso-eureka')
}

// ── Toast ───────────────────────────────────────────────
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined
const avisar = (msg: string) => {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 3500)
}

// ── Cuentas ─────────────────────────────────────────────
const cargarCuentas = async () => {
  cargando.value = true
  try {
    cuentas.value = await tiktokService.getAccounts()
  } catch {
    errorMsg.value = 'No se pudieron cargar las cuentas. Recarga la página.'
  } finally {
    cargando.value = false
  }
}

const conectar = (handle: string) => {
  const csrfState = Math.random().toString(36).substring(2)
  localStorage.setItem('tiktok_csrf_state', csrfState)
  localStorage.setItem('tiktok_handle', handle)

  const params = new URLSearchParams({
    client_key: CLIENT_KEY,
    scope: 'user.info.basic,video.upload,video.publish',
    response_type: 'code',
    redirect_uri: `${window.location.origin}/integraciones`,
    state: csrfState,
    disable_auto_auth: '1', // siempre muestra "Switch account" para elegir la cuenta
  })
  window.location.href = `https://www.tiktok.com/v2/auth/authorize/?${params}`
}

const canjearCodigo = async (code: string) => {
  conectando.value = true
  errorMsg.value = null
  try {
    const handle = localStorage.getItem('tiktok_handle') ?? undefined
    localStorage.removeItem('tiktok_handle')
    const data = await tiktokService.exchangeToken(code, `${window.location.origin}/integraciones`, handle)
    if (data.error) errorMsg.value = data.error_description || data.error
    else {
      await cargarCuentas()
      avisar(`✅ ${data.display_name ?? 'Cuenta'} conectada`)
    }
  } catch (e: any) {
    errorMsg.value = e?.message || 'No se pudo conectar la cuenta. Inténtalo de nuevo.'
  } finally {
    conectando.value = false
    router.replace({ path: '/integraciones' }) // no dejar el code en la URL
  }
}

// ── Copiar token ────────────────────────────────────────
const estado = ref<Record<string, string>>({}) // mensaje por cuenta (live region)
const tokenManual = ref<Record<string, string>>({}) // si el portapapeles falla, se muestra para copiar a mano
const timers = new Map<string, ReturnType<typeof setTimeout>>()
const marcar = (id: string, msg: string) => {
  clearTimeout(timers.get(id))
  estado.value[id] = msg
  timers.set(id, setTimeout(() => (estado.value[id] = ''), 4000))
}

const copiarToken = async (openId: string) => {
  marcar(openId, 'Copiando…')
  let token: string
  try {
    token = await tiktokService.getAccessToken(openId)
  } catch (e: any) {
    if (e?.status === 401) return salir(true)
    return marcar(openId, 'No se pudo obtener el token')
  }
  try {
    await navigator.clipboard.writeText(token)
    marcar(openId, '✓ Copiado')
    avisar('📋 Token copiado. Sirve 24 h: vuelve a copiarlo cuando lo necesites.')
  } catch {
    tokenManual.value[openId] = token
    marcar(openId, 'Cópialo del recuadro')
  }
}

// ── Desconectar ─────────────────────────────────────────
const aBorrar = ref<{ open_id: string; handle: string } | null>(null)
const desconectar = async () => {
  if (!aBorrar.value) return
  try {
    await tiktokService.deleteAccount(aBorrar.value.open_id)
    avisar(`🗑️ @${aBorrar.value.handle} desconectada`)
    await cargarCuentas()
  } catch {
    avisar('❌ No se pudo desconectar la cuenta')
  } finally {
    aBorrar.value = null
  }
}

onMounted(() => {
  // Sin la sesión firmada (logins de antes) "Copiar token" no funciona: se pide entrar otra vez.
  if (!localStorage.getItem('tiktok_panel_key')) return salir(true)

  cargarCuentas()
  const { code, state, error } = route.query as Record<string, string | undefined>
  if (error) {
    errorMsg.value = (route.query.error_description as string) || error
    router.replace({ path: '/integraciones' })
  } else if (code && state) {
    if (state !== localStorage.getItem('tiktok_csrf_state')) {
      errorMsg.value = 'La conexión expiró o se abrió en otra ventana. Pulsa Conectar otra vez.'
      router.replace({ path: '/integraciones' })
      return
    }
    localStorage.removeItem('tiktok_csrf_state')
    canjearCodigo(code)
  }
})
</script>

<template>
  <div class="panel">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="marca">
        <span class="marca-logo" aria-hidden="true">B&amp;M</span>
        <span class="marca-texto">
          <strong>Boscán &amp; La Moni</strong>
          <small>Panel de integraciones</small>
        </span>
      </div>

      <nav class="nav" aria-label="Secciones del panel">
        <button
          type="button"
          class="nav-item"
          :aria-current="seccion === 'tiktok' ? 'page' : undefined"
          @click="seccion = 'tiktok'"
        >
          <i class="fa-brands fa-tiktok" aria-hidden="true"></i>
          <span>TikTok</span>
          <span class="nav-badge">{{ conectadas }}/{{ filas.length }}</span>
        </button>
        <a class="nav-item" href="https://clipper.boscanymoni.com" target="_blank" rel="noopener">
          <i class="fa-solid fa-scissors" aria-hidden="true"></i>
          <span>Clipper</span>
          <i class="fa-solid fa-arrow-up-right-from-square nav-ext" aria-hidden="true"></i>
        </a>
        <button
          type="button"
          class="nav-item"
          :aria-current="seccion === 'sitio' ? 'page' : undefined"
          @click="seccion = 'sitio'"
        >
          <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
          <span>Editar el sitio</span>
        </button>
      </nav>

      <button type="button" class="nav-item salir" @click="showLogoutModal = true">
        <i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i>
        <span>Cerrar sesión</span>
      </button>
    </aside>

    <!-- Contenido -->
    <main class="contenido">
      <!-- TikTok -->
      <section v-if="seccion === 'tiktok'" aria-labelledby="t-tiktok">
        <header class="encabezado">
          <div>
            <h1 id="t-tiktok">Cuentas de TikTok</h1>
            <p>Conecta cada cuenta una vez y copia su token cuando lo necesites.</p>
          </div>
          <span class="resumen" :class="{ ok: conectadas === filas.length }">
            {{ conectadas }} de {{ filas.length }} conectadas
          </span>
        </header>

        <div v-if="errorMsg" class="alerta" role="alert">
          <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
          <span>{{ errorMsg }}</span>
          <button type="button" class="alerta-cerrar" aria-label="Cerrar aviso" @click="errorMsg = null">×</button>
        </div>

        <div v-if="conectando" class="estado-carga" role="status">
          <span class="spinner" aria-hidden="true"></span> Conectando la cuenta…
        </div>

        <ul v-if="!cargando" class="cuentas">
          <li v-for="fila in filas" :key="fila.handle" class="cuenta" :class="{ conectada: fila.account }">
            <div class="cuenta-perfil">
              <img v-if="fila.account?.avatar_url" :src="fila.account.avatar_url" alt="" class="avatar" />
              <span v-else class="avatar avatar-vacio" aria-hidden="true"><i class="fa-brands fa-tiktok"></i></span>
              <div class="cuenta-texto">
                <strong>@{{ fila.handle }}</strong>
                <span v-if="fila.account" class="chip chip-ok">
                  <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
                  Conectada · hasta el {{ fechaLarga(fila.account.refresh_expires_at) }}
                </span>
                <span v-else class="chip">Sin conectar</span>
              </div>
            </div>

            <div class="cuenta-acciones">
              <template v-if="fila.account">
                <span class="copia">
                  <button
                    type="button"
                    class="btn btn-primario"
                    :aria-label="`Copiar token de @${fila.handle}`"
                    @click="copiarToken(fila.account.open_id)"
                  >
                    <i class="fa-regular fa-copy" aria-hidden="true"></i> Copiar token
                  </button>
                  <span class="copia-estado" role="status">{{ estado[fila.account.open_id] }}</span>
                </span>
                <button
                  type="button"
                  class="btn btn-icono"
                  :aria-label="`Desconectar @${fila.handle}`"
                  @click="aBorrar = { open_id: fila.account.open_id, handle: fila.handle }"
                >
                  <i class="fa-solid fa-trash" aria-hidden="true"></i>
                </button>
              </template>
              <button v-else type="button" class="btn btn-secundario" @click="conectar(fila.handle)">
                <i class="fa-solid fa-link" aria-hidden="true"></i> Conectar
              </button>
            </div>

            <label v-if="fila.account && tokenManual[fila.account.open_id]" class="token-manual">
              <span>Token de @{{ fila.handle }} (selecciónalo y cópialo):</span>
              <input type="text" readonly :value="tokenManual[fila.account.open_id]" @focus="($event.target as HTMLInputElement).select()" />
            </label>
          </li>
        </ul>
        <div v-else class="estado-carga" role="status"><span class="spinner" aria-hidden="true"></span> Cargando cuentas…</div>

        <aside class="ayuda" aria-labelledby="t-ayuda">
          <h2 id="t-ayuda">¿Cómo conecto una cuenta?</h2>
          <ol>
            <li>Pulsa <strong>Conectar</strong> en la cuenta.</li>
            <li>En TikTok toca <strong>Switch account</strong> y entra con <em>esa</em> cuenta (con el QR desde el celular es lo más rápido).</li>
            <li>Pulsa <strong>Continue</strong>. Vuelves aquí y la cuenta sale <strong>Conectada</strong>.</li>
          </ol>
          <p>La conexión dura <strong>1 año</strong> y se renueva sola. El token que copias sirve <strong>24 h</strong>: cuando venza, pulsa <strong>Copiar token</strong> otra vez.</p>
        </aside>
      </section>

      <!-- Editar el sitio -->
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

    <!-- Modales -->
    <div v-if="showLogoutModal" class="modal-fondo" @click.self="showLogoutModal = false">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-salir">
        <h3 id="m-salir">¿Cerrar sesión?</h3>
        <p>Tendrás que volver a entrar con tu correo y contraseña.</p>
        <div class="modal-acciones">
          <button type="button" class="btn btn-fantasma" @click="showLogoutModal = false">Cancelar</button>
          <button type="button" class="btn btn-peligro" @click="salir()">Cerrar sesión</button>
        </div>
      </div>
    </div>

    <div v-if="aBorrar" class="modal-fondo" @click.self="aBorrar = null">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-borrar">
        <h3 id="m-borrar">¿Desconectar @{{ aBorrar.handle }}?</h3>
        <p>Se borra su token. Para volver a usarla tendrás que pulsar Conectar de nuevo.</p>
        <div class="modal-acciones">
          <button type="button" class="btn btn-fantasma" @click="aBorrar = null">Cancelar</button>
          <button type="button" class="btn btn-peligro" @click="desconectar">Desconectar</button>
        </div>
      </div>
    </div>

    <transition name="toast">
      <div v-if="toast" class="toast" role="status">{{ toast }}</div>
    </transition>
  </div>
</template>

<style lang="scss" scoped>
$rojo: #fe2c55;
$cian: #25f4ee;
$fondo: #0b0b0d;
$panel: #141418;
$borde: rgba(255, 255, 255, 0.08);
$texto: #f5f5f7;
$suave: #9a9aa3;

.panel {
  display: flex;
  min-height: 100dvh;
  background: $fondo;
  color: $texto;
}

// ── Sidebar ──
.sidebar {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 2rem;
  inline-size: 17rem;
  flex-shrink: 0;
  block-size: 100dvh;
  padding: 1.75rem 1rem;
  background: $panel;
  border-inline-end: 1px solid $borde;
}

.marca {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-inline: 0.5rem;
}
.marca-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  border-radius: 0.75rem;
  background: linear-gradient(135deg, $cian, $rojo);
  color: #000;
  font-weight: 800;
  font-size: 0.85rem;
}
.marca-texto {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
  small { color: $suave; font-size: 0.85rem; }
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex: 1;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  inline-size: 100%;
  min-block-size: 2.75rem;
  padding: 0.6rem 0.75rem;
  border: 0;
  border-radius: 0.6rem;
  background: transparent;
  color: $suave;
  font: inherit;
  text-align: start;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;

  i:first-child { inline-size: 1.25rem; text-align: center; }
  &:hover { background: rgba(255, 255, 255, 0.05); color: $texto; }
  &:focus-visible { outline: 2px solid $cian; outline-offset: 2px; }
  &[aria-current='page'] {
    background: rgba($rojo, 0.12);
    color: $texto;
    box-shadow: inset 3px 0 0 $rojo; // indicador además del color
  }
}
.nav-badge {
  margin-inline-start: auto;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 0.8rem;
  color: $texto;
}
.nav-ext { margin-inline-start: auto; font-size: 0.75rem; }
.salir:hover { color: #ff6b81; }

// ── Contenido ──
.contenido {
  flex: 1;
  min-inline-size: 0;
  padding: 2.5rem clamp(1rem, 4vw, 3.5rem) 4rem;
  max-inline-size: 60rem;
}

.encabezado {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-block-end: 2rem;

  h1 { font-size: 2rem; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 0.35rem; }
  p { color: $suave; margin: 0; max-inline-size: 38rem; line-height: 1.5; }
}
.resumen {
  padding: 0.4rem 0.9rem;
  border-radius: 999px;
  border: 1px solid $borde;
  color: $suave;
  font-size: 0.9rem;
  white-space: nowrap;
  &.ok { color: #4ade80; border-color: rgba(74, 222, 128, 0.35); }
}

.alerta {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem 1rem;
  margin-block-end: 1.25rem;
  border-radius: 0.75rem;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  span { flex: 1; }
}
.alerta-cerrar {
  border: 0;
  background: none;
  color: inherit;
  font-size: 1.4rem;
  cursor: pointer;
  min-inline-size: 1.5rem;
}

.estado-carga {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 0;
  color: $suave;
}
.spinner {
  inline-size: 1.1rem;
  block-size: 1.1rem;
  border: 2px solid rgba(255, 255, 255, 0.15);
  border-block-start-color: $rojo;
  border-radius: 50%;
  animation: girar 0.8s linear infinite;
}
@keyframes girar { to { rotate: 360deg; } }

// ── Lista de cuentas ──
.cuentas {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid $borde;
  border-radius: 1rem;
  background: $panel;
  overflow: hidden;
}
.cuenta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.1rem 1.25rem;

  & + & { border-block-start: 1px solid $borde; }
}
.cuenta-perfil {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  flex: 1 1 15rem;
  min-inline-size: 0;
}
.avatar {
  inline-size: 2.75rem;
  block-size: 2.75rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}
.avatar-vacio {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.06);
  color: $suave;
}
.cuenta-texto {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-inline-size: 0;
  strong { font-size: 1.05rem; overflow-wrap: anywhere; }
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  inline-size: fit-content;
  font-size: 0.85rem;
  color: $suave;
}
.chip-ok { color: #4ade80; }

.cuenta-acciones {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.copia {
  position: relative;
  display: inline-flex;
}
.copia-estado {
  position: absolute;
  inset-block-start: 100%;
  inset-inline-end: 0;
  margin-block-start: 0.3rem;
  font-size: 0.8rem;
  color: $cian;
  white-space: nowrap;
}

.token-manual {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  inline-size: 100%;
  font-size: 0.85rem;
  color: $suave;
  input {
    inline-size: 100%;
    padding: 0.6rem 0.75rem;
    border-radius: 0.5rem;
    border: 1px solid $borde;
    background: #0e0e11;
    color: $texto;
    font-family: ui-monospace, monospace;
    font-size: 0.85rem;
  }
}

// ── Botones ──
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-block-size: 2.5rem;
  min-inline-size: 2.5rem;
  padding: 0.55rem 1rem;
  border-radius: 0.6rem;
  border: 1px solid transparent;
  font: inherit;
  font-weight: 600;
  font-size: 0.95rem;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;
  &:focus-visible { outline: 2px solid $cian; outline-offset: 2px; }
}
.btn-primario { background: $rojo; color: #fff; &:hover { background: #e0244a; } }
.btn-secundario {
  background: transparent;
  color: $texto;
  border-color: rgba(255, 255, 255, 0.2);
  &:hover { border-color: $rojo; background: rgba($rojo, 0.08); }
}
.btn-icono {
  padding: 0;
  background: transparent;
  color: $suave;
  border-color: $borde;
  &:hover { color: #ff6b81; border-color: rgba(255, 107, 129, 0.4); }
}
.btn-fantasma { background: rgba(255, 255, 255, 0.08); color: $texto; &:hover { background: rgba(255, 255, 255, 0.14); } }
.btn-peligro { background: #ef4444; color: #fff; &:hover { background: #dc2626; } }

// ── Ayuda ──
.ayuda {
  margin-block-start: 1.5rem;
  padding: 1.25rem 1.5rem;
  border-radius: 1rem;
  border: 1px dashed $borde;
  color: $suave;
  line-height: 1.6;

  h2 { font-size: 1.05rem; color: $texto; margin: 0 0 0.5rem; }
  ol { margin: 0 0 0.75rem; padding-inline-start: 1.3rem; }
  li + li { margin-block-start: 0.3rem; }
  p { margin: 0; }
  strong { color: $texto; }
  code { background: rgba(255, 255, 255, 0.08); padding: 0.1rem 0.4rem; border-radius: 0.3rem; color: $texto; }
}

// ── Modal y toast ──
.modal-fondo {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.7);
}
.modal {
  inline-size: min(26rem, 100%);
  padding: 1.75rem;
  border-radius: 1rem;
  background: $panel;
  border: 1px solid $borde;
  h3 { margin: 0 0 0.5rem; font-size: 1.25rem; }
  p { margin: 0 0 1.5rem; color: $suave; line-height: 1.5; }
}
.modal-acciones { display: flex; justify-content: flex-end; gap: 0.75rem; }

.toast {
  position: fixed;
  inset-block-end: 1.5rem;
  inset-inline: 1rem;
  margin-inline: auto;
  inline-size: fit-content;
  max-inline-size: calc(100% - 2rem);
  z-index: 60;
  padding: 0.8rem 1.25rem;
  border-radius: 999px;
  background: #1f1f25;
  border: 1px solid $borde;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  font-weight: 600;
}
.toast-enter-active, .toast-leave-active { transition: opacity 0.25s, translate 0.25s; }
.toast-enter-from, .toast-leave-to { opacity: 0; translate: 0 0.75rem; }

@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 2.4s; }
  .toast-enter-active, .toast-leave-active { transition: opacity 0.25s; }
  .toast-enter-from, .toast-leave-to { translate: none; }
}

// ── Celular: el sidebar pasa a barra superior ──
@media (max-width: 48rem) {
  .panel { flex-direction: column; }
  .sidebar {
    position: sticky;
    z-index: 10;
    inline-size: auto;
    block-size: auto;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    border-inline-end: 0;
    border-block-end: 1px solid $borde;
  }
  .marca-texto small { display: none; }
  .nav { flex-direction: row; flex: 1 1 100%; order: 3; overflow-x: auto; }
  .nav-item { inline-size: auto; white-space: nowrap; }
  .nav-item[aria-current='page'] { box-shadow: inset 0 -3px 0 $rojo; }
  .salir { inline-size: auto; margin-inline-start: auto; span { display: none; } }
  .contenido { padding-block-start: 1.5rem; }
  .encabezado h1 { font-size: 1.6rem; }
}

@media (forced-colors: active) {
  .nav-item[aria-current='page'] { outline: 2px solid CanvasText; }
}
</style>
