<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PanelLayout from '../components/PanelLayout.vue'
import GraficoDias from '../components/metricas/GraficoDias.vue'
import ListaTop, { type FilaTop } from '../components/metricas/ListaTop.vue'
import { cerrarSesion, sesion } from '../services/AuthService'

// Página /metricas: tráfico del sitio (public/visita.js → api/visita.ts) y Vercel Observability.
// La sesión del login se valida en /api/metricas.
type Fila = { _id: string; n: number }
type Vercel = { vistas: number; porDia: { _id: string; visitas: number }[]; paginas: Fila[]; paises: Fila[]; fuentes: Fila[] }
type Datos = {
  visitas: number
  visitantes: number
  ahora: number
  porDia: { _id: string; visitas: number; visitantes: number }[]
  paginas: Fila[]
  fuentes: Fila[]
  paises: Fila[]
  ciudades: Fila[]
  dispositivos: Fila[]
}
type DeVercel = { error: string } | Vercel

const RANGOS = [
  { n: 1, txt: 'Hoy' },
  { n: 7, txt: '7 días' },
  { n: 30, txt: '30 días' },
  { n: 90, txt: '90 días' },
  { n: 365, txt: '1 año' },
]

const router = useRouter()
const dias = ref(30)
const datos = ref<Datos | null>(null)
const vercel = ref<DeVercel | null>(null)
const error = ref('')
const cargandoPropio = ref(false)
const cargandoVercel = ref(false)
const cargando = computed(() => cargandoPropio.value || cargandoVercel.value)

// Lo último visto se muestra al instante mientras llega lo nuevo (se borra al cerrar sesión).
const llave = (parte: string, n: number) => `metricas:${parte}:${n}`
const leer = <T,>(k: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null')
  } catch {
    return null
  }
}
const guardar = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {}
}

// Cada bloque se pide por separado: el contador propio responde en ~1 s y Vercel puede tardar más.
async function pedir(parte: 'propio' | 'vercel', n: number) {
  const r = await fetch('/api/metricas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion()}` },
    body: JSON.stringify({ dias: n, parte }),
  })
  if (r.status === 401) {
    cerrarSesion()
    router.replace({ path: '/acceso-eureka', query: { r: '/metricas' } })
    return null
  }
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'No se pudieron leer las métricas.')
  return d
}

function cargar() {
  const n = dias.value
  error.value = ''
  datos.value = leer<Datos>(llave('propio', n))
  vercel.value = leer<DeVercel>(llave('vercel', n))
  cargandoPropio.value = cargandoVercel.value = true
  const vigente = () => n === dias.value // un clic posterior gana

  pedir('propio', n)
    .then((d) => {
      if (d && vigente()) guardar(llave('propio', n), (datos.value = d))
    })
    .catch((e) => vigente() && (error.value = (e as Error).message))
    .finally(() => vigente() && (cargandoPropio.value = false))

  pedir('vercel', n)
    .then((d) => {
      if (!d?.vercel || !vigente()) return
      vercel.value = d.vercel
      if (!('error' in d.vercel)) guardar(llave('vercel', n), d.vercel)
    })
    .catch((e) => vigente() && (vercel.value = { error: (e as Error).message }))
    .finally(() => vigente() && (cargandoVercel.value = false))
}
cargar()

function rango(n: number) {
  if (n === dias.value && !error.value) return
  dias.value = n
  cargar()
}

const fmt = (n: number) => n.toLocaleString('es-EC')
const textoRango = computed(() => RANGOS.find((r) => r.n === dias.value)?.txt.toLowerCase() ?? '')
const fechaLarga = new Intl.DateTimeFormat('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

// --- Limpieza de nombres para que se lean como personas, no como URLs ---
const sumar = (filas: FilaTop[]) => {
  const m = new Map<string, FilaTop>()
  for (const f of filas) {
    const ya = m.get(f.nombre)
    if (ya) ya.n += f.n
    else m.set(f.nombre, { ...f })
  }
  return [...m.values()].sort((a, b) => b.n - a.n)
}

const ARCHIVO = /\.(png|jpe?g|gif|svg|ico|webp|avif|css|js|json|xml|txt|webmanifest|map|woff2?)$/i
const paginas = (filas: Fila[]) =>
  sumar(
    filas
      .filter((f) => !ARCHIVO.test(f._id))
      .map((f) => {
        const p = f._id.replace(/index\.html$/, '').replace(/(.)\/$/, '$1') || '/'
        return { nombre: p === '/' ? 'Portada' : p, n: f.n, icono: p === '/' ? 'fa-solid fa-house' : 'fa-regular fa-file-lines' }
      }),
  )

const FUENTES: [RegExp, string, string][] = [
  [/^t\.co$|(^|\.)(x|twitter)\.com$/, 'X (Twitter)', 'fa-brands fa-x-twitter'],
  [/googlequicksearchbox|(^|\.)google\./, 'Google', 'fa-brands fa-google'],
  [/(^|\.)instagram\.com$/, 'Instagram', 'fa-brands fa-instagram'],
  [/(^|\.)facebook\.com$|^fb\./, 'Facebook', 'fa-brands fa-facebook'],
  [/(^|\.)threads\.(net|com)$/, 'Threads', 'fa-brands fa-threads'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'YouTube', 'fa-brands fa-youtube'],
  [/(^|\.)tiktok\.com$/, 'TikTok', 'fa-brands fa-tiktok'],
  [/whatsapp/, 'WhatsApp', 'fa-brands fa-whatsapp'],
  [/(^|\.)bing\.com$/, 'Bing', 'fa-brands fa-microsoft'],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, 'LinkedIn', 'fa-brands fa-linkedin'],
]
const fuentes = (filas: Fila[]) =>
  sumar(
    filas.map((f) => {
      const host = f._id.toLowerCase()
      const conocida = FUENTES.find(([re]) => re.test(host))
      return conocida
        ? { nombre: conocida[1], n: f.n, icono: conocida[2] }
        : { nombre: host.replace(/^www\./, '') || 'Directo', n: f.n, icono: 'fa-solid fa-link' }
    }),
  )

const regiones = new Intl.DisplayNames(['es'], { type: 'region' })
const paises = (filas: Fila[]) =>
  filas.map((f) => {
    const c = /^[A-Z]{2}$/i.test(f._id) ? f._id.toUpperCase() : ''
    let nombre = f._id || 'Desconocido'
    try {
      if (c) nombre = regiones.of(c) ?? c
    } catch {}
    const bandera = c ? String.fromCodePoint(...[...c].map((l) => 0x1f1a5 + l.charCodeAt(0))) : undefined
    return { nombre, n: f.n, bandera, icono: 'fa-solid fa-earth-americas' }
  })

// --- Vercel ---
const vc = computed(() => (vercel.value && !('error' in vercel.value) ? vercel.value : null))
const vcError = computed(() => (vercel.value && 'error' in vercel.value ? vercel.value.error : ''))
const vcResumen = computed(() => {
  const v = vc.value
  if (!v) return null
  const pico = v.porDia.reduce((a, d) => (d.visitas > (a?.visitas ?? -1) ? d : a), v.porDia[0])
  const f = fuentes(v.fuentes)
  const totalF = f.reduce((s, x) => s + x.n, 0) || 1
  return {
    pico,
    promedio: Math.round(v.vistas / Math.max(1, v.porDia.length)),
    fuente: f[0] ? { ...f[0], parte: Math.round((f[0].n * 100) / totalF) } : null,
  }
})

// --- Contador propio ---
const movil = computed(() => {
  const t = datos.value?.dispositivos.reduce((s, d) => s + d.n, 0) || 1
  return Math.round(((datos.value?.dispositivos.find((d) => d._id === 'movil')?.n ?? 0) * 100) / t)
})
</script>

<template>
  <PanelLayout>
    <div class="tablero">
      <header class="cabeza">
        <div class="titulo">
          <h1>Tráfico de la web</h1>
          <a href="https://vercel.com/proyectos-de-diego/andersson-boscan-webpage/analytics" target="_blank" rel="noopener">
            Abrir en Vercel <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
          </a>
        </div>
        <div class="rangos" role="group" aria-label="Periodo">
          <button
            v-for="r in RANGOS"
            :key="r.n"
            type="button"
            :aria-pressed="dias === r.n"
            @click="rango(r.n)"
          >
            <i v-if="cargando && dias === r.n" class="fa-solid fa-circle-notch giro" aria-hidden="true"></i>
            {{ r.txt }}
          </button>
        </div>
        <p class="estado" role="status">
          <template v-if="cargando">{{ datos || vc ? 'Actualizando' : 'Cargando' }} {{ textoRango }}…</template>
        </p>
      </header>

      <div v-if="error" class="alerta" role="alert">
        <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
        <span>{{ error }}</span>
        <button type="button" @click="cargar">Reintentar</button>
      </div>

      <section class="seccion" aria-labelledby="t-vercel">
          <h2 id="t-vercel">
            <i class="fa-solid fa-chart-line" aria-hidden="true"></i> Según Vercel
            <small>Páginas que vio gente (sin bots) · Vercel guarda solo los últimos 30 días</small>
          </h2>

          <!-- Esqueleto con la forma de la sección, para que nada salte al llegar los datos -->
          <div v-if="!vercel && cargandoVercel" class="esqueleto" aria-hidden="true">
            <div class="tarjetas">
              <span v-for="i in 4" :key="i" class="hueso tarjeta-h" />
            </div>
            <span class="hueso grafico-h" />
            <div class="listas">
              <span v-for="i in 2" :key="i" class="hueso lista-h" />
            </div>
          </div>

          <div v-if="vcError" class="alerta" role="alert">
            <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
            <span>{{ vcError }}</span>
            <button type="button" @click="cargar">Reintentar</button>
          </div>

          <template v-if="vc && vcResumen">
            <div class="tarjetas">
              <div class="tarjeta principal">
                <span><i class="fa-solid fa-eye" aria-hidden="true"></i> Páginas vistas</span>
                <strong>{{ fmt(vc.vistas) }}</strong>
              </div>
              <div v-if="vcResumen.pico" class="tarjeta">
                <span><i class="fa-solid fa-fire" aria-hidden="true"></i> Mejor día</span>
                <strong>{{ fmt(vcResumen.pico.visitas) }}</strong>
                <small>{{ fechaLarga.format(new Date(`${vcResumen.pico._id}T12:00:00Z`)) }}</small>
              </div>
              <div class="tarjeta">
                <span><i class="fa-solid fa-calendar-day" aria-hidden="true"></i> Promedio por día</span>
                <strong>{{ fmt(vcResumen.promedio) }}</strong>
              </div>
              <div v-if="vcResumen.fuente" class="tarjeta ancha">
                <span><i class="fa-solid fa-share-nodes" aria-hidden="true"></i> Llegan más desde</span>
                <strong class="fuente"><i :class="vcResumen.fuente.icono" aria-hidden="true"></i> {{ vcResumen.fuente.nombre }}</strong>
                <small>{{ vcResumen.fuente.parte }}% de las visitas con origen</small>
              </div>
            </div>

            <section v-if="vc.porDia.length > 1" class="caja">
              <h3><i class="fa-solid fa-chart-column" aria-hidden="true"></i> Páginas vistas por día</h3>
              <GraficoDias :dias="vc.porDia.map((d) => ({ fecha: d._id, n: d.visitas }))" unidad="vistas" />
            </section>

            <div class="listas">
              <ListaTop titulo="Páginas más vistas" icono="fa-solid fa-file-lines" :filas="paginas(vc.paginas)" />
              <ListaTop titulo="De dónde llegan" icono="fa-solid fa-share-nodes" :filas="fuentes(vc.fuentes)" />
              <ListaTop titulo="Países" icono="fa-solid fa-earth-americas" :filas="paises(vc.paises)" />
            </div>
          </template>
        </section>

      <section class="seccion" aria-labelledby="t-propio">
          <h2 id="t-propio">
            <i class="fa-solid fa-users" aria-hidden="true"></i> Contador propio
            <small>Visitantes únicos, ciudades y celular · desde el 1 de diciembre de 2026</small>
          </h2>
          <div v-if="!datos && cargandoPropio" class="esqueleto" aria-hidden="true">
            <div class="tarjetas">
              <span v-for="i in 4" :key="i" class="hueso tarjeta-h propio" />
            </div>
            <span class="hueso grafico-h" />
          </div>
          <template v-else-if="datos">
          <div class="tarjetas">
            <div class="tarjeta">
              <span><i class="fa-solid fa-eye" aria-hidden="true"></i> Páginas vistas</span>
              <strong>{{ fmt(datos.visitas) }}</strong>
            </div>
            <div class="tarjeta">
              <span><i class="fa-solid fa-user" aria-hidden="true"></i> Visitantes únicos</span>
              <strong>{{ fmt(datos.visitantes) }}</strong>
            </div>
            <div class="tarjeta">
              <span><i class="fa-solid fa-circle en-vivo" aria-hidden="true"></i> Ahora (últimos 30 min)</span>
              <strong>{{ fmt(datos.ahora) }}</strong>
            </div>
            <div class="tarjeta">
              <span><i class="fa-solid fa-mobile-screen" aria-hidden="true"></i> Desde el celular</span>
              <strong>{{ movil }}%</strong>
            </div>
          </div>

          <section v-if="datos.porDia.length > 1" class="caja">
            <h3><i class="fa-solid fa-chart-column" aria-hidden="true"></i> Páginas vistas por día</h3>
            <GraficoDias
              :dias="datos.porDia.map((d) => ({ fecha: d._id, n: d.visitas, extra: `${fmt(d.visitantes)} visitantes` }))"
              unidad="vistas"
            />
          </section>

          <div class="listas">
            <ListaTop titulo="Páginas más vistas" icono="fa-solid fa-file-lines" :filas="paginas(datos.paginas)" />
            <ListaTop titulo="De dónde llegan" icono="fa-solid fa-share-nodes" :filas="fuentes(datos.fuentes)" vacio="Todo directo por ahora." />
            <ListaTop titulo="Países" icono="fa-solid fa-earth-americas" :filas="paises(datos.paises)" />
            <ListaTop
              titulo="Ciudades"
              icono="fa-solid fa-city"
              :filas="datos.ciudades.map((c) => ({ nombre: c._id || 'Desconocida', n: c.n, icono: 'fa-solid fa-location-dot' }))"
            />
          </div>
          </template>
        </section>
    </div>
  </PanelLayout>
</template>

<style scoped lang="scss">
$cian: #25f4ee;
$rojo: #fe2c55;
$superficie: #141418;
$borde: rgba(255, 255, 255, 0.08);
$tinta-suave: #a1a1aa;

// Celular primero: una columna; las pantallas grandes suman columnas más abajo.
.tablero {
  max-inline-size: 72rem;
  margin-inline: auto;
  display: grid;
  gap: 1.25rem;
  font-size: 1.0625rem;
  line-height: 1.5;
}
.cabeza {
  display: grid;
  gap: 1rem;
}
.titulo {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem 1rem;
  h1 {
    margin: 0;
    font-size: clamp(1.75rem, 1.4rem + 1.5vw, 2.5rem);
    line-height: 1.15;
    text-wrap: balance;
  }
  a {
    color: $tinta-suave;
    font-size: 0.95rem;
    &:hover { color: #fff; }
    i { font-size: 0.75rem; }
  }
}
.rangos {
  display: grid;
  grid-template-columns: repeat(5, auto);
  gap: 0.125rem;
  padding: 0.25rem;
  border: 1px solid $borde;
  border-radius: 0.85rem;
  background: $superficie;
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-block-size: 2.75rem;
    padding: 0 0.25rem;
    border: 0;
    border-radius: 0.6rem;
    background: none;
    color: $tinta-suave;
    font: inherit;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    &:hover { color: #fff; }
    &[aria-pressed='true'] { background: #fff; color: #0a0a0a; }
    &:focus-visible { outline: 2px solid $cian; outline-offset: 2px; }
  }
}
.estado {
  margin: 0;
  min-block-size: 1.5em; // reserva el renglón para que el aviso no empuje la página
  color: $cian;
  font-size: 0.95rem;
}
.giro { animation: girar 0.8s linear infinite; }
@keyframes girar { to { rotate: 360deg; } }

.seccion {
  display: grid;
  gap: 1rem;
  & + & {
    margin-block-start: 1.5rem;
    padding-block-start: 2rem;
    border-block-start: 1px solid $borde;
  }
}
h2 {
  margin: 0;
  font-size: 1.4rem;
  line-height: 1.25;
  i { color: $cian; margin-inline-end: 0.35rem; }
  small {
    display: block;
    margin-block-start: 0.25rem;
    font-size: 0.95rem;
    font-weight: 400;
    color: $tinta-suave;
  }
}
h3 {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 1rem;
  font-size: 1.15rem;
  i { color: $cian; }
}
.caja {
  padding: 1.25rem;
  border: 1px solid $borde;
  border-radius: 1rem;
  background: $superficie;
}

.tarjetas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}
.tarjeta {
  display: grid;
  align-content: start;
  gap: 0.25rem;
  padding: 1rem;
  border: 1px solid $borde;
  border-radius: 1rem;
  background: $superficie;
  span {
    color: $tinta-suave;
    font-size: 0.95rem;
    i { color: $cian; inline-size: 1.1rem; margin-inline-end: 0.25rem; }
  }
  strong {
    font-size: clamp(1.6rem, 1.3rem + 1.2vw, 2.25rem);
    line-height: 1.15;
    overflow-wrap: anywhere;
  }
  small { color: $tinta-suave; font-size: 0.9rem; }
  &:is(.principal, .ancha) { grid-column: 1 / -1; }
  &.principal {
    strong { font-size: clamp(2.5rem, 2rem + 2.5vw, 3.5rem); }
  }
  .fuente { display: flex; align-items: center; gap: 0.5rem; font-size: clamp(1.35rem, 1.15rem + 0.8vw, 1.75rem); }
  .en-vivo { color: #4ade80; font-size: 0.65rem; vertical-align: middle; }
}

.listas {
  display: grid;
  gap: 1rem;
}

.alerta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  padding: 0.85rem 1rem;
  border: 1px solid rgba($rojo, 0.4);
  border-radius: 0.85rem;
  background: rgba($rojo, 0.08);
  color: #fecdd3;
  i { color: $rojo; }
  span { flex: 1 1 12rem; }
  button {
    min-block-size: 2.5rem;
    padding: 0 1rem;
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 0.6rem;
    background: none;
    color: #fff;
    font: inherit;
    cursor: pointer;
    &:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  }
}

// --- Esqueleto de carga ---
.esqueleto {
  display: grid;
  gap: 1rem;
}
.hueso {
  display: block;
  border-radius: 1rem;
  background: linear-gradient(90deg, #18181c 0%, #24242a 50%, #18181c 100%) 0 0 / 200% 100%;
  animation: brillo 1.4s ease-in-out infinite;
}
.tarjeta-h { block-size: 6.5rem; }
.tarjeta-h:first-child { grid-column: 1 / -1; block-size: 8rem; }
.tarjeta-h:last-child { grid-column: 1 / -1; }
.tarjeta-h.propio { grid-column: auto; block-size: 6.5rem; }
.grafico-h { block-size: 19rem; }
.lista-h { block-size: 22rem; }
@keyframes brillo { to { background-position: -200% 0; } }

@media (prefers-reduced-motion: reduce) {
  .hueso, .giro { animation: none; }
}

@media (min-width: 40rem) {
  .rangos { justify-self: start; }
  .rangos button { padding-inline: 1rem; }
}
@media (min-width: 64rem) {
  .tarjetas { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .tarjeta:is(.principal, .ancha), .tarjeta-h:is(:first-child, :last-child) { grid-column: auto; }
  .tarjeta.principal { strong { font-size: clamp(2.25rem, 1.8rem + 1.5vw, 3rem); } }
  .tarjeta-h:first-child { block-size: 6.5rem; }
  .listas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
