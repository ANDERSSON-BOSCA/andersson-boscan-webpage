<script setup lang="ts">
import { computed, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { aplicarMetas } from '@/router'
import AvisoActualizacion from '@/components/AvisoActualizacion.vue'
import SelectorIdioma from '@/components/SelectorIdioma.vue'
import { idioma } from '@/composables/useIdioma'

const route = useRoute()

// El selector flotante va en las páginas públicas; la portada trae el suyo
// (grande), el media kit va siempre en español y el panel interno no lo usa.
const SIN_FLOTANTE = new Set(['Portada', 'MediaKit', 'Login', 'Conector', 'Metricas', 'Integraciones'])
const mostrarFlotante = computed(() => !!route.name && !SIN_FLOTANTE.has(String(route.name)))

watchEffect(() => {
  if (typeof document !== 'undefined') document.documentElement.lang = idioma.value
})

// Al cambiar de idioma o de página: metas en el idioma actual y la URL con
// ?lang=en para que un enlace copiado abra en inglés.
watch([idioma, () => route.fullPath], () => {
  aplicarMetas(route)
  if (typeof window === 'undefined' || route.name === 'MediaKit') return
  const url = new URL(window.location.href)
  const tiene = url.searchParams.get('lang') === 'en'
  if (idioma.value === 'en' && !tiene) url.searchParams.set('lang', 'en')
  else if (idioma.value === 'es' && url.searchParams.has('lang')) url.searchParams.delete('lang')
  else return
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
})
</script>

<template>
  <div class="app-container">
    <RouterView />
    <SelectorIdioma v-if="mostrarFlotante" variante="flotante" />
    <AvisoActualizacion />
  </div>
</template>

<style lang="scss">
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>
