<script setup lang="ts">
/**
 * Selector de idioma ES | EN.
 * - variante "portada": grande, arriba a la izquierda de la portada (y arriba al centro en celular).
 * - variante "flotante": compacto, fijo abajo a la izquierda en las demás páginas públicas.
 */
import { idioma, setIdioma, type Idioma } from '@/composables/useIdioma'

withDefaults(defineProps<{ variante?: 'portada' | 'flotante' }>(), { variante: 'flotante' })
const emit = defineEmits<{ (e: 'cambio', l: Idioma): void }>()

const opciones: { id: Idioma; corto: string; largo: string }[] = [
  { id: 'es', corto: 'ES', largo: 'Español' },
  { id: 'en', corto: 'EN', largo: 'English' },
]

function elegir(l: Idioma) {
  if (l === idioma.value) return
  setIdioma(l)
  emit('cambio', l)
}
</script>

<template>
  <div
    class="idi"
    :class="`idi--${variante}`"
    role="group"
    :aria-label="idioma === 'en' ? 'Language' : 'Idioma'"
  >
    <button
      v-for="o in opciones"
      :key="o.id"
      type="button"
      class="idi__op"
      :class="{ 'is-on': idioma === o.id }"
      :aria-pressed="idioma === o.id"
      :lang="o.id"
      @click="elegir(o.id)"
    >
      <span class="idi__corto">{{ o.corto }}</span>
      <span class="idi__largo">{{ o.largo }}</span>
    </button>
  </div>
</template>

<style lang="scss" scoped>
$red: #c8392b;
$ink: #0b0b0b;

.idi {
  display: inline-flex;
  align-items: stretch;
  padding: 0.3rem;
  gap: 0.25rem;
  border-radius: 999px;
  font-family: 'DM Sans', sans-serif;
  user-select: none;

  &__op {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    border: 0;
    border-radius: 999px;
    cursor: pointer;
    background: transparent;
    color: inherit;
    font: inherit;
    transition: background 0.25s ease, color 0.25s ease, box-shadow 0.25s ease;
    &:focus-visible { outline: 2px solid $red; outline-offset: 2px; }
  }
  &__corto { font-weight: 600; letter-spacing: 0.12em; }
  &__largo { letter-spacing: 0.04em; }

  /* Portada: grande y a la vista */
  &--portada {
    position: absolute;
    z-index: 9;
    top: clamp(1.4rem, 4vh, 2.6rem);
    left: clamp(1.1rem, 3vw, 2.5rem);
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(255, 255, 255, 0.95);
    box-shadow: 0 0.9rem 2.2rem rgba(0, 0, 0, 0.12), inset 0 1px 0 #fff;
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    color: rgba(11, 11, 11, 0.62);

    .idi__op { padding: 0.75rem 1.35rem; font-size: 1.3rem; }
    .idi__corto { font-size: 1.15rem; color: $red; }
    .idi__op.is-on {
      background: $ink;
      color: #fff;
      box-shadow: 0 0.4rem 1rem rgba(0, 0, 0, 0.25);
      .idi__corto { color: #ff8a7d; }
    }
    .idi__op:not(.is-on):hover { background: rgba(0, 0, 0, 0.06); color: $ink; }

    /* Pantallas medianas: solo ES / EN para no chocar con el logo */
    @media (max-width: 1150px) and (min-width: 641px) {
      .idi__largo { display: none; }
      .idi__corto { font-size: 1.3rem; }
    }

    /* Celular: arriba al centro, debajo del logo, y solo la palabra */
    @media (max-width: 640px) {
      left: 50%;
      transform: translateX(-50%);
      top: 5.2rem;
      .idi__op { padding: 0.6rem 1.1rem; font-size: 1.2rem; }
      .idi__corto { display: none; }
    }
  }

  /* Resto de páginas: compacto y fijo */
  &--flotante {
    position: fixed;
    z-index: 9000;
    left: 1rem;
    bottom: 3.6rem;
    background: rgba(12, 12, 12, 0.86);
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow: 0 0.6rem 1.6rem rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    color: rgba(255, 255, 255, 0.7);

    .idi__op { padding: 0.5rem 0.9rem; font-size: 1.1rem; }
    .idi__largo { display: none; }
    .idi__op.is-on { background: #fff; color: $ink; }
    .idi__op:not(.is-on):hover { color: #fff; }
  }
}
</style>
