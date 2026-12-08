<template>
  <div class="pub">
    <header class="pub__bar">
      <RouterLink to="/" class="pub__brand">Boscán <span>&amp;</span> La Moni</RouterLink>
      <nav class="pub__nav">
        <RouterLink to="/media-kit">Media kit</RouterLink>
        <button type="button" @click="chat.open()">{{ t('Tengo una pregunta', 'I have a question') }}</button>
      </nav>
    </header>

    <Transition :name="`stage-${dir}`" mode="out-in" @after-leave="toTop">
    <!-- ══ HERO ═══════════════════════════════════════════════ -->
    <section v-if="state.stage === 'hero'" class="pub__hero">
      <p class="pub__eyebrow">{{ t('Publicidad', 'Advertising') }}</p>
      <h1>{{ t('Publicidad con', 'Advertise with') }}<br>Boscán <span>&amp;</span> La Moni</h1>
      <p class="pub__lead">
        {{ t('No necesitas una reunión para empezar.', 'You don’t need a meeting to get started.') }}<br>
        {{ t('Dinos qué quieres conseguir y te mostraremos la campaña que mejor encaja.', 'Tell us what you want to achieve and we’ll show you the campaign that fits best.') }}
      </p>
      <div class="pub__hero-ctas">
        <button class="btn btn--dark" type="button" @click="start">{{ t('Armar mi campaña', 'Build my campaign') }} <span>→</span></button>
        <button class="pub__link" type="button" @click="chat.open()">{{ t('Tengo una pregunta', 'I have a question') }}</button>
      </div>
      <ul class="pub__proof">
        <li><strong>{{ t('88,7M', '88.7M') }}</strong> {{ t('impresiones / mes', 'impressions / month') }}</li>
        <li><strong>926K</strong> {{ t('seguidores TikTok', 'TikTok followers') }}</li>
        <li><strong>22</strong> {{ t('episodios / mes', 'episodes / month') }}</li>
        <li><strong>5</strong> {{ t('plataformas', 'platforms') }}</li>
      </ul>
      <p v-if="hasProgress" class="pub__resume">
        {{ t('Tienes una campaña a medio armar.', 'You have a campaign in progress.') }} <button type="button" @click="resume">{{ t('Continuar donde la dejé →', 'Pick up where I left off →') }}</button>
      </p>
    </section>

    <!-- ══ CONFIGURADOR ═══════════════════════════════════════ -->
    <section v-else-if="isConfig" class="pub__wrap">
      <div class="meter" aria-hidden="true"><span :style="{ transform: `scaleX(${(stepIndex + 1) / 4})` }"></span></div>
      <ol class="steps" :aria-label="t('Progreso', 'Progress')">
        <li :class="{ on: state.stage === 'goal', done: stepIndex > 0 }">{{ t('Objetivo', 'Goal') }}</li>
        <li :class="{ on: state.stage === 'duration', done: stepIndex > 1 }">{{ t('Duración', 'Duration') }}</li>
        <li :class="{ on: state.stage === 'details', done: stepIndex > 2 }">{{ t('Tu marca', 'Your brand') }}</li>
        <li :class="{ on: stepIndex >= 3 }">{{ t('Recomendación', 'Recommendation') }}</li>
      </ol>

      <Transition :name="`step-${dir}`" mode="out-in">
      <!-- Paso 1 -->
      <div v-if="state.stage === 'goal'" class="card">
        <h2>{{ t('¿Qué quieres conseguir?', 'What do you want to achieve?') }}</h2>
        <div class="opts">
          <button
            v-for="(g, i) in AD_GOALS" :key="g.value" type="button"
            class="opt" :class="{ on: state.goal === g.value }" :style="{ '--i': i }" :disabled="picking"
            @click="pickGoal(g.value)"
          >
            <span class="opt__t">{{ tx(g.label) }}</span>
            <span class="opt__h">{{ tx(g.hint) }}</span>
          </button>
        </div>
      </div>

      <!-- Paso 2 -->
      <div v-else-if="state.stage === 'duration'" class="card">
        <h2>{{ t('¿Durante cuánto tiempo?', 'For how long?') }}</h2>
        <div class="opts opts--3">
          <button
            v-for="(d, i) in AD_DURATIONS" :key="d.value" type="button"
            class="opt" :class="{ on: state.duration === d.value }" :style="{ '--i': i }" :disabled="picking"
            @click="pickDuration(d.value)"
          >
            <span class="opt__t">{{ tx(d.label) }}</span>
            <span class="opt__h">{{ tx(d.hint) }}</span>
          </button>
        </div>
        <button class="back" type="button" @click="go('goal')">{{ t('← Cambiar objetivo', '← Change goal') }}</button>
      </div>

      <!-- Paso 3 -->
      <form v-else-if="state.stage === 'details'" class="card" @submit.prevent="submitDetails">
        <h2>{{ t('Datos mínimos para recomendarte bien', 'Just enough to recommend the right fit') }}</h2>
        <Fill :done="detailsFill.done" :total="detailsFill.total" />
        <div class="grid">
          <label>{{ t('Marca / empresa', 'Brand / company') }}<input v-model.trim="state.brand" type="text" required :placeholder="t('Nombre comercial', 'Brand name')" /></label>
          <label>{{ t('Web o Instagram', 'Website or Instagram') }}<input v-model.trim="state.website" type="text" :placeholder="t('https://… o @usuario', 'https://… or @handle')" /></label>
          <label>{{ t('Categoría', 'Category') }}
            <select v-model="state.category" required>
              <option value="" disabled>{{ t('Elige una', 'Choose one') }}</option>
              <option v-for="c in AD_CATEGORIES" :key="c.value" :value="c.value">{{ tx(c.label) }}</option>
            </select>
          </label>
          <label>{{ t('País principal', 'Main country') }}
            <select v-model="state.country">
              <option v-for="c in AD_COUNTRIES" :key="c" :value="c">{{ tx(c) }}</option>
            </select>
          </label>
          <label>{{ t('Fecha tentativa de inicio', 'Tentative start date') }}<input v-model="state.start_date" type="date" :min="today" /></label>
          <label>{{ t('Presupuesto mensual estimado', 'Estimated monthly budget') }}
            <select v-model="state.budget" required>
              <option value="" disabled>{{ t('Elige un rango', 'Choose a range') }}</option>
              <option v-for="b in AD_BUDGETS" :key="b.value" :value="b.value">{{ tx(b.label) }}</option>
            </select>
          </label>
          <template v-if="state.duration >= 6">
            <label>{{ t('Tu cargo', 'Your role') }}<input v-model.trim="state.role" type="text" required :placeholder="t('Ej. Gerente de marketing', 'e.g. Marketing manager')" /></label>
            <label>{{ t('¿Eres quien decide la compra?', 'Are you the one who signs off?') }}
              <select v-model="state.decision_power" required>
                <option value="" disabled>{{ t('Elige', 'Choose') }}</option>
                <option value="decision_maker">{{ t('Sí, decido yo', 'Yes, it’s my call') }}</option>
                <option value="co_decision_maker">{{ t('Participo en la decisión', 'I’m part of the decision') }}</option>
                <option value="influencer">{{ t('No, la decide otra persona', 'No, someone else decides') }}</option>
              </select>
            </label>
            <label>{{ t('¿Compites con alguna marca que ya nos auspicia?', 'Do you compete with any brand that already sponsors us?') }}
              <select v-model="state.exclusivity_conflict" required>
                <option value="" disabled>{{ t('Elige', 'Choose') }}</option>
                <option value="none">{{ t('No, que yo sepa', 'Not that I know of') }}</option>
                <option value="possible">{{ t('Puede ser, revísenlo', 'Maybe, please check') }}</option>
                <option value="unknown">{{ t('No lo sé', 'I don’t know') }}</option>
              </select>
            </label>
          </template>
          <label v-if="state.goal === 'especial'" class="grid__full">{{ t('Cuéntanos qué tienes en mente', 'Tell us what you have in mind') }}
            <textarea v-model.trim="state.special_notes" rows="3" :placeholder="t('Formato, idea, fecha…', 'Format, idea, date…')"></textarea>
          </label>
        </div>
        <div class="row">
          <button class="back" type="button" @click="go('duration')">{{ t('← Atrás', '← Back') }}</button>
          <button class="btn btn--dark" type="submit" :disabled="thinking">
            <template v-if="thinking"><i class="spin" aria-hidden="true"></i> {{ t('Armando tu recomendación', 'Building your recommendation') }}</template>
            <template v-else>{{ t('Ver mi recomendación', 'See my recommendation') }} <span>→</span></template>
          </button>
        </div>
      </form>
      </Transition>
    </section>

    <!-- ══ RESULTADO ══════════════════════════════════════════ -->
    <section v-else-if="state.stage === 'result'" class="pub__wrap pub__wrap--wide">
      <p class="pub__eyebrow">{{ t('Recomendación para', 'Recommendation for') }} {{ state.brand }}</p>
      <h2 class="pub__h2">{{ resultTitle }}</h2>
      <p class="pub__muted">{{ laneCopy }}</p>

      <div v-if="needsManualReview" class="notice">
        {{ t('Tu campaña necesita una revisión rápida antes del pago. Ya tenemos toda tu información; no necesitas agendar una reunión.', 'Your campaign needs a quick review before payment. We already have everything we need; no meeting required.') }}
      </div>

      <div class="products">
        <article
          v-for="(p, i) in recommendations" :key="p.product_id"
          class="prod" :style="{ '--i': i }" :class="{ on: selectedProduct?.product_id === p.product_id }"
          @click="state.selected_product = p.product_id"
        >
          <header>
            <span v-if="p.featured" class="prod__tag">{{ t('Más solicitado', 'Most requested') }}</span>
            <h3>{{ tx(p.name) }}</h3>
            <p class="prod__result">{{ tx(p.result) }}</p>
          </header>
          <div class="prod__price">{{ priceLabel(p) }}</div>
          <dl>
            <dt>{{ t('Entregables', 'Deliverables') }}</dt>
            <dd><ul><li v-for="d in p.deliverables" :key="d">{{ tx(d) }}</li></ul></dd>
            <dt>{{ t('Plataformas', 'Platforms') }}</dt><dd>{{ p.platforms.join(' · ') }}</dd>
            <dt>{{ t('Frecuencia', 'Frequency') }}</dt><dd>{{ tx(p.frequency) }}</dd>
            <dt>{{ t('Producción', 'Production') }}</dt><dd>{{ p.production_included ? t('Incluida', 'Included') : t('No incluida', 'Not included') }}<span v-if="p.production_note"> · {{ tx(p.production_note) }}</span></dd>
            <dt>{{ t('Revisiones', 'Revisions') }}</dt><dd>{{ p.revision_limit }}</dd>
            <dt>{{ t('Métricas', 'Metrics') }}</dt><dd>{{ p.metrics_included.map(m => tx(m)).join(' · ') }}</dd>
            <dt>{{ t('Alcance', 'Reach') }}</dt><dd>{{ tx(p.reach) }}</dd>
            <dt>{{ t('Disponibilidad', 'Availability') }}</dt><dd>{{ tx(p.availability) }}</dd>
          </dl>
          <p v-if="p.min_months && state.duration < p.min_months" class="prod__warn">{{ t(`Requiere mínimo ${p.min_months} meses.`, `Requires a ${p.min_months}-month minimum.`) }}</p>
          <footer>
            <button class="btn btn--dark btn--full" type="button" @click.stop="choose(p.product_id)">{{ ctaFor(p) }} <span>→</span></button>
            <button class="pub__link" type="button" @click.stop="chat.open()">{{ t('Tengo una pregunta', 'I have a question') }}</button>
          </footer>
        </article>
      </div>

      <p v-if="recommendations.length === 0" class="pub__muted">{{ t('No encontramos un formato estándar para esa combinación. Pregúntanos y lo resolvemos por escrito.', 'We don’t have a standard format for that combination. Ask us and we’ll sort it out in writing.') }}</p>
      <button class="back" type="button" @click="go('details')">{{ t('← Ajustar datos', '← Adjust details') }}</button>
    </section>

    <!-- ══ CHECKOUT / PROPUESTA / KEY ACCOUNT ═════════════════ -->
    <section v-else-if="state.stage === 'checkout'" class="pub__wrap">
      <p class="pub__eyebrow">{{ lane === 'A' ? t('Comprar ahora', 'Buy now') : lane === 'B' ? t('Recibir propuesta', 'Get a proposal') : t('Cuenta estratégica', 'Strategic account') }}</p>
      <h2 class="pub__h2">{{ checkoutTitle }}</h2>

      <div class="summary">
        <div><span>{{ t('Formato', 'Format') }}</span><strong>{{ tx(selectedProduct?.name) }}</strong></div>
        <div><span>{{ t('Duración', 'Duration') }}</span><strong>{{ state.duration }} {{ state.duration > 1 ? t('meses', 'months') : t('mes', 'month') }}</strong></div>
        <div><span>{{ t('Inicio', 'Start') }}</span><strong>{{ state.start_date || t('Por definir', 'TBD') }}</strong></div>
        <div><span>{{ t('Total estimado', 'Estimated total') }}</span><strong>{{ contractValue ? 'USD ' + contractValue.toLocaleString(locale()) : t('A cotizar', 'To be quoted') }}</strong></div>
      </div>

      <form class="card" @submit.prevent="submit">
        <Fill :done="checkoutFill.done" :total="checkoutFill.total" />
        <div class="grid">
          <label>{{ t('Nombre', 'First name') }}<input v-model.trim="state.first_name" type="text" required /></label>
          <label>{{ t('Apellido', 'Last name') }}<input v-model.trim="state.last_name" type="text" required /></label>
          <label>{{ t('Correo', 'Email') }}<input v-model.trim="state.email" type="email" required /></label>
          <label>WhatsApp<input v-model.trim="state.phone" type="tel" required placeholder="+593…" /></label>
        </div>
        <label class="check">
          <input v-model="state.accepted_terms" type="checkbox" required />
          <span>{{ t('Acepto los', 'I accept the') }} <RouterLink to="/terminos-y-condiciones" target="_blank">{{ t('términos y condiciones', 'terms and conditions') }}</RouterLink> {{ t('y la', 'and the') }} <RouterLink to="/politica-de-privacidad" target="_blank">{{ t('política de privacidad', 'privacy policy') }}</RouterLink>.</span>
        </label>
        <p v-if="lane === 'A'" class="pub__fine">
          {{ needsManualReview
            ? t('Revisamos tu campaña y, si todo está bien, te enviamos el enlace de pago al correo. No necesitas agendar nada.', 'We review your campaign and, if all looks good, email you the payment link. Nothing to schedule.')
            : t('Al confirmar te enviamos al correo el enlace de pago y los términos. Después completas un briefing corto aquí mismo.', 'Once you confirm, we email you the payment link and the terms. Then you fill out a short brief right here.') }}
        </p>
        <p v-else-if="lane === 'B'" class="pub__fine">
          {{ t('Generamos tu propuesta con estos datos. Andersson o Mónica la revisan en su próximo bloque comercial y la recibes por correo para firmar y pagar en línea. Sin reunión.', 'We build your proposal from these details. Andersson or Mónica review it in their next sales window, and you get it by email to sign and pay online. No meeting.') }}
        </p>
        <p v-else class="pub__fine">
          {{ t('Tu cuenta califica para una llamada de cierre de 25 minutos con Boscán & La Moni. Al confirmar se habilita el calendario con tus datos ya cargados.', 'Your account qualifies for a 25-minute closing call with Boscán & La Moni. Once you confirm, the calendar opens with your details already filled in.') }}
        </p>
        <div class="row">
          <button class="back" type="button" @click="go('result')">{{ t('← Volver', '← Back') }}</button>
          <button class="btn btn--dark" type="submit" :disabled="sending">
            <template v-if="sending"><i class="spin" aria-hidden="true"></i> {{ t('Enviando', 'Sending') }}</template>
            <template v-else>{{ submitLabel }} <span>→</span></template>
          </button>
        </div>
        <button class="pub__link pub__link--center" type="button" @click="chat.open()">{{ t('Tengo una pregunta antes de continuar', 'I have a question before I continue') }}</button>
      </form>
    </section>

    <!-- ══ BRIEFING (carril A) ═══════════════════════════════ -->
    <section v-else-if="state.stage === 'briefing'" class="pub__wrap">
      <p class="pub__eyebrow">{{ t('Paso final', 'Final step') }}</p>
      <h2 class="pub__h2">{{ t('Briefing de tu campaña', 'Your campaign brief') }}</h2>
      <p class="pub__muted">{{ t('Tres respuestas y arrancamos producción.', 'Three answers and we start production.') }}</p>
      <form class="card" @submit.prevent="finishBriefing">
        <label class="grid__full">{{ t('¿Cuál es el mensaje clave que la audiencia debe recordar?', 'What’s the key message the audience should remember?') }}
          <textarea v-model.trim="state.brief_message" rows="3" required></textarea>
        </label>
        <label class="grid__full">{{ t('Enlaces a tus assets (logo, producto, referencias)', 'Links to your assets (logo, product, references)') }}
          <textarea v-model.trim="state.brief_assets" rows="2" placeholder="Drive, Dropbox, WeTransfer…"></textarea>
        </label>
        <label class="grid__full">{{ t('Notas para el equipo', 'Notes for the team') }}
          <textarea v-model.trim="state.brief_notes" rows="2" :placeholder="t('Qué evitar, tono, fechas clave…', 'What to avoid, tone, key dates…')"></textarea>
        </label>
        <div class="row row--end">
          <button class="btn btn--dark" type="submit" :disabled="sending"><template v-if="sending"><i class="spin" aria-hidden="true"></i> {{ t('Enviando', 'Sending') }}</template>
            <template v-else>{{ t('Enviar briefing', 'Send brief') }} <span>→</span></template></button>
        </div>
      </form>
    </section>

    <!-- ══ DONE ═══════════════════════════════════════════════ -->
    <section v-else class="pub__wrap pub__done">
      <svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
      <p class="pub__eyebrow">{{ t('Listo', 'Done') }}</p>
      <h2 class="pub__h2">{{ doneTitle }}</h2>
      <p class="pub__muted">{{ doneCopy }}</p>
      <div class="row row--center">
        <RouterLink v-if="state.submitted_lane === 'C'" :to="`/agendar?${agendarQuery}`" class="btn btn--dark">
          {{ t('Reservar 25 min con Boscán & La Moni', 'Book 25 min with Boscán & La Moni') }} <span>→</span>
        </RouterLink>
        <RouterLink to="/" class="btn btn--ghost">{{ t('Volver al inicio', 'Back to home') }}</RouterLink>
      </div>
      <button class="pub__link pub__link--center" type="button" @click="restart">{{ t('Armar otra campaña', 'Build another campaign') }}</button>
    </section>
    </Transition>

    <footer class="pub__foot">
      <span>Eureka Productions Cía. Ltda. · Toronto</span>
      <span><RouterLink to="/terminos-y-condiciones">{{ t('Términos', 'Terms') }}</RouterLink> · <RouterLink to="/politica-de-privacidad">{{ t('Privacidad', 'Privacy') }}</RouterLink></span>
    </footer>

    <ChatConsultas />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import ChatConsultas from '@/components/campana/ChatConsultas.vue'
import Fill from '@/components/campana/Relleno.vue'
import { useAdFunnel, trackAdEvent } from '@/composables/useCampana'
import { useAdChat } from '@/composables/useConsultas'
import {
  AD_GOALS, AD_DURATIONS, AD_CATEGORIES, AD_COUNTRIES, AD_BUDGETS, formatPrice,
  type AdGoal, type AdDuration, type AdProduct,
} from '@/config/catalogo'
import { t, tx, locale, enIngles } from '@/composables/useIdioma'

const funnel = useAdFunnel()
const {
  state, sending, recommendations, selectedProduct, contractValue,
  lane, needsManualReview, agendarQuery, go, reset, submitCheckout, submitBriefing,
} = funnel
const chat = useAdChat()

const today = new Date().toISOString().slice(0, 10)

const isConfig  = computed(() => ['goal', 'duration', 'details'].includes(state.value.stage))
const stepIndex = computed(() => ['goal', 'duration', 'details', 'result'].indexOf(state.value.stage))
const hasProgress = computed(() => !!state.value.goal)

// ── Movimiento ───────────────────────────────────────────────────
// La dirección decide hacia dónde se desliza el paso: adelante entra por la
// derecha, atrás por la izquierda.
const ORDER = ['hero', 'goal', 'duration', 'details', 'result', 'checkout', 'briefing', 'done']
const dir = ref<'fwd' | 'back'>('fwd')
watch(() => state.value.stage, (to, from) => {
  dir.value = ORDER.indexOf(to) >= ORDER.indexOf(from) ? 'fwd' : 'back'
})
function toTop() {
  if (window.scrollY > 80) window.scrollTo({ top: 0, behavior: 'smooth' })
}

const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const wait = (ms: number) => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms))

/** Deja ver la opción marcada un instante antes de pasar al siguiente paso */
const picking = ref(false)
/** Pausa corta al calcular la recomendación: sin ella el salto se siente vacío */
const thinking = ref(false)

const filled = (v: unknown) => v !== '' && v !== null && v !== undefined && v !== false
const detailsFill = computed(() => {
  const s = state.value
  const req: unknown[] = [s.brand, s.category, s.budget]
  if (s.duration >= 6) req.push(s.role, s.decision_power, s.exclusivity_conflict)
  return { done: req.filter(filled).length, total: req.length }
})
const checkoutFill = computed(() => {
  const s = state.value
  const req: unknown[] = [s.first_name, s.last_name, s.email, s.phone, s.accepted_terms]
  return { done: req.filter(filled).length, total: req.length }
})

function start() { go('goal') }
function resume() { go(state.value.goal && state.value.duration ? (state.value.brand ? 'result' : 'details') : 'goal') }
function restart() { reset(); go('hero') }

async function pickGoal(g: AdGoal) {
  if (picking.value) return
  picking.value = true
  state.value.goal = g
  trackAdEvent('ad_goal_selected', { goal: g })
  await wait(280)
  picking.value = false
  go('duration')
}
async function pickDuration(d: AdDuration) {
  if (picking.value) return
  picking.value = true
  state.value.duration = d
  await wait(280)
  picking.value = false
  go('details')
}
async function submitDetails() {
  if (thinking.value) return
  thinking.value = true
  state.value.selected_product = ''
  await wait(850)
  thinking.value = false
  go('result')
}
function choose(id: string) {
  state.value.selected_product = id
  go('checkout')
}

async function submit() {
  await submitCheckout()
  if (lane.value === 'A' && !needsManualReview.value) go('briefing')
  else go('done')
}
async function finishBriefing() {
  await submitBriefing()
  go('done')
}

const resultTitle = computed(() =>
  recommendations.value.length > 1
    ? t('Dos formatos que encajan. Elige uno.', 'Two formats that fit. Pick one.')
    : t('El formato que encaja.', 'The format that fits.'))

const laneCopy = computed(() => {
  if (lane.value === 'A') return t('Campaña puntual: se compra aquí mismo, sin reunión.', 'One-off campaign: buy it right here, no meeting.')
  if (lane.value === 'B') return t('Contrato de varios meses: te enviamos una propuesta automática, revisada por Andersson o Mónica, para firmar y pagar en línea.', 'Multi-month contract: we send you an automatic proposal, reviewed by Andersson or Mónica, to sign and pay online.')
  return t('Tu cuenta califica como estratégica. Completamos tus datos y al final se habilita una llamada de cierre de 25 minutos.', 'Your account qualifies as strategic. We complete your details, and at the end a 25-minute closing call opens up.')
})

/** Precio en el idioma de la página. En español es exactamente formatPrice() del catálogo. */
function priceLabel(p: AdProduct): string {
  if (!enIngles.value) return formatPrice(p)
  if (p.price === null) return 'On request'
  const n = `USD ${p.price.toLocaleString(locale())}`
  switch (p.price_unit) {
    case 'mes':       return `${n} / month`
    case 'unica_vez': return `${n} · one-time`
    case 'por_video': return `${n} · per video`
    case 'campana':   return `${n} · per campaign`
    default:          return n
  }
}

const primaryCta = computed(() =>
  lane.value === 'A' ? t('Comprar ahora', 'Buy now') : lane.value === 'B' ? t('Recibir propuesta', 'Get a proposal') : t('Continuar', 'Continue'))

/** Un formato sin precio fijo o fuera de autoservicio no se "compra": se cotiza */
function ctaFor(p: AdProduct) {
  if (lane.value === 'A' && (!p.self_serve_enabled || p.price === null)) return t('Pedir cotización', 'Request a quote')
  return primaryCta.value
}

const checkoutTitle = computed(() =>
  lane.value === 'A' ? t('Confirma y te enviamos el pago.', 'Confirm and we’ll send you the payment link.')
  : lane.value === 'B' ? t('Tu propuesta, sin reunión.', 'Your proposal, no meeting.')
  : t('Último paso antes de la llamada.', 'Last step before the call.'))

const submitLabel = computed(() =>
  lane.value === 'A' ? (needsManualReview.value ? t('Enviar para revisión', 'Send for review') : t('Comprar ahora', 'Buy now'))
  : lane.value === 'B' ? t('Recibir propuesta', 'Get a proposal') : t('Habilitar calendario', 'Unlock calendar'))

const doneTitle = computed(() => {
  const l = state.value.submitted_lane
  if (l === 'A') return needsManualReview.value
    ? t('Recibido. Revisamos y te escribimos.', 'Got it. We’ll review and get back to you.')
    : t('Campaña confirmada.', 'Campaign confirmed.')
  if (l === 'B') return t('Propuesta en camino.', 'Your proposal is on its way.')
  return t('Calendario habilitado.', 'Calendar unlocked.')
})
const doneCopy = computed(() => {
  const l = state.value.submitted_lane
  if (l === 'A') return needsManualReview.value
    ? t('Tu campaña pasa por una revisión rápida. Si todo está bien, recibes el enlace de pago por correo en el próximo bloque comercial.', 'Your campaign goes through a quick review. If all looks good, you’ll get the payment link by email in our next sales window.')
    : t('Te enviamos al correo el enlace de pago, los términos y el estado de producción. Con el briefing listo, arrancamos.', 'We’ve emailed you the payment link, the terms and the production status. Once the brief is in, we get started.')
  if (l === 'B') return t('Andersson o Mónica revisan tu propuesta en su próximo bloque comercial. La recibes por correo con firma y pago en línea. Si tienes dudas mientras tanto, usa "Tengo una pregunta".', 'Andersson or Mónica will review your proposal in their next sales window. You’ll get it by email, ready to sign and pay online. Questions in the meantime? Use "I have a question".')
  return t('Elige un espacio de 25 minutos. Ya tenemos todos tus datos: la llamada es para cerrar, no para empezar de cero.', 'Pick a 25-minute slot. We already have all your details: the call is to close the deal, not to start from scratch.')
})

onMounted(() => {
  // Si venimos con progreso y estamos en un paso incompleto, no saltar el hero.
  if (state.value.stage === 'done' && !state.value.submitted_lane) state.value.stage = 'hero'
})
</script>

<style lang="scss" scoped>
$red: #c8392b;
$ink: #0b0b0b;
$muted: rgba(11,11,11,.58);
$line: rgba(0,0,0,.09);

.pub {
  min-height: 100svh; display: flex; flex-direction: column; background: #fbfbfa; color: $ink;
  font-family: 'DM Sans', sans-serif; -webkit-font-smoothing: antialiased;

  &__bar {
    // altura mínima y no fija: si el usuario agranda la letra del navegador, la
    // barra crece y el menú baja de línea en vez de salirse de la pantalla
    position: sticky; top: 0; z-index: 50; min-height: 56px; display: flex; align-items: center; justify-content: space-between;
    flex-wrap: wrap; gap: 8px 16px; padding: 8px clamp(16px, 3vw, 40px);
    background: rgba(251,251,250,.85); backdrop-filter: blur(10px); border-bottom: 1px solid $line;
  }
  &__brand { font-family: 'Playfair Display', serif; font-size: 1.52rem; color: inherit; text-decoration: none; span { color: $red; } }
  &__nav {
    display: flex; align-items: center; flex-wrap: wrap; gap: 8px 22px;
    a, button { font: inherit; font-size: 1.14rem; letter-spacing: .2em; text-transform: uppercase; color: $muted; text-decoration: none; background: none; border: 0; cursor: pointer; &:hover { color: $red; } }
    button { color: $ink; }
  }

  &__eyebrow { font-size: 1.14rem; letter-spacing: .3em; text-transform: uppercase; color: $red; margin: 0 0 14px; }
  &__h2 { font-family: 'Playfair Display', serif; font-weight: 500; font-size: clamp(1.84rem, 3.4vw, 2.5rem); line-height: 1.1; margin: 0 0 10px; }
  &__muted { color: $muted; margin: 0 0 26px; max-width: 60ch; line-height: 1.55; }
  &__fine { font-size: 1.23rem; color: $muted; line-height: 1.55; margin: 14px 0 0; }

  &__hero {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    padding: clamp(60px, 10vh, 120px) 20px 60px;
    h1 { font-family: 'Playfair Display', serif; font-weight: 500; font-size: clamp(2.41rem, 6vw, 4.75rem); line-height: 1.02; margin: 0 0 22px; letter-spacing: -.01em; span { color: $red; } }
  }
  &__lead { font-size: clamp(1.38rem, 1.5vw, 1.52rem); line-height: 1.55; color: rgba(11,11,11,.72); margin: 0 0 36px; }
  &__hero-ctas { display: flex; flex-direction: column; align-items: center; gap: 16px; }
  &__proof {
    list-style: none; padding: 0; margin: 60px 0 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 36px;
    font-size: 1.19rem; letter-spacing: .12em; text-transform: uppercase; color: $muted;
    strong { display: block; font-family: 'Playfair Display', serif; font-size: 1.84rem; color: $ink; letter-spacing: 0; text-transform: none; margin-bottom: 2px; }
  }
  &__resume {
    margin-top: 36px; font-size: 1.23rem; color: $muted;
    button { font: inherit; background: none; border: 0; color: $ink; text-decoration: underline; cursor: pointer; }
  }
  &__link {
    font: inherit; font-size: 1.19rem; letter-spacing: .14em; text-transform: uppercase; color: $muted; background: none; border: 0; cursor: pointer;
    border-bottom: 1px solid transparent; padding-bottom: 2px; &:hover { color: $red; border-color: $red; }
    &--center { display: block; margin: 18px auto 0; }
  }

  &__wrap { width: min(760px, 92vw); margin: 0 auto; padding: clamp(36px, 6vh, 64px) 0 80px; flex: 1; &--wide { width: min(1040px, 92vw); } }
  &__done { text-align: center; .pub__muted { margin-left: auto; margin-right: auto; } }

  &__foot {
    display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding: 18px clamp(16px, 3vw, 40px); padding-right: max(210px, 3vw);
    border-top: 1px solid $line; font-size: 1.14rem; letter-spacing: .12em; text-transform: uppercase; color: $muted;
    a { color: inherit; text-decoration: none; &:hover { color: $red; } }
  }
}

.btn {
  display: inline-flex; align-items: center; gap: 14px; padding: 16px 28px; border-radius: 8px; border: 1px solid $ink;
  font-family: 'Cormorant Garamond', serif; font-weight: 600; text-transform: uppercase; letter-spacing: .18em; font-size: 1.38rem;
  cursor: pointer; text-decoration: none; transition: transform .3s cubic-bezier(.2,.8,.2,1), box-shadow .3s ease;
  span { transition: transform .3s cubic-bezier(.2,.8,.2,1); }
  &:hover { transform: translateY(-2px); span { transform: translateX(6px); } }
  &:disabled { opacity: .55; cursor: default; transform: none; }
  &--dark { background: $ink; color: #fff; box-shadow: 0 14px 30px rgba(0,0,0,.18); }
  &--ghost { background: transparent; color: $ink; }
  &--full { width: 100%; justify-content: center; }
}

.steps {
  list-style: none; padding: 0; margin: 0 0 32px; display: flex; gap: 6px;
  li {
    flex: 1; font-size: 1.12rem; letter-spacing: .18em; text-transform: uppercase; color: rgba(11,11,11,.35); padding-top: 10px; border-top: 2px solid rgba(0,0,0,.08);
    &.done { border-color: $ink; color: $ink; }
    &.on { border-color: $red; color: $ink; }
  }
}

.card {
  background: #fff; border: 1px solid $line; border-radius: 14px; padding: clamp(22px, 3vw, 36px); box-shadow: 0 10px 30px rgba(0,0,0,.04);
  h2 { font-family: 'Playfair Display', serif; font-weight: 500; font-size: clamp(1.66rem, 2.6vw, 2.03rem); margin: 0 0 22px; line-height: 1.15; }
}

.opts {
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;
  &--3 { grid-template-columns: repeat(3, 1fr); }
  @media (max-width: 640px) { grid-template-columns: 1fr !important; }
}
.opt {
  text-align: left; background: #fbfbfa; border: 1px solid $line; border-radius: 10px; padding: 18px 18px 16px; cursor: pointer; font: inherit; color: inherit;
  display: flex; flex-direction: column; gap: 6px; transition: border-color .2s, transform .2s, box-shadow .2s;
  &:hover { border-color: $ink; transform: translateY(-2px); box-shadow: 0 10px 24px rgba(0,0,0,.06); }
  &.on { border-color: $red; box-shadow: 0 0 0 1px $red inset; }
  &__t { font-family: 'Playfair Display', serif; font-size: 1.42rem; line-height: 1.2; }
  &__h { font-size: 1.21rem; color: $muted; line-height: 1.45; }
}

.grid {
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px 18px;
  @media (max-width: 640px) { grid-template-columns: 1fr; }
  &__full { grid-column: 1 / -1; }
}
label {
  display: flex; flex-direction: column; gap: 6px; font-size: 1.16rem; letter-spacing: .1em; text-transform: uppercase; color: $muted;
  input, select, textarea {
    font: inherit; font-family: 'DM Sans', sans-serif; font-size: 1.33rem; letter-spacing: 0; text-transform: none; color: $ink;
    padding: 12px 14px; border: 1px solid rgba(0,0,0,.14); border-radius: 8px; background: #fff; outline: none;
    &:focus { border-color: $ink; }
  }
  textarea { resize: vertical; }
}
.check {
  flex-direction: row; align-items: flex-start; gap: 10px; margin-top: 18px; text-transform: none; letter-spacing: 0; font-size: 1.23rem; color: rgba(11,11,11,.75);
  input { width: 16px; height: 16px; margin-top: 2px; }
  a { color: $ink; }
}
.row {
  display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-top: 26px; flex-wrap: wrap;
  &--end { justify-content: flex-end; } &--center { justify-content: center; }
}
.back { font: inherit; font-size: 1.19rem; letter-spacing: .12em; text-transform: uppercase; color: $muted; background: none; border: 0; cursor: pointer; padding: 8px 0; margin-top: 18px; &:hover { color: $ink; } }
.row .back { margin-top: 0; }

.notice { background: #fff6f5; border: 1px solid rgba(200,57,43,.25); color: #7a1f15; border-radius: 10px; padding: 14px 16px; font-size: 1.28rem; line-height: 1.5; margin-bottom: 22px; }

.products { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; margin-bottom: 8px; }
.prod {
  background: #fff; border: 1px solid $line; border-radius: 16px; padding: clamp(20px, 2.6vw, 30px); display: flex; flex-direction: column; gap: 16px; cursor: pointer;
  transition: border-color .2s, box-shadow .25s, transform .25s;
  &:hover { transform: translateY(-3px); box-shadow: 0 18px 40px rgba(0,0,0,.07); }
  &.on { border-color: $ink; }
  h3 { font-family: 'Playfair Display', serif; font-weight: 500; font-size: 1.66rem; margin: 6px 0 4px; line-height: 1.15; }
  &__tag { font-size: 1.09rem; letter-spacing: .2em; text-transform: uppercase; color: $red; }
  &__result { color: $muted; font-size: 1.28rem; margin: 0; line-height: 1.45; }
  &__price { font-family: 'Playfair Display', serif; font-size: 1.84rem; padding: 12px 0; border-top: 1px solid $line; border-bottom: 1px solid $line; }
  &__warn { font-size: 1.21rem; color: $red; margin: 0; }
  // Etiqueta arriba y valor abajo: con la letra en rem una columna fija de
  // etiquetas se desborda sobre los valores al agrandar el texto.
  dl { margin: 0; display: flex; flex-direction: column; font-size: 1.26rem; line-height: 1.45;
    dt { font-size: 1.12rem; letter-spacing: .14em; text-transform: uppercase; color: $muted; margin-top: .9rem;
      &:first-child { margin-top: 0; } }
    dd { margin: .15rem 0 0; ul { margin: 0; padding-left: 1.1em; } }
  }
  footer { margin-top: auto; display: flex; flex-direction: column; align-items: center; gap: 12px; }
}

.summary {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin: 0 0 22px;
  div { background: #fff; border: 1px solid $line; border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 4px;
    span { font-size: 1.09rem; letter-spacing: .16em; text-transform: uppercase; color: $muted; } strong { font-weight: 500; font-size: 1.28rem; } }
}
// ── Movimiento ───────────────────────────────────────────────────
$ease: cubic-bezier(.2,.8,.2,1);

// Cambio de etapa (hero → configurador → resultado → checkout…)
.stage-fwd-enter-active, .stage-back-enter-active { transition: opacity .45s $ease, transform .45s $ease, filter .45s $ease; }
.stage-fwd-leave-active, .stage-back-leave-active { transition: opacity .22s ease-in, transform .22s ease-in, filter .22s ease-in; }
.stage-fwd-enter-from  { opacity: 0; transform: translateY(24px); filter: blur(4px); }
.stage-fwd-leave-to    { opacity: 0; transform: translateY(-14px); filter: blur(3px); }
.stage-back-enter-from { opacity: 0; transform: translateY(-24px); filter: blur(4px); }
.stage-back-leave-to   { opacity: 0; transform: translateY(14px); filter: blur(3px); }

// Pasos del configurador: adelante entra por la derecha, atrás por la izquierda
.step-fwd-enter-active, .step-back-enter-active { transition: opacity .4s $ease, transform .4s $ease; }
.step-fwd-leave-active, .step-back-leave-active { transition: opacity .2s ease-in, transform .2s ease-in; }
.step-fwd-enter-from  { opacity: 0; transform: translateX(40px); }
.step-fwd-leave-to    { opacity: 0; transform: translateX(-28px); }
.step-back-enter-from { opacity: 0; transform: translateX(-40px); }
.step-back-leave-to   { opacity: 0; transform: translateX(28px); }

// Barra de avance continua sobre las etiquetas de pasos
.meter {
  height: 3px; border-radius: 3px; background: rgba(0,0,0,.07); overflow: hidden; margin-bottom: -2px;
  span { display: block; height: 100%; background: $red; transform-origin: left; transition: transform .6s $ease; }
}
.steps li { transition: color .35s ease, border-color .35s ease; }

// Entrada escalonada: `backwards` y no `both`, para que al terminar la
// animación no pise el transform del hover.
@keyframes rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }

.opt {
  position: relative;
  animation: rise .5s $ease backwards; animation-delay: calc(var(--i, 0) * 70ms + 120ms);
  &:disabled { cursor: default; }
  &:disabled:not(.on) { opacity: .5; transform: none; box-shadow: none; }
  &.on::after {
    content: ''; position: absolute; inset: -1px; border-radius: inherit; border: 2px solid $red; pointer-events: none;
    animation: ring .55s ease-out forwards;
  }
  &.on .opt__t { color: $red; }
  .opt__t { transition: color .2s ease; }
}
@keyframes ring { from { opacity: .9; transform: scale(1); } to { opacity: 0; transform: scale(1.06); } }

.grid > * { animation: rise .45s $ease backwards; }
@for $n from 1 through 12 {
  .grid > :nth-child(#{$n}) { animation-delay: #{80 + $n * 45}ms; }
}
label {
  transition: color .2s ease;
  &:focus-within { color: $ink; }
  input, select, textarea { transition: border-color .2s ease, box-shadow .25s ease; }
  input:focus, select:focus, textarea:focus { box-shadow: 0 0 0 4px rgba(200,57,43,.1); }
}

.summary > div { animation: rise .45s $ease backwards; }
@for $n from 1 through 4 {
  .summary > :nth-child(#{$n}) { animation-delay: #{60 + $n * 60}ms; }
}

.prod { animation: rise .6s $ease backwards; animation-delay: calc(var(--i, 0) * 140ms + 200ms); }
.notice { animation: rise .45s $ease backwards .1s; }

.pub__hero > * { animation: rise .7s $ease backwards; }
@for $n from 1 through 6 {
  .pub__hero > :nth-child(#{$n}) { animation-delay: #{$n * 90}ms; }
}

// Spinner de botón
.spin {
  width: 1em; height: 1em; border-radius: 50%; border: 2px solid rgba(255,255,255,.3); border-top-color: #fff;
  animation: spin .7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.btn:disabled:has(.spin) { opacity: .85; }

// Check final que se dibuja
.tick {
  width: 64px; height: 64px; margin: 0 auto 18px; display: block;
  circle, path { fill: none; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
  circle { stroke: rgba(200,57,43,.25); stroke-dasharray: 151; stroke-dashoffset: 151; animation: draw .6s $ease forwards .15s; }
  path { stroke: $red; stroke-dasharray: 36; stroke-dashoffset: 36; animation: draw .4s $ease forwards .6s; }
}
@keyframes draw { to { stroke-dashoffset: 0; } }

@media (prefers-reduced-motion: reduce) {
  .stage-fwd-enter-active, .stage-back-enter-active, .stage-fwd-leave-active, .stage-back-leave-active,
  .step-fwd-enter-active, .step-back-enter-active, .step-fwd-leave-active, .step-back-leave-active { transition: opacity .15s linear; }
  .stage-fwd-enter-from, .stage-fwd-leave-to, .stage-back-enter-from, .stage-back-leave-to,
  .step-fwd-enter-from, .step-fwd-leave-to, .step-back-enter-from, .step-back-leave-to { transform: none; filter: none; }
  .opt, .grid > *, .summary > div, .prod, .notice, .pub__hero > *, .opt.on::after { animation: none; }
  .tick circle, .tick path { animation: none; stroke-dashoffset: 0; }
  .meter span { transition: none; }
}
</style>
