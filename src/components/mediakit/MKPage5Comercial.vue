<template>
  <section class="mk-section p5" ref="sectionEl">
    <div class="p5__bg" ref="bgEl"></div>
    <div class="p5__overlay"></div>

    <div class="p5__inner">
      <!-- IA Comercial -->
      <div class="p5__col p5__col--ia" ref="iaColEl">
        <div class="p5__badge"><i class="fa-solid fa-robot"></i> {{ t('El espacio estrella — solo 5 cupos', 'The star spot — only 5 slots') }}</div>
        <h2 class="p5__title">{{ t('COMERCIAL IA', 'ULTRAREALISTIC') }}<br>{{ t('ULTRAREALISTA', 'AI COMMERCIAL') }}<br>{{ t('EN EL PROGRAMA', 'ON THE SHOW') }}</h2>
        <p class="p5__body">
          {{ t(
            'Nos encargamos de la idea creativa y de producir con IA un comercial cinematográfico con Moni y Boscán como protagonistas. Tu marca frente a un millón de reproducciones al día en 5 plataformas simultáneas. Contrato mínimo de 6 meses.',
            'We handle the creative idea and produce a cinematic AI commercial starring Moni and Boscán. Your brand in front of a million plays a day across 5 platforms at once. 6-month minimum contract.'
          ) }}
        </p>
        <ul class="p5__list">
          <li>{{ t('Producción completa del comercial con IA incluida', 'Full AI commercial production included') }}</li>
          <li>{{ t('Distribución en YT · FB · IG · TikTok · Spotify cada día', 'Daily distribution on YT · FB · IG · TikTok · Spotify') }}</li>
          <li>{{ t('22 episodios al mes · rotación diaria garantizada', '22 episodes a month · guaranteed daily rotation') }}</li>
          <li>{{ t('Reporte mensual de alcance e impresiones', 'Monthly reach and impressions report') }}</li>
          <li>{{ t('Solo 5 marcas simultáneas · exclusividad de categoría', 'Only 5 brands at a time · category exclusivity') }}</li>
        </ul>
        <button class="p5__cta-btn" @click="openModal">
          <i class="fa-solid fa-arrow-right"></i> {{ t('Solicitar propuesta', 'Request a proposal') }}
        </button>
        <div class="p5__reach">{{ t('~10M impresiones estimadas por mes', '~10M estimated impressions per month') }}</div>
        <div class="p5__cupos"><i class="fa-solid fa-triangle-exclamation"></i> {{ t('Solo quedan 5 cupos disponibles', 'Only 5 slots left') }}</div>
      </div>

      <div class="p5__separator" ref="separatorEl"></div>

      <!-- Spotify -->
      <div class="p5__col p5__col--spotify" ref="spotifyColEl">
        <div class="p5__badge p5__badge--gold"><i class="fa-brands fa-spotify"></i> {{ t('Podcast Boscán · Patrocinador único', 'Boscán Podcast · Sole sponsor') }}</div>
        <h2 class="p5__spotify-title">{{ t('AUSPICIANTE EXCLUSIVO', 'EXCLUSIVE SPONSOR') }}<br>{{ t('DEL PODCAST BOSCÁN', 'OF THE BOSCÁN PODCAST') }}</h2>
        <p class="p5__body">
          {{ t(
            'Tu marca como único patrocinador de los 22 episodios mensuales en Spotify. Mención al inicio de cada episodio. 62.300 oyentes en 2026 y 315 mil horas escuchadas: el podcast está en el Top 1 % de Spotify.',
            'Your brand as the sole sponsor of all 22 monthly episodes on Spotify. A mention at the top of every episode. 62,300 listeners in 2026 and 315K hours played: the podcast is in Spotify’s top 1%.'
          ) }}
        </p>
        <ul class="p5__list">
          <li>{{ t('Mención exclusiva al inicio de cada episodio', 'Exclusive mention at the top of every episode') }}</li>
          <li>{{ t('Sin competencia — eres el único auspiciante del mes', 'No competition — you’re the only sponsor that month') }}</li>
          <li>{{ t('60 mil reproducciones al mes y 58,5 % de oyentes que vuelven cada semana', '60K plays a month and 58.5% of listeners back every week') }}</li>
        </ul>
        <button class="p5__cta-btn p5__cta-btn--gold" @click="openModal">
          <i class="fa-solid fa-arrow-right"></i> {{ t('Solicitar propuesta', 'Request a proposal') }}
        </button>
        <div class="p5__spotify-foot">{{ t('Spotify Wrapped 2026: 729 mil reproducciones · 315 mil horas · oyentes en 77 países', 'Spotify Wrapped 2026: 729K plays · 315K hours · listeners in 77 countries') }}</div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLeadModal } from '@/composables/useLeadModal'
import { t } from '@/composables/useIdioma'

gsap.registerPlugin(ScrollTrigger)

const { openModal } = useLeadModal()

const sectionEl   = ref<HTMLElement | null>(null)
const bgEl        = ref<HTMLElement | null>(null)
const iaColEl     = ref<HTMLElement | null>(null)
const separatorEl = ref<HTMLElement | null>(null)
const spotifyColEl = ref<HTMLElement | null>(null)

onMounted(() => {
  // Parallax
  ScrollTrigger.create({
    trigger: sectionEl.value,
    start: 'top bottom',
    end: 'bottom top',
    scrub: true,
    onUpdate: (self) => {
      if (bgEl.value) gsap.set(bgEl.value, { yPercent: self.progress * 25 })
    },
  })

  const tl = gsap.timeline({
    scrollTrigger: { trigger: sectionEl.value, start: 'top 70%', once: true },
    defaults: { ease: 'power3.out' },
  })

  tl.from(iaColEl.value, { x: -50, opacity: 0, duration: 1 })
    .from(separatorEl.value, { scaleY: 0, transformOrigin: 'top', duration: 0.8 }, '-=0.5')
    .from(spotifyColEl.value, { x: 50, opacity: 0, duration: 1 }, '-=0.7')
    .from('.p5__cta-btn', { y: 20, opacity: 0, stagger: 0.15, duration: 0.6 }, '-=0.5')
    .from('.p5__badge', { y: -10, opacity: 0, stagger: 0.1, duration: 0.5 }, 0.2)
})
</script>

<style lang="scss" scoped>
.p5 {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  overflow: hidden;

  &__bg {
    position: absolute;
    inset: -10%;
    background: url('/images/p5-photo.jpg') center / cover no-repeat;
    will-change: transform;
  }

  &__overlay {
    position: absolute;
    inset: 0;
    background: rgba(8,8,8,0.88);
  }

  &__inner {
    position: relative;
    z-index: 2;
    display: flex;
    gap: 0;
    width: 100%;
    padding: clamp(40px, 8vh, 80px) clamp(20px, 5vw, 60px);
    min-height: 100vh;
    align-items: center;

    @media (max-width: 768px) {
      flex-direction: column;
      align-items: stretch;
      padding: 48px 24px;
    }
  }

  &__col {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  &__separator {
    width: 1px;
    background: rgba(245,242,237,0.12);
    align-self: stretch;
    margin: 0 48px;
    flex-shrink: 0;

    @media (max-width: 768px) {
      width: 100%;
      height: 1px;
      margin: 8px 0 24px;
      align-self: auto;
    }
  }

  &__badge {
    display: inline-flex;
    align-self: flex-start;
    background: rgba(200,57,43,0.15);
    border: 1px solid rgba(200,57,43,0.4);
    color: var(--mk-cream);
    font-family: 'DM Sans', sans-serif;
    font-size: 1.14rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    padding: 6px 14px;
    border-radius: 2px;

    &--gold {
      background: rgba(201,168,76,0.12);
      border-color: rgba(201,168,76,0.4);
    }
  }

  &__title,
  &__spotify-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2.31rem, 4.5vw, 3.75rem);
    line-height: 0.95;
    color: var(--mk-cream);
  }

  &__body {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.38rem;
    color: var(--mk-dim);
    line-height: 1.7;
  }

  &__list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;

    li {
      font-family: 'DM Sans', sans-serif;
      font-size: 1.33rem;
      color: var(--mk-dim);
      padding-left: 18px;
      position: relative;
      line-height: 1.5;

      &::before {
        content: '—';
        position: absolute;
        left: 0;
        color: var(--mk-red);
        font-weight: 700;
      }
    }
  }

  &__price-box {
    display: flex;
    align-items: baseline;
    gap: 12px;
    border-top: 2px solid var(--mk-red);
    padding-top: 20px;
    margin-top: 8px;

    &--gold { border-color: var(--mk-gold); }
  }

  &__price {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2.75rem, 5vw, 4rem);
    color: var(--mk-cream);
    line-height: 1;

    &--gold { color: var(--mk-gold); }
  }

  &__price-unit {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.23rem;
    color: var(--mk-dimmer);
    line-height: 1.4;
  }

  &__cta-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 13px 28px;
    background: var(--mk-red);
    border: 2px solid var(--mk-red);
    border-radius: 4px;
    color: var(--mk-cream);
    font-family: 'DM Sans', sans-serif;
    font-size: 1.23rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.25s;
    margin-top: 16px;

    &:hover {
      background: transparent;
      color: var(--mk-red);
      transform: translateY(-2px);
    }

    &--gold {
      background: transparent;
      border-color: var(--mk-gold);
      color: var(--mk-gold);

      &:hover {
        background: rgba(201,168,76,0.1);
        transform: translateY(-2px);
      }
    }
  }

  &__reach,
  &__cupos,
  &__spotify-foot {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.19rem;
    letter-spacing: 0.05em;
    color: var(--mk-dimmer);
  }

  &__cupos {
    color: rgba(200,57,43,0.8);
    font-weight: 700;
  }
}
</style>
