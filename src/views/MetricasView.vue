<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PanelLayout from '../components/PanelLayout.vue'
import { cerrarSesion, sesion } from '../services/AuthService'

// Página /metricas: tráfico del sitio (public/visita.js → api/visita.ts).
// La sesión del login se valida en /api/metricas.
type Fila = { _id: string; n: number }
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
  vercel:
    | { error: string }
    | { vistas: number; porDia: { _id: string; visitas: number }[]; paginas: Fila[]; paises: Fila[]; fuentes: Fila[] }
}

const router = useRouter()
const dias = ref(30)
const datos = ref<Datos | null>(null)
const error = ref('')
const cargando = ref(false)

async function cargar() {
  if (cargando.value) return
  cargando.value = true
  error.value = ''
  try {
    const r = await fetch('/api/metricas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion()}` },
      body: JSON.stringify({ dias: dias.value }),
    })
    if (r.status === 401) {
      cerrarSesion()
      return router.replace({ path: '/acceso-eureka', query: { r: '/metricas' } })
    }
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'No se pudieron leer las métricas.')
    datos.value = d
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    cargando.value = false
  }
}
cargar()

function rango(n: number) {
  dias.value = n
  cargar()
}

const fmt = (n: number) => n.toLocaleString('es-EC')
const pais = new Intl.DisplayNames(['es'], { type: 'region' })
const nombrePais = (c: string) => {
  try {
    return c ? pais.of(c) ?? c : 'Desconocido'
  } catch {
    return c
  }
}
const maxDia = computed(() => Math.max(1, ...(datos.value?.porDia.map((d) => d.visitas) ?? [])))
const vc = computed(() => (datos.value && !('error' in datos.value.vercel) ? datos.value.vercel : null))
const vcError = computed(() => (datos.value && 'error' in datos.value.vercel ? datos.value.vercel.error : ''))
const maxVc = computed(() => Math.max(1, ...(vc.value?.porDia.map((d) => d.visitas) ?? [])))
const listasVc = computed(() =>
  vc.value
    ? [
        { titulo: 'Páginas más vistas', filas: vc.value.paginas, nombre: (s: string) => s },
        { titulo: 'De dónde llegan', filas: vc.value.fuentes, nombre: (s: string) => s },
        { titulo: 'Países', filas: vc.value.paises, nombre: nombrePais },
      ]
    : [],
)
const movil = computed(() => {
  const t = datos.value?.dispositivos.reduce((s, d) => s + d.n, 0) || 1
  return Math.round(((datos.value?.dispositivos.find((d) => d._id === 'movil')?.n ?? 0) * 100) / t)
})
const listas = computed(() =>
  datos.value
    ? [
        { titulo: 'Páginas más vistas', filas: datos.value.paginas, nombre: (s: string) => s },
        { titulo: 'De dónde llegan', filas: datos.value.fuentes, nombre: (s: string) => s, vacio: 'Todo directo por ahora.' },
        { titulo: 'Países', filas: datos.value.paises, nombre: nombrePais },
        { titulo: 'Ciudades', filas: datos.value.ciudades, nombre: (s: string) => s },
      ]
    : [],
)
</script>

<template>
  <PanelLayout>
    <p v-if="!datos && cargando" class="nota">Cargando métricas…</p>
    <p v-if="!datos && error" class="error" role="alert">{{ error }}</p>
    <div v-if="datos" class="tablero">
      <header class="cabeza">
        <h1>Tráfico de boscanymoni.com</h1>
        <a class="vercel" href="https://vercel.com/proyectos-de-diego/andersson-boscan-webpage/analytics" target="_blank" rel="noopener">
          Ver también en Vercel Analytics ↗
        </a>
        <div class="rangos" role="group" aria-label="Periodo">
          <button
            v-for="n in [1, 7, 30, 90, 365]"
            :key="n"
            type="button"
            :aria-pressed="dias === n"
            :disabled="cargando"
            @click="rango(n)"
          >
            {{ n === 1 ? 'Hoy' : n === 365 ? '1 año' : `${n} días` }}
          </button>
        </div>
      </header>
      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <h2 class="bloque">Según Vercel <small>páginas que vio gente (sin bots) · historial de hasta 30 días</small></h2>
      <p v-if="vcError" class="error" role="alert">{{ vcError }}</p>
      <template v-if="vc">
        <section class="tarjetas">
          <div><span>Páginas vistas</span><strong>{{ fmt(vc.vistas) }}</strong></div>
        </section>
        <section v-if="vc.porDia.length > 1" class="caja">
          <h2>Por día</h2>
          <ol class="barras">
            <li v-for="d in vc.porDia" :key="d._id" :title="`${d._id}: ${fmt(d.visitas)} vistas`">
              <span class="barra" :style="{ blockSize: `${(d.visitas / maxVc) * 100}%` }" />
              <span class="sr">{{ d._id }}: {{ fmt(d.visitas) }} vistas</span>
            </li>
          </ol>
          <p class="nota">{{ vc.porDia[0]?._id }} → {{ vc.porDia.at(-1)?._id }}</p>
        </section>
        <div class="listas">
          <section v-for="l in listasVc" :key="l.titulo" class="caja">
            <h2>{{ l.titulo }}</h2>
            <p v-if="!l.filas.length" class="nota">Sin datos.</p>
            <ul class="filas">
              <li v-for="f in l.filas" :key="f._id">
                <span class="fondo" :style="{ inlineSize: `${(f.n / (l.filas[0]?.n ?? 1)) * 100}%` }" />
                <span class="nombre">{{ l.nombre(f._id) }}</span>
                <span class="num">{{ fmt(f.n) }}</span>
              </li>
            </ul>
          </section>
        </div>
      </template>

      <h2 class="bloque">Contador propio <small>visitantes únicos, ciudades y celular · desde el 1 de diciembre de 2026</small></h2>
      <section class="tarjetas" :aria-busy="cargando">
        <div><span>Páginas vistas</span><strong>{{ fmt(datos.visitas) }}</strong></div>
        <div><span>Visitantes únicos</span><strong>{{ fmt(datos.visitantes) }}</strong></div>
        <div><span>Ahora (últimos 30 min)</span><strong>{{ fmt(datos.ahora) }}</strong></div>
        <div><span>Desde el celular</span><strong>{{ movil }}%</strong></div>
      </section>

      <section v-if="datos.porDia.length > 1" class="caja">
        <h2>Por día</h2>
        <ol class="barras">
          <li
            v-for="d in datos.porDia"
            :key="d._id"
            :title="`${d._id}: ${fmt(d.visitas)} vistas, ${fmt(d.visitantes)} visitantes`"
          >
            <span class="barra" :style="{ blockSize: `${(d.visitas / maxDia) * 100}%` }" />
            <span class="sr">{{ d._id }}: {{ fmt(d.visitas) }} vistas, {{ fmt(d.visitantes) }} visitantes</span>
          </li>
        </ol>
        <p class="nota">{{ datos.porDia[0]?._id }} → {{ datos.porDia.at(-1)?._id }}</p>
      </section>

      <div class="listas">
        <section v-for="l in listas" :key="l.titulo" class="caja">
          <h2>{{ l.titulo }}</h2>
          <p v-if="!l.filas.length" class="nota">{{ l.vacio ?? 'Sin datos todavía.' }}</p>
          <ul class="filas">
            <li v-for="f in l.filas" :key="f._id">
              <span class="fondo" :style="{ inlineSize: `${(f.n / (l.filas[0]?.n ?? 1)) * 100}%` }" />
              <span class="nombre">{{ l.nombre(f._id) }}</span>
              <span class="num">{{ fmt(f.n) }}</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </PanelLayout>
</template>

<style scoped lang="scss">
.caja {
  background: #161616;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 1rem;
  padding: 1.5rem;
}
h1 {
  font-size: 2rem;
  line-height: 1.2;
  margin: 0;
}
h2 {
  font-size: 1.25rem;
  margin: 0 0 1rem;
}
input,
button {
  font: inherit;
  font-size: 1.15rem;
  border-radius: 0.6rem;
}
input {
  padding: 0.9rem 1rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: #0d0d0d;
  color: #fff;
}
button {
  padding: 0.75rem 1.1rem;
  border: 1px solid #fff;
  background: #fff;
  color: #0a0a0a;
  font-weight: 600;
  cursor: pointer;
  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
}
:is(input, button):focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
.error {
  color: #ff7b7b;
  margin: 0;
}
.nota {
  color: #bdbdbd;
  margin: 0.5rem 0 0;
}
.tablero {
  max-width: 72rem;
  margin: 0 auto;
  display: grid;
  gap: 1.25rem;
}
.cabeza {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
}
.bloque {
  font-size: 1.6rem;
  margin: 1rem 0 0;
  small {
    display: block;
    font-size: 1rem;
    font-weight: 400;
    color: #bdbdbd;
  }
}
.vercel {
  color: #bdbdbd;
  margin-inline-end: auto;
}
.rangos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  button {
    background: transparent;
    color: #fff;
    border-color: rgba(255, 255, 255, 0.25);
    font-weight: 400;
    &[aria-pressed='true'] {
      background: #fff;
      color: #0a0a0a;
    }
  }
}
.tarjetas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  gap: 1rem;
  div {
    background: #161616;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 1rem;
    padding: 1.25rem 1.5rem;
    display: grid;
    gap: 0.35rem;
  }
  span {
    color: #bdbdbd;
  }
  strong {
    font-size: 2.25rem;
    font-variant-numeric: tabular-nums;
  }
}
.barras {
  list-style: none;
  margin: 0;
  padding: 0;
  block-size: 10rem;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  li {
    flex: 1;
    block-size: 100%;
    display: flex;
    align-items: flex-end;
  }
  .barra {
    inline-size: 100%;
    min-block-size: 2px;
    background: #fff;
    border-radius: 2px 2px 0 0;
  }
  li:hover .barra {
    background: #bdbdbd;
  }
}
.sr {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.listas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
  gap: 1.25rem;
}
.filas {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.35rem;
  li {
    position: relative;
    display: flex;
    gap: 1rem;
    justify-content: space-between;
    padding: 0.45rem 0.6rem;
  }
  .fondo {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 0.4rem;
  }
  .nombre {
    position: relative;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .num {
    position: relative;
    font-variant-numeric: tabular-nums;
    color: #bdbdbd;
  }
}
</style>
