<template>
  <section class="mk-section p2" ref="sectionEl">
    <div class="p2__photo-col" ref="photoColEl">
      <div class="p2__photo-img"></div>
      <div class="p2__photo-fade"></div>
    </div>

    <div class="p2__content" ref="contentEl">
      <div class="p2__label" ref="labelEl">{{ t('Por qué las marcas los eligen', 'Why brands choose them') }}</div>
      <h2 class="p2__title" ref="titleEl">
        {{ t('EL PROGRAMA DE NOTICIAS', 'THE MOST VIRAL') }}<br>{{ t('MÁS VIRAL', 'NEWS SHOW') }}<br>{{ t('DE ECUADOR', 'IN ECUADOR') }}
      </h2>

      <div class="p2__stats" ref="statsEl">
        <div class="p2__stat" v-for="stat in stats" :key="stat.num">
          <div class="p2__stat-n">{{ stat.num }}</div>
          <div class="p2__stat-body">
            <div class="p2__stat-title">{{ t(stat.title, stat.titleEn) }}</div>
            <div class="p2__stat-sub">{{ t(stat.sub, stat.subEn) }}</div>
          </div>
        </div>
      </div>

      <div class="p2__awards" ref="awardsEl">
        <div class="p2__awards-label">{{ t('Presencia', 'Presence') }}</div>
        <div class="p2__awards-text">
          {{ t(
            'Lunes a viernes en YouTube · Facebook · Instagram · TikTok · Spotify · 22 episodios al mes, sin interrupciones, desde Toronto, Canadá',
            'Monday to Friday on YouTube · Facebook · Instagram · TikTok · Spotify · 22 episodes a month, never missing a beat, from Toronto, Canada'
          ) }}
        </div>
      </div>

      <div class="p2__social-section" ref="socialEl">
        <div class="p2__social-intro">{{ t('Las redes hablan por ellos.', 'Their numbers speak for themselves.') }}</div>
        <div class="p2__social-cards">
          <div class="p2__social-person">
            <div class="p2__social-name">Andersson Boscán</div>
            <div class="p2__social-links">
              <a href="https://www.instagram.com/anderssonboscan/?hl=es" target="_blank" rel="noopener" class="p2__social-link p2__social-link--ig">
                <i class="fa-brands fa-instagram"></i><span>@anderssonboscan</span>
              </a>
              <a href="https://www.youtube.com/@anderssonboscan" target="_blank" rel="noopener" class="p2__social-link p2__social-link--yt">
                <i class="fa-brands fa-youtube"></i><span>@anderssonboscan</span>
              </a>
            </div>
          </div>
          <div class="p2__social-person">
            <div class="p2__social-name">Moni Velásquez</div>
            <div class="p2__social-links">
              <a href="https://www.instagram.com/monivelasquezv/" target="_blank" rel="noopener" class="p2__social-link p2__social-link--ig">
                <i class="fa-brands fa-instagram"></i><span>@monivelasquezv</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { t } from '@/composables/useIdioma'

gsap.registerPlugin(ScrollTrigger)

const sectionEl = ref<HTMLElement | null>(null)
const photoColEl = ref<HTMLElement | null>(null)
const labelEl    = ref<HTMLElement | null>(null)
const titleEl    = ref<HTMLElement | null>(null)
const awardsEl   = ref<HTMLElement | null>(null)
const socialEl   = ref<HTMLElement | null>(null)

const stats = [
  {
    num: '52M',
    title: 'Vistas en los últimos 28 días',
    titleEn: 'Views in the last 28 days',
    sub: 'Instagram 32 millones, Facebook 18,2 millones y YouTube 1,8 millones. Sin publicidad pagada.',
    subEn: 'Instagram 32M, Facebook 18.2M and YouTube 1.8M. Zero paid promotion.',
  },
  {
    num: '1.5M',
    title: 'Horas de reproducción en YouTube en 90 días',
    titleEn: 'YouTube watch hours in 90 days',
    sub: 'El programa en vivo se mira 28 minutos en promedio, cuando la industria celebra 2. Audiencia que no salta, que termina lo que empieza.',
    subEn: 'The live show is watched for 28 minutes on average, while the industry celebrates 2. An audience that doesn’t skip: they finish what they start.',
  },
  {
    num: '4M',
    title: 'Personas alcanzadas en 28 días',
    titleEn: 'People reached in 28 days',
    sub: 'Facebook 3 millones, Instagram 548 mil y YouTube 463 mil, sin contar TikTok. Sin publicidad pagada.',
    subEn: 'Facebook 3M, Instagram 548K and YouTube 463K, not counting TikTok. Zero paid promotion.',
  },
]

onMounted(() => {
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: sectionEl.value,
      start: 'top 70%',
      once: true,
    },
    defaults: { ease: 'power3.out' },
  })

  tl.from(photoColEl.value, { x: -80, opacity: 0, duration: 1.2 })
    .from(labelEl.value, { y: 20, opacity: 0, duration: 0.6 }, '-=0.8')
    .from(titleEl.value, { y: 50, opacity: 0, duration: 0.9 }, '-=0.5')
    .from('.p2__stat', { y: 30, opacity: 0, stagger: 0.15, duration: 0.7 }, '-=0.5')
    .from(awardsEl.value, { y: 20, opacity: 0, duration: 0.6 }, '-=0.3')
    .from(socialEl.value, { y: 20, opacity: 0, duration: 0.6 }, '-=0.2')
})
</script>

<style lang="scss" scoped>
.p2 {
  min-height: 100vh;
  display: flex;
  align-items: stretch;
  background: #080808;
  overflow: hidden;

  @media (max-width: 768px) {
    flex-direction: column;
  }

  &__photo-col {
    position: relative;
    width: 42%;
    flex-shrink: 0;

    @media (max-width: 768px) {
      width: 100%;
      height: 40vh;
      flex-shrink: 0;
      position: relative;
    }
  }

  &__photo-img {
    position: absolute;
    inset: 0;
    background: url('/images/p2-photo.png') center top / cover no-repeat;
  }

  &__photo-fade {
    position: absolute;
    inset: 0;
    background: linear-gradient(to right, transparent 50%, #080808 100%),
                linear-gradient(to top, #080808 0%, transparent 30%);

    @media (max-width: 768px) {
      background: linear-gradient(to bottom, transparent 40%, #080808 100%);
    }
  }

  &__content {
    position: relative;
    z-index: 2;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 80px 60px 80px 40px;

    @media (max-width: 768px) {
      padding: 32px 24px 48px;
    }
  }

  &__label {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.14rem;
    letter-spacing: 0.35em;
    text-transform: uppercase;
    color: var(--mk-gold);
    font-weight: 700;
    margin-bottom: 20px;
  }

  &__title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(3rem, 6vw, 5.5rem);
    line-height: 0.92;
    color: var(--mk-cream);
    margin-bottom: 48px;
  }

  &__stats {
    display: flex;
    flex-direction: column;
    gap: 32px;
    margin-bottom: 40px;
  }

  &__stat {
    display: flex;
    gap: 24px;
    align-items: flex-start;
    padding-bottom: 32px;
    border-bottom: 1px solid rgba(245,242,237,0.08);

    &:last-child { border-bottom: none; padding-bottom: 0; }
  }

  &__stat-n {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2.31rem, 4.5vw, 3.75rem);
    color: var(--mk-red);
    line-height: 1;
    min-width: clamp(60px, 12vw, 90px);
    flex-shrink: 0;
  }

  &__stat-title {
    font-family: 'DM Sans', sans-serif;
    font-weight: 700;
    font-size: 1.42rem;
    color: var(--mk-cream);
    margin-bottom: 6px;
  }

  &__stat-sub {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.33rem;
    color: var(--mk-dim);
    line-height: 1.6;
  }

  &__awards {
    border-top: 1px solid rgba(245,242,237,0.1);
    padding-top: 24px;
  }

  &__awards-label {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.09rem;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    color: var(--mk-gold);
    margin-bottom: 10px;
  }

  &__awards-text {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.23rem;
    color: var(--mk-dimmer);
    line-height: 1.7;
  }

  &__social-section {
    margin-top: 28px;
    padding-top: 24px;
    border-top: 1px solid rgba(245,242,237,0.08);
  }

  &__social-intro {
    font-family: 'Playfair Display', serif;
    font-style: italic;
    font-size: clamp(1.28rem, 1.6vw, 1.42rem);
    color: var(--mk-dim);
    margin-bottom: 18px;
  }

  &__social-cards {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &__social-person {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__social-name {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.14rem;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--mk-dimmer);
  }

  &__social-links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__social-link {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 14px;
    border-radius: 100px;
    font-family: 'DM Sans', sans-serif;
    font-size: 1.19rem;
    font-weight: 500;
    text-decoration: none;
    transition: all 0.25s ease;
    border: 1px solid;

    i { font-size: 1.23rem; }

    &--ig {
      color: #e1306c;
      border-color: rgba(225,48,108,0.3);
      background: rgba(225,48,108,0.05);
      &:hover { background: rgba(225,48,108,0.14); border-color: #e1306c; transform: translateY(-2px); }
    }

    &--yt {
      color: #ff4444;
      border-color: rgba(255,68,68,0.3);
      background: rgba(255,68,68,0.05);
      &:hover { background: rgba(255,68,68,0.14); border-color: #ff4444; transform: translateY(-2px); }
    }
  }
}
</style>
