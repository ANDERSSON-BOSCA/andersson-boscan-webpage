<script setup lang="ts">
import { useRouter } from 'vue-router'
import { cerrarSesion } from '../services/AuthService'

// Marco del panel interno: sidebar con todas las secciones privadas.
// RouterLink pone aria-current="page" en la sección abierta.
const router = useRouter()
const salir = () => {
  cerrarSesion()
  router.replace('/acceso-eureka')
}
</script>

<template>
  <div class="panel">
    <aside class="sidebar">
      <div class="marca">
        <span class="logo" aria-hidden="true">B&amp;M</span>
        <span><strong>Boscán &amp; La Moni</strong><small>Panel interno</small></span>
      </div>
      <nav aria-label="Panel interno">
        <RouterLink class="item" to="/metricas"><i class="fa-solid fa-chart-column" aria-hidden="true"></i> Métricas</RouterLink>
        <RouterLink class="item" to="/mcp"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i> Editar el sitio</RouterLink>
        <RouterLink class="item" to="/integraciones"><i class="fa-brands fa-tiktok" aria-hidden="true"></i> TikTok</RouterLink>
        <a class="item" href="https://clips.boscanymoni.com" target="_blank" rel="noopener">
          <i class="fa-solid fa-scissors" aria-hidden="true"></i> Clipper <i class="fa-solid fa-arrow-up-right-from-square ext" aria-hidden="true"></i>
        </a>
        <a class="item" href="/" target="_blank" rel="noopener">
          <i class="fa-solid fa-globe" aria-hidden="true"></i> Ver la web <i class="fa-solid fa-arrow-up-right-from-square ext" aria-hidden="true"></i>
        </a>
      </nav>
      <button type="button" class="item salir" @click="salir">
        <i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i> <span>Cerrar sesión</span>
      </button>
    </aside>
    <main class="contenido">
      <slot />
    </main>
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
  &:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  &[aria-current='page'] { background: rgba($rojo, 0.12); color: #fff; box-shadow: inset 3px 0 0 $rojo; }
}
.ext { margin-inline-start: auto; font-size: 0.75rem; }
.salir:hover { color: #ff6b81; }

.contenido { flex: 1; min-inline-size: 0; padding: 2.5rem clamp(1rem, 4vw, 3.5rem) 4rem; }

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
  .ext { display: none; }
  .salir { inline-size: auto; margin-inline-start: auto; }
  // Solo el ícono en el celular; el texto queda para lectores de pantalla.
  .salir span { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .contenido { padding-block-start: 1.5rem; }
}
</style>
