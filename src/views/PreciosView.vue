<template>
  <div class="pv">

    <!-- ── HEADER ───────────────────────────────────────────────── -->
    <div class="pv__topbar">
      <router-link to="/" class="pv__back">
        <i class="fa-solid fa-arrow-left"></i> {{ t('Volver al Media Kit', 'Back to Media Kit') }}
      </router-link>
      <div class="pv__brand">BOSCÁN &amp; LA MONI · 2026</div>
    </div>

    <!-- ── GATE: contact form ────────────────────────────────────── -->
    <Transition name="pv-fade" mode="out-in">
      <div v-if="!unlocked" key="gate" class="pv__gate">
        <div class="pv__gate-card">
          <div class="pv__gate-eyebrow">{{ t('Tarifas 2026', '2026 Rates') }}</div>
          <h1 v-if="enIngles" class="pv__gate-title">RATES &amp;<br>FORMATS</h1>
          <h1 v-else class="pv__gate-title">TARIFAS &amp;<br>FORMATOS</h1>
          <p class="pv__gate-sub">
            {{ t('Para acceder a nuestra tabla de tarifas, déjanos tus datos. Te responderemos en menos de 24 horas con una propuesta personalizada.', 'Leave your details to see our rate card. We\'ll get back to you within 24 hours with a tailored proposal.') }}
          </p>

          <div class="pv__gate-form">
            <div class="pv__gate-row">
              <div class="pv__field">
                <label class="pv__label">{{ t('Nombre', 'First name') }}</label>
                <input v-model="gform.nombre" class="pv__input" type="text" :placeholder="t('Tu nombre', 'Your first name')" />
              </div>
              <div class="pv__field">
                <label class="pv__label">{{ t('Apellido', 'Last name') }}</label>
                <input v-model="gform.apellido" class="pv__input" type="text" :placeholder="t('Tu apellido', 'Your last name')" />
              </div>
            </div>
            <div class="pv__field">
              <label class="pv__label">{{ t('Correo electrónico', 'Email') }}</label>
              <input v-model="gform.correo" class="pv__input" type="email" :placeholder="t('tu@empresa.com', 'you@company.com')" />
            </div>
            <div class="pv__field">
              <label class="pv__label">{{ t('Teléfono', 'Phone') }}</label>
              <div class="pv__phone-wrap">
                <div class="pv__phone-flag">{{ selectedCountry?.flag }}</div>
                <select v-model="countryDial" class="pv__phone-select" :aria-label="t('Código de país', 'Country code')">
                  <option v-for="c in countryCodes" :key="c.country + c.dial" :value="c.dial">
                    {{ c.flag }} {{ enIngles ? c.nameEn : c.name }} ({{ c.dial }})
                  </option>
                </select>
                <span class="pv__phone-dial">{{ countryDial }}</span>
                <input
                  v-model="phoneNumber"
                  type="tel"
                  class="pv__phone-input"
                  :placeholder="t('Número celular', 'Mobile number')"
                />
              </div>
            </div>
            <div class="pv__field pv__field--confirm">
              <label class="pv__label pv__label--confirm">
                <i class="fa-solid fa-building"></i>
                {{ t('Para continuar, escribe el nombre de tu marca o empresa:', 'To continue, enter your brand or company name:') }}
              </label>
              <div class="pv__input-wrap">
                <input
                  v-model="gform.empresa"
                  class="pv__input"
                  :class="{ 'pv__input--ok': empresaOk }"
                  type="text"
                  :placeholder="t('Ej: Coca-Cola Ecuador, Clínica San Francisco…', 'e.g. Coca-Cola, Toronto Dental Clinic…')"
                />
                <i v-if="empresaOk" class="fa-solid fa-circle-check pv__input-ok-icon"></i>
              </div>
            </div>

            <div v-if="gateError" class="pv__error">
              <i class="fa-solid fa-triangle-exclamation"></i> {{ gateError }}
            </div>

            <button class="pv__btn" :disabled="!canSubmit || sending" @click="submitGate">
              <span v-if="!sending">
                {{ t('Ver tarifas', 'See rates') }} <i class="fa-solid fa-arrow-right"></i>
              </span>
              <span v-else>
                <i class="fa-solid fa-circle-notch fa-spin"></i> {{ t('Un momento…', 'One moment…') }}
              </span>
            </button>
          </div>

          <p class="pv__gate-note">
            <i class="fa-solid fa-lock"></i>
            {{ t('Tus datos son confidenciales y nunca se comparten con terceros.', 'Your details stay private and are never shared with third parties.') }}
          </p>
        </div>
      </div>
    </Transition>

    <!-- ── PRICES: full table ────────────────────────────────────── -->
    <Transition name="pv-fade" mode="out-in">
      <div v-if="unlocked" key="prices" class="pv__prices">
        <div class="pv__prices-hero">
          <div class="pv__prices-eyebrow">{{ t('Tarifas 2026', '2026 Rates') }} · Eurekaproductions</div>
          <h1 v-if="enIngles" class="pv__prices-title">FORMATS &amp;<br>RATES</h1>
          <h1 v-else class="pv__prices-title">FORMATOS &amp;<br>TARIFAS</h1>
          <p class="pv__prices-sub">
            {{ t('Todas las tarifas son en USD. Los paquetes de larga duración tienen condiciones especiales. Escríbenos para una propuesta personalizada.', 'All rates are in USD. Long-term packages come with special terms. Write to us for a tailored proposal.') }}
          </p>
        </div>

        <div class="pv__table-wrap">
          <table class="pv__table">
            <thead>
              <tr>
                <th>{{ t('Formato', 'Format') }}</th>
                <th>{{ t('Descripción', 'Description') }}</th>
                <th>{{ t('Alcance', 'Reach') }}</th>
                <th class="pv__th-price">{{ t('Tarifa (USD)', 'Rate (USD)') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in pricingRows" :key="row.name" :class="{ 'pv__tr-star': row.star }">
                <td>
                  <div class="pv__tf-name">
                    <span v-if="row.star" class="pv__star-badge">⭐ {{ t('Destacado', 'Featured') }}</span>
                    {{ row.name }}
                  </div>
                </td>
                <td class="pv__tf-desc">{{ row.desc }}</td>
                <td class="pv__tf-reach">{{ row.reach }}</td>
                <td class="pv__tf-price-cell">
                  <div class="pv__price">{{ row.price }}</div>
                  <div class="pv__price-unit">{{ row.unit }}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pv__footnotes">
          <div class="pv__fn">
            <i class="fa-solid fa-circle-info"></i>
            {{ t('Los paquetes multicanal y contratos ≥ 3 meses tienen hasta 20% de descuento.', 'Multichannel packages and contracts of 3+ months get up to 20% off.') }}
          </div>
          <div class="pv__fn">
            <i class="fa-solid fa-circle-info"></i>
            {{ t('Contrato mínimo de 6 meses para el Comercial IA y el paquete de video culinario.', '6-month minimum contract for the AI Commercial and the cooking video package.') }}
          </div>
        </div>

        <div class="pv__cta-section">
          <p class="pv__cta-text">{{ t('¿Lista para dar el siguiente paso?', 'Ready for the next step?') }}</p>
          <p class="pv__cta-sub">
            {{ storedContact
              ? t(`Hola de nuevo, ${storedContact.nombre}. Agenda tu llamada directamente.`, `Welcome back, ${storedContact.nombre}. Book your call right here.`)
              : t('Agenda una llamada estratégica con el equipo.', 'Book a strategy call with the team.') }}
          </p>
          <button class="pv__btn pv__btn--cta" @click="goToMeeting">
            <i class="fa-solid fa-calendar-check"></i>
            {{ storedContact ? t('Agendar mi llamada →', 'Book my call →') : t('Agendar una llamada →', 'Book a call →') }}
          </button>
          <div class="pv__emails">
            <a href="mailto:andersson@otr.com.ec" class="pv__email">
              <i class="fa-solid fa-envelope"></i> andersson@otr.com.ec
            </a>
            <a href="mailto:monica@otr.com.ec" class="pv__email">
              <i class="fa-solid fa-envelope"></i> monica@otr.com.ec
            </a>
          </div>
        </div>
      </div>
    </Transition>

  </div>

  <MKLeadModal />
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import axios from 'axios'
import { useLeadModal } from '@/composables/useLeadModal'
import MKLeadModal from '@/components/mediakit/MKLeadModal.vue'
import { t, enIngles } from '@/composables/useIdioma'

const { openModalStep2 } = useLeadModal()
const STORAGE_KEY = 'mk_contact_given'

const unlocked       = ref(false)
const sending        = ref(false)
const gateError      = ref('')
const storedContact  = ref<{ nombre: string; apellido: string; correo: string; telefono: string } | null>(null)

const gform = ref({
  nombre:   '',
  apellido: '',
  correo:   '',
  empresa:  '',
})

// ── PHONE ────────────────────────────────────────────────────────
const countryDial = ref('+593')
const phoneNumber = ref('')

interface Country { country: string; dial: string; flag: string; name: string; nameEn: string }
const countryCodes: Country[] = [
  { country: 'EC', dial: '+593', flag: '🇪🇨', name: 'Ecuador', nameEn: 'Ecuador' },
  { country: 'CO', dial: '+57',  flag: '🇨🇴', name: 'Colombia', nameEn: 'Colombia' },
  { country: 'VE', dial: '+58',  flag: '🇻🇪', name: 'Venezuela', nameEn: 'Venezuela' },
  { country: 'MX', dial: '+52',  flag: '🇲🇽', name: 'México', nameEn: 'Mexico' },
  { country: 'US', dial: '+1',   flag: '🇺🇸', name: 'EE.UU.', nameEn: 'United States' },
  { country: 'CA', dial: '+1',   flag: '🇨🇦', name: 'Canadá', nameEn: 'Canada' },
  { country: 'ES', dial: '+34',  flag: '🇪🇸', name: 'España', nameEn: 'Spain' },
  { country: 'AR', dial: '+54',  flag: '🇦🇷', name: 'Argentina', nameEn: 'Argentina' },
  { country: 'CL', dial: '+56',  flag: '🇨🇱', name: 'Chile', nameEn: 'Chile' },
  { country: 'PE', dial: '+51',  flag: '🇵🇪', name: 'Perú', nameEn: 'Peru' },
  { country: 'PA', dial: '+507', flag: '🇵🇦', name: 'Panamá', nameEn: 'Panama' },
  { country: 'CR', dial: '+506', flag: '🇨🇷', name: 'Costa Rica', nameEn: 'Costa Rica' },
  { country: 'GT', dial: '+502', flag: '🇬🇹', name: 'Guatemala', nameEn: 'Guatemala' },
  { country: 'DO', dial: '+1',   flag: '🇩🇴', name: 'R. Dominicana', nameEn: 'Dominican Rep.' },
  { country: 'BO', dial: '+591', flag: '🇧🇴', name: 'Bolivia', nameEn: 'Bolivia' },
  { country: 'PY', dial: '+595', flag: '🇵🇾', name: 'Paraguay', nameEn: 'Paraguay' },
  { country: 'UY', dial: '+598', flag: '🇺🇾', name: 'Uruguay', nameEn: 'Uruguay' },
  { country: 'PR', dial: '+1',   flag: '🇵🇷', name: 'Puerto Rico', nameEn: 'Puerto Rico' },
]

const selectedCountry = computed(() =>
  countryCodes.find(c => c.dial === countryDial.value) ?? countryCodes[0]
)

const fullPhone = computed(() => {
  const local = phoneNumber.value.replace(/^0+/, '')
  return `${countryDial.value}${local}`
})

function parseFullPhone(raw: string) {
  let normalized = raw.replace(/[\s\-().]/g, '')
  if (normalized.startsWith('00')) normalized = '+' + normalized.slice(2)
  if (!normalized.startsWith('+')) return
  const sorted = [...countryCodes].sort((a, b) => b.dial.length - a.dial.length)
  const match = sorted.find(c => normalized.startsWith(c.dial))
  if (!match) return
  countryDial.value = match.dial
  phoneNumber.value = normalized.slice(match.dial.length).replace(/^0+/, '')
}

watch(phoneNumber, (val) => {
  const clean = val.replace(/[\s\-().]/g, '')
  if (clean.startsWith('+') || clean.startsWith('00')) parseFullPhone(val)
})

async function detectCountry() {
  try {
    const res = await fetch('https://ipapi.co/json/')
    const data = await res.json()
    const match = countryCodes.find(c => c.country === data.country_code)
    if (match) countryDial.value = match.dial
  } catch { /* keep Ecuador */ }
}

// ─────────────────────────────────────────────────────────────────
const empresaOk = computed(() => gform.value.empresa.trim().length >= 3)

const canSubmit = computed(() =>
  gform.value.nombre.trim() &&
  gform.value.apellido.trim() &&
  gform.value.correo.trim() &&
  phoneNumber.value.trim() &&
  empresaOk.value
)

onMounted(() => {
  detectCountry()
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) {
    try {
      const data = JSON.parse(stored)
      storedContact.value = data
      if (data.nombre)   gform.value.nombre   = data.nombre
      if (data.apellido) gform.value.apellido = data.apellido
      if (data.correo)   gform.value.correo   = data.correo
      if (data.telefono) parseFullPhone(data.telefono)
      unlocked.value = true
    } catch {
      unlocked.value = true
    }
  }
})

function goToMeeting() {
  // Open lead modal at Step 2 — contact already captured, skip Step 1
  openModalStep2()
}

async function submitGate() {
  gateError.value = ''
  sending.value = true
  try {
    await axios.post(
      import.meta.env.VITE_GHL_WEBHOOK_CONTACT as string,
      {
        firstName:  gform.value.nombre,
        lastName:   gform.value.apellido,
        email:      gform.value.correo,
        phone:      fullPhone.value,
        empresa:    gform.value.empresa,
        source:     'Página de Tarifas 2026',
        page_url:   window.location.href,
        timestamp:  new Date().toISOString(),
      }
    )
  } catch {
    // Non-blocking: unlock anyway
  } finally {
    sending.value = false
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    nombre:   gform.value.nombre,
    apellido: gform.value.apellido,
    correo:   gform.value.correo,
    telefono: fullPhone.value,
  }))

  unlocked.value = true
}

// Textos en español idénticos a los de siempre; t() da la versión en inglés.
// computed para que cambie al elegir idioma.
const pricingRows = computed(() => [
  {
    name:  t('Comercial IA Ultrarealista en el Programa', 'Ultra-Realistic AI Commercial on the Show'),
    desc:  t('Producción completa con IA. Distribución en YT · FB · IG · TikTok · Spotify. 22 ep/mes. Mínimo 6 meses. Solo 5 marcas simultáneas.', 'Full AI production. Runs on YT · FB · IG · TikTok · Spotify. 22 episodes/month. 6-month minimum. Only 5 brands at a time.'),
    reach: t('~10M impresiones/mes', '~10M impressions/month'),
    price: '$3,000',
    unit:  t('/mes', '/month'),
    star:  true,
  },
  {
    name:  t('Diario de Boscán para la Marca', 'Boscán\'s Diary for Your Brand'),
    desc:  t('El intro viral diario de Andersson relata una historia donde tu marca aparece integrada con naturalidad, siempre rotulada como contenido pagado.', 'Andersson\'s viral daily intro tells a story with your brand woven in naturally, always labeled as paid content.'),
    reach: t('~500K reprod.', '~500K views'),
    price: '$3,000',
    unit:  t('única vez', 'one-time'),
    star:  false,
  },
  {
    name:  t('TikTok Patrocinado', 'Sponsored TikTok'),
    desc:  t('Video 30–90 seg. Audiencia 18–35 años. Mayor viralidad del portafolio. Guion por nuestro equipo, aprobado por el tuyo.', '30–90 sec video. Audience aged 18–35. Our most viral format. Scripted by our team, approved by yours.'),
    reach: t('~200K reprod.', '~200K views'),
    price: '$2,500',
    unit:  t('por video', 'per video'),
    star:  false,
  },
  {
    name:  t('Video Culinario · 1 video/mes', 'Cooking Video · 1 video/month'),
    desc:  t('Andersson + Mónica. Publicado simultáneamente en ambos canales YT + TikTok.', 'Andersson + Mónica. Published at the same time on both YT + TikTok channels.'),
    reach: t('+1M reprod.', '1M+ views'),
    price: '$2,000',
    unit:  t('/mes', '/month'),
    star:  false,
  },
  {
    name:  t('Video Culinario · Paquete mensual', 'Cooking Video · Monthly package'),
    desc:  t('2 videos al mes en ambos canales. Mayor exposición y presencia continua. Mínimo 6 meses.', '2 videos a month on both channels. More exposure and an ongoing presence. 6-month minimum.'),
    reach: t('+2M reprod./mes', '2M+ views/month'),
    price: '$2,000',
    unit:  t('/mes · 2 videos', '/month · 2 videos'),
    star:  false,
  },
  {
    name:  t('Video Dedicado YouTube', 'Dedicated YouTube Video'),
    desc:  t('Video completo en el que explicamos algo a la audiencia, alineado a los valores de tu marca.', 'A full video where we explain something to our audience, aligned with your brand\'s values.'),
    reach: t('100K vistas/día canal', '100K channel views/day'),
    price: '$1,200',
    unit:  t('única vez', 'one-time'),
    star:  false,
  },
  {
    name:  t('Auspiciante Exclusivo Podcast Boscán · Spotify', 'Exclusive Boscán Podcast Partner · Spotify'),
    desc:  t('Mención exclusiva al inicio de los 22 episodios del mes. Sin competencia — único auspiciante.', 'Exclusive mention at the top of all 22 episodes that month. No competitors — you\'re the only partner.'),
    reach: t('+150K reprod./mes', '150K+ plays/month'),
    price: '$1,200',
    unit:  t('/mes', '/month'),
    star:  false,
  },
  {
    name:  t('Plan PYMEs · Leads Automatizados', 'Small Business Plan · Automated Leads'),
    desc:  t('Mención en Reel + automatización de DM. Cada comentario genera un lead directo a tu WhatsApp o sitio web.', 'Reel mention + DM automation. Every comment becomes a lead sent straight to your WhatsApp or website.'),
    reach: t('200–500 leads directos', '200–500 direct leads'),
    price: '$1,500',
    unit:  t('campaña única', 'single campaign'),
    star:  false,
  },
  {
    name:  t('Mención Stories', 'Stories Mention'),
    desc:  t('Recomendamos tu producto o servicio en stories si se ajusta a nuestra audiencia.', 'We recommend your product or service in our stories if it fits our audience.'),
    reach: t('Orgánico', 'Organic'),
    price: t('Consultar', 'Ask us'),
    unit:  '',
    star:  false,
  },
])
</script>

<style lang="scss" scoped>
.pv {
  min-height: 100vh;
  background: #080808;
  color: #f5f2ed;
  font-family: 'DM Sans', sans-serif;

  // ── TOPBAR ────────────────────────────────────────────────────
  &__topbar {
    position: sticky;
    top: 0;
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px clamp(20px, 5vw, 60px);
    background: rgba(8,8,8,0.92);
    backdrop-filter: blur(16px);
    border-bottom: 1px solid rgba(245,242,237,0.07);
  }

  &__back {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
    font-size: 1.23rem;
    color: rgba(245,242,237,0.5);
    text-decoration: none;
    transition: color 0.2s;
    &:hover { color: #f5f2ed; }
    i { font-size: 1.19rem; }
  }

  &__brand {
    font-family: 'Bebas Neue', sans-serif;
    font-size: 1.38rem;
    letter-spacing: 0.08em;
    color: rgba(245,242,237,0.3);
    white-space: nowrap;

    // en un teléfono, con la letra grande, la marca y el "volver" se pisaban
    @media (max-width: 560px) {
      display: none;
    }
  }

  // ── GATE ──────────────────────────────────────────────────────
  &__gate {
    min-height: calc(100vh - 57px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: clamp(32px, 6vh, 64px) 20px;
  }

  &__gate-card {
    background: #111;
    border: 1px solid rgba(245,242,237,0.08);
    border-radius: 16px;
    padding: clamp(36px, 5vw, 56px);
    max-width: 560px;
    width: 100%;
    box-shadow: 0 32px 80px rgba(0,0,0,0.5);
  }

  &__gate-eyebrow {
    font-size: 1.14rem;
    letter-spacing: 0.35em;
    text-transform: uppercase;
    color: #c9a84c;
    font-weight: 700;
    margin-bottom: 14px;
  }

  &__gate-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2.42rem, 6vw, 3.6rem);
    line-height: 0.95;
    color: #f5f2ed;
    margin: 0 0 16px;
  }

  &__gate-sub {
    font-size: 1.33rem;
    color: rgba(245,242,237,0.5);
    line-height: 1.65;
    margin: 0 0 32px;
  }

  &__gate-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &__gate-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    @media (max-width: 480px) { grid-template-columns: 1fr; }
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: 6px;

    &--confirm {
      margin-top: 4px;
      padding-top: 20px;
      border-top: 1px solid rgba(245,242,237,0.07);
    }
  }

  &__label {
    font-size: 1.14rem;
    font-weight: 700;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(245,242,237,0.4);

    &--confirm {
      color: rgba(245,242,237,0.55);
      display: flex;
      align-items: center;
      gap: 6px;
      i { color: #c9a84c; }
    }
  }

  &__input-wrap {
    position: relative;
  }

  &__input {
    width: 100%;
    background: #0d0d0d;
    border: 1px solid rgba(245,242,237,0.1);
    border-radius: 8px;
    padding: 14px 16px;
    color: #f5f2ed;
    font-family: 'DM Sans', sans-serif;
    font-size: 1.33rem;
    outline: none;
    box-sizing: border-box;
    transition: border-color 0.2s, box-shadow 0.2s;

    &:focus { border-color: #c9a84c; }
    &::placeholder { color: rgba(245,242,237,0.22); }

    &--ok {
      border-color: #2ecc71;
      padding-right: 44px;
    }
  }

  &__input-ok-icon {
    position: absolute;
    right: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: #2ecc71;
    font-size: 1.38rem;
    pointer-events: none;
  }

  // ── Phone widget ──────────────────────────────────────────────
  &__phone-wrap {
    display: flex;
    align-items: center;
    background: #0d0d0d;
    border: 1px solid rgba(245,242,237,0.1);
    border-radius: 8px;
    overflow: hidden;
    position: relative;
    transition: border-color 0.2s;
    &:focus-within { border-color: #c9a84c; }
  }

  &__phone-flag {
    font-size: 1.47rem;
    padding: 0 0 0 14px;
    flex-shrink: 0;
    pointer-events: none;
    line-height: 1;
  }

  &__phone-select {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 100px;
    opacity: 0;
    cursor: pointer;
    z-index: 2;
  }

  &__phone-dial {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.28rem;
    font-weight: 600;
    color: rgba(245,242,237,0.55);
    padding: 0 4px 0 6px;
    flex-shrink: 0;
    pointer-events: none;
    user-select: none;
  }

  &__phone-input {
    flex: 1;
    background: transparent;
    border: none;
    border-left: 1px solid rgba(245,242,237,0.08);
    color: #f5f2ed;
    font-family: 'DM Sans', sans-serif;
    font-size: 1.33rem;
    padding: 14px 16px;
    outline: none;
    margin-left: 4px;
    &::placeholder { color: rgba(245,242,237,0.22); }
  }

  &__error {
    background: rgba(200,57,43,0.1);
    border: 1px solid rgba(200,57,43,0.3);
    border-radius: 8px;
    padding: 12px 16px;
    color: #e87a6e;
    font-size: 1.28rem;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__btn {
    width: 100%;
    background: #c8392b;
    border: 2px solid #c8392b;
    border-radius: 8px;
    color: #f5f2ed;
    font-family: 'Bebas Neue', sans-serif;
    font-size: 1.67rem;
    letter-spacing: 0.06em;
    padding: 18px;
    cursor: pointer;
    transition: all 0.25s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-top: 4px;

    &:hover:not(:disabled) {
      background: transparent;
      color: #c8392b;
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    &--cta {
      max-width: 420px;
      font-size: 1.53rem;
    }
  }

  &__gate-note {
    font-size: 1.19rem;
    color: rgba(245,242,237,0.25);
    text-align: center;
    margin: 16px 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    i { font-size: 1.14rem; }
  }

  // ── PRICES ────────────────────────────────────────────────────
  &__prices {
    padding-bottom: clamp(60px, 10vh, 100px);
  }

  &__prices-hero {
    padding: clamp(48px, 8vh, 80px) clamp(20px, 6vw, 80px) clamp(32px, 5vh, 56px);
    border-bottom: 1px solid rgba(245,242,237,0.07);
  }

  &__prices-eyebrow {
    font-size: 1.14rem;
    letter-spacing: 0.35em;
    text-transform: uppercase;
    color: #c9a84c;
    font-weight: 700;
    margin-bottom: 14px;
  }

  &__prices-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(3rem, 8vw, 6rem);
    line-height: 0.92;
    color: #f5f2ed;
    margin: 0 0 20px;
  }

  &__prices-sub {
    font-size: 1.38rem;
    color: rgba(245,242,237,0.5);
    line-height: 1.65;
    max-width: 600px;
    margin: 0;
  }

  &__table-wrap {
    padding: 0 clamp(20px, 6vw, 80px);
    margin-top: 40px;
    overflow-x: auto;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;
    font-size: 1.33rem;

    th {
      font-size: 1.14rem;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: rgba(245,242,237,0.35);
      padding: 12px 16px;
      text-align: left;
      border-bottom: 2px solid rgba(245,242,237,0.08);
    }

    td {
      padding: 20px 16px;
      border-bottom: 1px solid rgba(245,242,237,0.06);
      vertical-align: top;
    }

    tbody tr {
      transition: background 0.2s;
      &:hover { background: rgba(245,242,237,0.02); }
      &:last-child td { border-bottom: none; }
    }
  }

  &__th-price {
    text-align: right !important;
    white-space: nowrap;
  }

  &__tr-star {
    background: rgba(200,57,43,0.04);
    border-left: 3px solid #c8392b;
  }

  &__star-badge {
    display: inline-block;
    background: rgba(200,57,43,0.15);
    border: 1px solid rgba(200,57,43,0.3);
    border-radius: 3px;
    font-size: 1.09rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    padding: 2px 8px;
    color: #f5f2ed;
    margin-bottom: 4px;
    margin-right: 4px;
  }

  &__tf-name {
    font-weight: 700;
    font-size: 1.33rem;
    color: #f5f2ed;
    line-height: 1.4;
  }

  &__tf-desc {
    font-size: 1.23rem;
    color: rgba(245,242,237,0.45);
    line-height: 1.6;
    max-width: 340px;
  }

  &__tf-reach {
    font-size: 1.23rem;
    color: #c9a84c;
    font-weight: 600;
    white-space: nowrap;
  }

  &__tf-price-cell {
    text-align: right;
    white-space: nowrap;
  }

  &__price {
    font-family: 'Bebas Neue', sans-serif;
    font-size: 1.9rem;
    color: #f5f2ed;
    line-height: 1;
  }

  &__price-unit {
    font-size: 1.14rem;
    color: rgba(245,242,237,0.35);
    letter-spacing: 0.05em;
    margin-top: 3px;
  }

  &__footnotes {
    padding: 28px clamp(20px, 6vw, 80px) 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__fn {
    font-size: 1.23rem;
    color: rgba(245,242,237,0.3);
    display: flex;
    align-items: flex-start;
    gap: 8px;
    i { color: #c9a84c; flex-shrink: 0; margin-top: 2px; }
  }

  &__cta-section {
    margin-top: 56px;
    padding: 56px clamp(20px, 6vw, 80px);
    border-top: 1px solid rgba(245,242,237,0.07);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
  }

  &__cta-text {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(1.98rem, 4vw, 2.8rem);
    color: #f5f2ed;
    margin: 0;
  }

  &__cta-sub {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.33rem;
    color: rgba(245,242,237,0.45);
    margin: 0;
    line-height: 1.5;
  }

  &__emails {
    display: flex;
    gap: 24px;
    flex-wrap: wrap;
  }

  &__email {
    font-size: 1.28rem;
    color: rgba(245,242,237,0.45);
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: 7px;
    transition: color 0.2s;
    &:hover { color: #f5f2ed; }
    i { font-size: 1.19rem; }
  }
}

// ── TRANSITION ────────────────────────────────────────────────
.pv-fade-enter-active,
.pv-fade-leave-active { transition: opacity 0.35s ease, transform 0.35s ease; }
.pv-fade-enter-from   { opacity: 0; transform: translateY(16px); }
.pv-fade-leave-to     { opacity: 0; transform: translateY(-8px); }
</style>
