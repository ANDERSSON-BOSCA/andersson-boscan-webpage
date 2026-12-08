<template>
  <section class="mk-section p6" ref="sectionEl">
    <div class="p6__photo-col">
      <div class="p6__photo"></div>
      <div class="p6__photo-overlay"></div>
    </div>

    <div class="p6__content" ref="contentEl">
      <div class="p6__eyebrow">{{ t('Contenido periodístico', 'Journalistic content') }}</div>
      <h2 class="p6__title" ref="titleEl">{{ t('FORMATOS', 'EDITORIAL') }}<br>{{ t('EDITORIALES', 'FORMATS') }}</h2>

      <div class="p6__formats" ref="formatsEl">
        <!-- Star format -->
        <div class="p6__format p6__format--star">
          <div class="p6__format-head">
            <div class="p6__format-tag">{{ t('Formato más solicitado · ~500K reproducciones', 'Most requested format · ~500K views') }}</div>
          </div>
          <div class="p6__format-title">{{ t('Diario de Boscán para la Marca', 'Diario de Boscán for Your Brand') }}</div>
          <div class="p6__format-desc">
            {{ t('El viral diario intro de Andersson relata una historia donde tu marca aparece integrada con naturalidad, siempre rotulada como contenido pagado.', 'Andersson’s viral daily intro tells a story where your brand fits in naturally, always labeled as paid content.') }}
          </div>
        </div>

        <div class="p6__format" v-for="fmt in formats" :key="fmt.tag">
          <div class="p6__format-head">
            <div class="p6__format-tag">{{ t(fmt.tag, fmt.tagEn) }}</div>
          </div>
          <div class="p6__format-title">{{ t(fmt.title, fmt.titleEn) }}</div>
          <div class="p6__format-desc">{{ t(fmt.desc, fmt.descEn) }}</div>
        </div>
      </div>

      <button class="p6__cta-btn" @click="openModal">
        <i class="fa-solid fa-arrow-right"></i> {{ t('Solicitar propuesta editorial', 'Request an editorial proposal') }}
      </button>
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
const sectionEl = ref<HTMLElement | null>(null)
const titleEl   = ref<HTMLElement | null>(null)

const formats = [
  {
    tag: 'TikTok patrocinado · 926K seguidores',
    tagEn: 'Sponsored TikTok · 926K followers',
    title: 'TikTok Patrocinado',
    titleEn: 'Sponsored TikTok',
    desc: 'Video 30–90 seg. Audiencia 18–35 años. Mayor viralidad de todo el portafolio. Guion desarrollado por nuestro equipo y aprobado por el tuyo.',
    descEn: '30–90 sec video. Audience aged 18–35. The most viral format in our portfolio. Script written by our team and approved by yours.',
  },
  {
    tag: 'YouTube · Video Dedicado',
    tagEn: 'YouTube · Dedicated Video',
    title: 'Video Dedicado YouTube',
    titleEn: 'Dedicated YouTube Video',
    desc: 'Video completo en el que explicamos algo a la audiencia, alineado a los valores de la marca.',
    descEn: 'A full video where we explain something to our audience, aligned with your brand’s values.',
  },
  {
    tag: 'Instagram · Facebook · X',
    tagEn: 'Instagram · Facebook · X',
    title: 'Mención Stories',
    titleEn: 'Stories Mention',
    desc: 'Recomendamos tu producto o servicio si se ajusta a nuestra audiencia. Orgánico, creíble y directo.',
    descEn: 'We recommend your product or service if it’s a fit for our audience. Organic, credible and direct.',
  },
]

onMounted(() => {
  const tl = gsap.timeline({
    scrollTrigger: { trigger: sectionEl.value, start: 'top 70%', once: true },
    defaults: { ease: 'power3.out' },
  })

  tl.from('.p6__photo', { scale: 1.1, duration: 1.4 })
    .from(titleEl.value, { y: 40, opacity: 0, duration: 0.9 }, '-=1')
    .from('.p6__format', { y: 40, opacity: 0, stagger: 0.15, duration: 0.7 }, '-=0.5')
    .from('.p6__cta-btn', { y: 20, opacity: 0, duration: 0.6 }, '-=0.2')
})
</script>

<style lang="scss" scoped>
.p6 {
  min-height: 100vh;
  display: flex;
  background: #080808;
  overflow: hidden;

  @media (max-width: 768px) {
    flex-direction: column;
  }

  &__photo-col {
    position: relative;
    width: 38%;
    flex-shrink: 0;

    @media (max-width: 768px) {
      width: 100%;
      height: 35vh;
      flex-shrink: 0;
    }
  }

  &__photo {
    position: absolute;
    inset: 0;
    background: url('/images/p6-photo.png') center / cover no-repeat;
    will-change: transform;
  }

  &__photo-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(to right, transparent 50%, #080808 100%);

    @media (max-width: 768px) {
      background: linear-gradient(to bottom, transparent 40%, #080808 100%);
    }
  }

  &__content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 80px 60px 80px 40px;
    position: relative;
    z-index: 2;

    @media (max-width: 768px) {
      padding: 32px 24px 48px;
    }
  }

  &__eyebrow {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.14rem;
    letter-spacing: 0.35em;
    text-transform: uppercase;
    color: var(--mk-gold);
    font-weight: 700;
    margin-bottom: 16px;
  }

  &__title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2.5rem, 5vw, 4.5rem);
    line-height: 0.95;
    color: var(--mk-cream);
    margin-bottom: 40px;
  }

  &__formats {
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  &__format {
    padding: 24px 0;
    border-bottom: 1px solid rgba(245,242,237,0.08);

    &:last-child { border-bottom: none; }

    &--star {
      border-left: 3px solid var(--mk-red);
      padding-left: 20px;
      margin-left: -20px;
      background: rgba(200,57,43,0.04);
      padding-top: 20px;
      padding-bottom: 20px;
      margin-bottom: 8px;
    }
  }

  &__format-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    margin-bottom: 8px;
  }

  &__format-tag {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.09rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--mk-gold);
    font-weight: 700;
  }

  &__format-title {
    font-family: 'DM Sans', sans-serif;
    font-weight: 700;
    font-size: 1.42rem;
    color: var(--mk-cream);
    margin-bottom: 6px;
  }

  &__format-desc {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.33rem;
    color: var(--mk-dim);
    line-height: 1.6;
  }

  &__cta-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin-top: 32px;
    padding: 14px 32px;
    background: var(--mk-red);
    border: 2px solid var(--mk-red);
    border-radius: 4px;
    color: var(--mk-cream);
    font-family: 'DM Sans', sans-serif;
    font-size: 1.28rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.25s;

    &:hover {
      background: transparent;
      color: var(--mk-red);
      transform: translateY(-2px);
    }
  }
}
</style>
