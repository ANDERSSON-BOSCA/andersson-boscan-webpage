<script setup lang="ts">
import { computed } from 'vue'

// Columnas por día: una sola serie, eje Y con valores redondos,
// solo el pico lleva su número y cada barra muestra su detalle al pasar o enfocar.
const props = defineProps<{ dias: { fecha: string; n: number; extra?: string }[]; unidad: string }>()

const fmt = (n: number) => n.toLocaleString('es-EC')
const corto = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)} mil` : fmt(n))
const fecha = new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const larga = new Intl.DateTimeFormat('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const dia = (f: string, formato = fecha) => formato.format(new Date(`${f}T12:00:00Z`))

// Tope redondo (múltiplo par de 10^k) para que las líneas guía y su mitad caigan en números limpios.
const tope = computed(() => {
  const max = Math.max(1, ...props.dias.map((d) => d.n))
  const base = 10 ** Math.floor(Math.log10(max))
  return ([1, 2, 3, 4, 6, 8, 10].find((m) => m * base >= max) ?? 10) * base
})
const pico = computed(() => props.dias.reduce((a, d) => (d.n > a.n ? d : a), props.dias[0] ?? { fecha: '', n: 0 }))
const ejeX = computed(() => {
  const d = props.dias
  return d.length > 2 ? [d[0], d[Math.floor(d.length / 2)], d.at(-1)] : d
})
const lado = (i: number) => (i < props.dias.length / 4 ? 'inicio' : i > (props.dias.length * 3) / 4 ? 'fin' : '')
</script>

<template>
  <figure class="grafico">
    <div class="area">
      <div class="guias" aria-hidden="true">
        <span v-for="v in [tope, tope / 2, 0]" :key="v"><small>{{ corto(v) }}</small></span>
      </div>
      <ol class="columnas" :aria-label="`${unidad} por día`">
        <li
          v-for="(d, i) in dias"
          :key="d.fecha"
          :class="[lado(i), { pico: d === pico && d.n > 0 }]"
          tabindex="0"
          :aria-label="`${dia(d.fecha, larga)}: ${fmt(d.n)} ${unidad}${d.extra ? `, ${d.extra}` : ''}`"
        >
          <span class="barra" :style="{ blockSize: `${(d.n / tope) * 100}%` }">
            <b v-if="d === pico && d.n > 0" class="valor" aria-hidden="true">{{ fmt(d.n) }}</b>
          </span>
          <span class="tip" aria-hidden="true">
            <strong>{{ fmt(d.n) }} {{ unidad }}</strong>
            <template v-if="d.extra"> · {{ d.extra }}</template>
            <small>{{ dia(d.fecha, larga) }}</small>
          </span>
        </li>
      </ol>
    </div>
    <div class="eje-x" aria-hidden="true">
      <span v-for="d in ejeX" :key="d?.fecha">{{ d && dia(d.fecha) }}</span>
    </div>
    <details class="tabla">
      <summary><i class="fa-solid fa-table" aria-hidden="true"></i> Ver como tabla</summary>
      <table>
        <thead><tr><th scope="col">Día</th><th scope="col">{{ unidad }}</th></tr></thead>
        <tbody>
          <tr v-for="d in dias" :key="d.fecha">
            <td>{{ dia(d.fecha, larga) }}</td>
            <td>{{ fmt(d.n) }}<template v-if="d.extra"> · {{ d.extra }}</template></td>
          </tr>
        </tbody>
      </table>
    </details>
  </figure>
</template>

<style scoped lang="scss">
$cian: #25f4ee;
$tinta-suave: #a1a1aa;
$guia: rgba(255, 255, 255, 0.08);

.grafico { margin: 0; }
.area {
  position: relative;
  block-size: 12rem;
  padding-block-start: 1.75rem; // aire para el número del pico
  padding-inline-start: 2.75rem; // columna de valores del eje Y
}
.guias {
  position: absolute;
  inset: 1.75rem 0 0 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  span { position: relative; border-block-start: 1px solid $guia; }
  span:last-child { border-color: rgba(255, 255, 255, 0.2); }
  small {
    position: absolute;
    inset-inline-start: 0;
    translate: 0 -50%;
    font-size: 0.8rem;
    color: $tinta-suave;
    font-variant-numeric: tabular-nums;
  }
}
.columnas {
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;
  block-size: 100%;
  display: flex;
  align-items: flex-end;
  li {
    position: relative;
    flex: 1;
    block-size: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-inline: 1px; // 2px de aire entre barras vecinas
    outline: none;
  }
}
.barra {
  position: relative;
  inline-size: min(100%, 1.5rem);
  min-block-size: 2px;
  background: $cian;
  border-radius: 4px 4px 0 0;
  opacity: 0.75;
  transition: opacity 0.15s;
}
.pico .barra { opacity: 1; }
li:is(:hover, :focus-visible) .barra { opacity: 1; outline: 2px solid #fff; outline-offset: 1px; }
.valor {
  position: absolute;
  inset-block-end: calc(100% + 0.3rem);
  inset-inline-start: 50%;
  translate: -50% 0;
  font-size: 0.9rem;
  white-space: nowrap;
}
.fin .valor { inset-inline-start: auto; inset-inline-end: 0; translate: none; }
.inicio .valor { translate: none; inset-inline-start: 0; }

.tip {
  position: absolute;
  z-index: 2;
  inset-block-end: calc(100% + 0.5rem);
  inset-inline-start: 50%;
  translate: -50% 0;
  display: none;
  min-inline-size: 10rem;
  padding: 0.6rem 0.8rem;
  border-radius: 0.6rem;
  background: #fafafa;
  color: #0a0a0a;
  font-size: 0.95rem;
  line-height: 1.35;
  box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.5);
  pointer-events: none;
  small { display: block; color: #52525b; }
}
.inicio .tip { inset-inline-start: 0; translate: none; }
.fin .tip { inset-inline-start: auto; inset-inline-end: 0; translate: none; }
li:is(:hover, :focus-visible) .tip { display: block; }

.eje-x {
  display: flex;
  justify-content: space-between;
  margin-block-start: 0.5rem;
  padding-inline-start: 2.75rem;
  color: $tinta-suave;
  font-size: 0.85rem;
}
.tabla {
  margin-block-start: 1rem;
  summary {
    cursor: pointer;
    color: $tinta-suave;
    min-block-size: 2.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    &:focus-visible { outline: 2px solid #fff; outline-offset: 2px; border-radius: 0.4rem; }
  }
  table { inline-size: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { text-align: start; padding: 0.5rem 0; border-block-end: 1px solid $guia; }
  th:last-child, td:last-child { text-align: end; }
  th { color: $tinta-suave; font-weight: 500; }
}

@media (min-width: 48rem) {
  .area { block-size: 15rem; }
}
@media (prefers-reduced-motion: reduce) {
  .barra { transition: none; }
}
@media (forced-colors: active) {
  .barra { background: CanvasText; }
}
</style>
