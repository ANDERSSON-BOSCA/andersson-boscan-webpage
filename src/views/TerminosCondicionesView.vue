<script setup lang="ts">
// Términos y Condiciones
import { enIngles } from '@/composables/useIdioma'
</script>

<template>
  <main class="terms-container">
    <div class="content-wrapper">
      <h1 class="title">{{ enIngles ? 'Terms and Conditions' : 'Términos y Condiciones' }}</h1>
      <div v-if="enIngles" class="card">
        <p class="description">
          All data and information collected on this website are strictly confidential
          and the exclusive property of <strong>Andersson Boscán</strong> and <strong>Mónica Velásquez</strong>.
        </p>
        <p class="description">
          Any unauthorized use, reproduction or distribution of its content is strictly prohibited.
        </p>
        <p class="description">
          Our internal tool "Andersson Publicador" uses the YouTube API Services to
          publish on our own channels. By using it, you agree to the
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube Terms of Service</a>
          and the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google Privacy Policy</a>.
          How we handle data is explained in our
          <a href="/politica-de-privacidad">Privacy Policy</a>.
        </p>
      </div>
      <div v-else class="card">
        <p class="description">
          Todos los datos e información recopilados en este sitio web son estrictamente reservados 
          y propiedad exclusiva de <strong>Andersson Boscán</strong> y <strong>Mónica Velásquez</strong>.
        </p>
        <p class="description">
          El uso no autorizado, reproducción o distribución de cualquier contenido está estrictamente prohibido.
        </p>
        <p class="description">
          Nuestra herramienta interna "Andersson Publicador" usa los Servicios de la API de YouTube para
          publicar en nuestros propios canales. Al usarla, usted acepta los
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">Términos de Servicio de YouTube</a>
          y la <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Política de Privacidad de Google</a>.
          El tratamiento de datos se explica en nuestra
          <a href="/politica-de-privacidad">Política de Privacidad</a>.
        </p>
      </div>
    </div>
  </main>
</template>

<style lang="scss" scoped>
.terms-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 2rem;
  background-color: var(--color-background-primary, #111111);
}

.content-wrapper {
  max-width: 600px;
  width: 100%;
}

.title {
  color: var(--color-text-primary, #ffffff);
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 2rem;
  text-align: center;
  letter-spacing: -0.02em;
}

.card {
  background-color: var(--color-background-secondary, #1a1a1a);
  border: 1px solid var(--color-border-primary, rgba(255, 255, 255, 0.1));
  border-radius: 16px;
  padding: 2.5rem;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.description {
  color: var(--color-text-secondary, #a0a0a0);
  font-size: 1.47rem;
  line-height: 1.6;
  margin-bottom: 1.5rem;
  
  &:last-child {
    margin-bottom: 0;
  }

  strong {
    color: var(--color-text-primary, #ffffff);
    font-weight: 600;
  }

  a {
    color: var(--color-text-primary, #ffffff);
    text-decoration: underline;
  }
}
</style>
