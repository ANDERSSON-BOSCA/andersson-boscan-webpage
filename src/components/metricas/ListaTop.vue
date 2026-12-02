<script setup lang="ts">
import { computed, ref } from 'vue'

export type FilaTop = { nombre: string; n: number; icono?: string; bandera?: string }

// Ranking con barra de fondo proporcional; muestra 8 y el resto bajo "Ver todas".
const props = defineProps<{ titulo: string; icono: string; filas: FilaTop[]; vacio?: string }>()
const todas = ref(false)
const visibles = computed(() => (todas.value ? props.filas : props.filas.slice(0, 8)))
const total = computed(() => props.filas.reduce((s, f) => s + f.n, 0) || 1)
const fmt = (n: number) => n.toLocaleString('es-EC')
</script>

<template>
  <section class="lista">
    <h3><i :class="icono" aria-hidden="true"></i> {{ titulo }}</h3>
    <p v-if="!filas.length" class="vacio">{{ vacio ?? 'Sin datos todavía.' }}</p>
    <ol v-else>
      <li v-for="f in visibles" :key="f.nombre">
        <span class="fondo" :style="{ inlineSize: `${(f.n / (filas[0]?.n || 1)) * 100}%` }" aria-hidden="true" />
        <span class="nombre">
          <span v-if="f.bandera" class="bandera" aria-hidden="true">{{ f.bandera }}</span>
          <i v-else-if="f.icono" :class="f.icono" aria-hidden="true"></i>
          {{ f.nombre }}
        </span>
        <span class="num">{{ fmt(f.n) }} <small>{{ Math.round((f.n * 100) / total) }}%</small></span>
      </li>
    </ol>
    <button v-if="filas.length > 8" type="button" class="mas" :aria-expanded="todas" @click="todas = !todas">
      <i :class="todas ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'" aria-hidden="true"></i>
      {{ todas ? 'Ver menos' : `Ver todas (${filas.length})` }}
    </button>
  </section>
</template>

<style scoped lang="scss">
$tinta-suave: #a1a1aa;

.lista {
  background: #141418;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 1rem;
  padding: 1.25rem;
}
h3 {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 1rem;
  font-size: 1.15rem;
  i { color: #25f4ee; }
}
ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.3rem;
}
li {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-block-size: 2.75rem;
  padding: 0.4rem 0.75rem;
}
.fondo {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  border-radius: 0.5rem;
  background: rgba(37, 244, 238, 0.1);
}
.nombre {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-inline-size: 0;
  overflow-wrap: anywhere;
  i { inline-size: 1.25rem; text-align: center; color: $tinta-suave; flex-shrink: 0; }
}
.bandera { font-size: 1.25rem; line-height: 1; }
.num {
  position: relative;
  flex-shrink: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  small { font-weight: 400; color: $tinta-suave; margin-inline-start: 0.35rem; }
}
.vacio { color: $tinta-suave; margin: 0; }
.mas {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  margin-block-start: 0.5rem;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: $tinta-suave;
  font: inherit;
  cursor: pointer;
  &:hover { color: #fff; background: rgba(255, 255, 255, 0.05); }
  &:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
}
</style>
