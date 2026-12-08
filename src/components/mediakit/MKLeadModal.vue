<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="isOpen" class="lm-overlay" @click.self="tryClose">

        <!-- ── CONFIRM CLOSE DIALOG ── -->
        <Transition name="modal-fade">
          <div v-if="showConfirm" class="lm-confirm-overlay" @click.self="showConfirm = false">
            <div class="lm-confirm">
              <div class="lm-confirm-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
              <p class="lm-confirm-title">{{ t('¿Estás seguro de cerrar?', 'Are you sure you want to close?') }}</p>
              <p class="lm-confirm-sub">{{ t('Se borrarán todos los datos ingresados.', 'Everything you entered will be erased.') }}</p>
              <div class="lm-confirm-btns">
                <button class="lm-btn-ghost" @click="showConfirm = false">{{ t('Seguir llenando', 'Keep going') }}</button>
                <button class="lm-btn-danger" @click="forceClose">{{ t('Sí, cerrar', 'Yes, close') }}</button>
              </div>
            </div>
          </div>
        </Transition>

        <div class="lm-card-wrapper">
          <button class="lm-close" @click="tryClose" :aria-label="t('Cerrar', 'Close')">
            <i class="fa-solid fa-xmark"></i>
          </button>

          <div class="lm-card" :class="{ blurred: showConfirm }" ref="cardEl">

            <!-- Steps indicator -->
            <div class="lm-steps" v-if="step < 3 && !showQualifyGate">
              <div class="lm-step" :class="{ active: step >= 1, done: step > 1 }"><span>1</span></div>
              <div class="lm-step-line" :class="{ done: step > 1 }"></div>
              <div class="lm-step" :class="{ active: step >= 2 }"><span>2</span></div>
            </div>

            <!-- ── STEP 1 ── -->
            <Transition name="slide-up" mode="out-in">
              <div v-if="step === 1 && !showQualifyGate" key="s1" class="lm-body">
                <div class="lm-eyebrow">{{ t('Paso 1 de 2', 'Step 1 of 2') }}</div>
                <h2 class="lm-title"><template v-if="enIngles">TELL US<br>ABOUT YOU</template><template v-else>CUÉNTANOS<br>SOBRE TI</template></h2>
                <p class="lm-subtitle">{{ t('Solo nos tomará un momento', 'It only takes a moment') }}</p>

                <div class="lm-grid">
                  <input v-model="form.nombre"   type="text"  class="lm-input" :placeholder="t('Tu nombre', 'First name')"   />
                  <input v-model="form.apellido" type="text"  class="lm-input" :placeholder="t('Tu apellido', 'Last name')" />
                  <input v-model="form.correo"   type="email" class="lm-input lm-input--full" :placeholder="t('Correo electrónico', 'Email')" />

                  <!-- Phone with country code -->
                  <div class="lm-phone-wrap lm-input--full">
                    <div class="lm-phone-flag">{{ selectedCountry?.flag }}</div>
                    <select v-model="countryDial" class="lm-phone-select">
                      <option v-for="c in countryCodes" :key="c.country + c.dial" :value="c.dial">
                        {{ c.flag }} {{ t(c.name, c.en) }} ({{ c.dial }})
                      </option>
                    </select>
                    <span class="lm-phone-dial">{{ countryDial }}</span>
                    <input
                      v-model="phoneNumber"
                      type="tel"
                      class="lm-phone-input"
                      :placeholder="t('Número celular', 'Mobile number')"
                    />
                  </div>
                </div>

                <div v-if="step1Error" class="lm-error">
                  <i class="fa-solid fa-triangle-exclamation"></i> {{ step1Error }}
                </div>

                <button class="lm-btn-primary" @click="goToStep2" :disabled="sendingContact">
                  <span v-if="!sendingContact">{{ t('Siguiente', 'Next') }} <i class="fa-solid fa-arrow-right"></i></span>
                  <span v-else><i class="fa-solid fa-circle-notch fa-spin"></i> {{ t('Un momento…', 'One moment…') }}</span>
                </button>
              </div>
            </Transition>

            <!-- ── QUALIFY GATE ── -->
            <Transition name="slide-up" mode="out-in">
              <div v-if="showQualifyGate" key="sq" class="lm-body lm-qualify">
                <div class="lm-qualify-icon">
                  <i class="fa-solid fa-handshake"></i>
                </div>
                <h2 class="lm-title lm-title--qualify"><template v-if="enIngles">ALMOST<br>THERE</template><template v-else>CASI<br>LISTO</template></h2>
                <p class="lm-qualify-intro">
                  <template v-if="enIngles">To make sure we're a good fit, we want to tell you
                  how we work before you continue.</template>
                  <template v-else>Para asegurarnos de que podemos ayudarte bien, queremos contarte
                  cómo trabajamos antes de continuar.</template>
                </p>

                <div class="lm-qualify-requirements">
                  <div class="lm-qualify-req">
                    <i class="fa-solid fa-dollar-sign lm-qualify-req-icon"></i>
                    <div>
                      <div class="lm-qualify-req-title"><template v-if="enIngles">Investment from <strong>$1,000 / month</strong></template><template v-else>Inversión desde <strong>$1.000 / mes</strong></template></div>
                      <div class="lm-qualify-req-sub">{{ t('Nuestros formatos están diseñados para marcas con presupuesto publicitario real. El mínimo de trabajo es de $1.000/mes.', 'Our formats are designed for brands with a real marketing budget. The minimum engagement is $1,000/month.') }}</div>
                    </div>
                  </div>
                  <div class="lm-qualify-req">
                    <i class="fa-solid fa-calendar-days lm-qualify-req-icon"></i>
                    <div>
                      <div class="lm-qualify-req-title"><template v-if="enIngles">Results in <strong>6 months or more</strong></template><template v-else>Resultados en <strong>6 meses o más</strong></template></div>
                      <div class="lm-qualify-req-sub">{{ t('El branding y la pauta toman tiempo. Trabajamos con marcas que entienden que la consistencia genera resultados.', 'Branding and paid media take time. We work with brands that understand consistency drives results.') }}</div>
                    </div>
                  </div>
                </div>

                <div class="lm-qualify-confirm">
                  <!-- Desktop: escribir la frase -->
                  <template v-if="!isMobile">
                    <div class="lm-qualify-confirm-label">
                      <i class="fa-solid fa-pen-to-square"></i>
                      {{ t('Para continuar, escribe exactamente esto:', 'To continue, type exactly this:') }}
                    </div>
                    <div class="lm-qualify-phrase">
                      {{ t('Estoy interesado,', 'I\'m interested,') }} <strong>{{ form.nombre }}</strong>
                    </div>
                    <div class="lm-qualify-input-wrap">
                      <input
                        v-model="qualifyInput"
                        type="text"
                        class="lm-input lm-qualify-input"
                        :placeholder="qualifyExpectedPhrase"
                        :class="{ 'lm-qualify-input--ok': qualifyPhraseMatch, 'lm-qualify-input--err': qualifyInput.length > 5 && !qualifyPhraseMatch }"
                        @keydown.tab.prevent="qualifyInput = qualifyExpectedPhrase"
                        spellcheck="false"
                        autocomplete="off"
                      />
                      <i v-if="qualifyPhraseMatch" class="fa-solid fa-circle-check lm-qualify-check"></i>
                    </div>
                    <p class="lm-qualify-hint"><template v-if="enIngles">Tip: press <kbd>Tab</kbd> to autocomplete the text</template><template v-else>Tip: presiona <kbd>Tab</kbd> para autocompletar el texto</template></p>
                  </template>

                  <!-- Mobile: tap para confirmar -->
                  <template v-else>
                    <div class="lm-qualify-confirm-label">
                      <i class="fa-solid fa-hand-pointer"></i>
                      {{ t('Confirma que entiendes las condiciones:', 'Confirm that you understand the terms:') }}
                    </div>
                    <button
                      class="lm-qualify-tap-btn"
                      :class="{ 'lm-qualify-tap-btn--active': qualifyTapped }"
                      @click="qualifyTapped = !qualifyTapped"
                    >
                      <i :class="qualifyTapped ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle'"></i>
                      <span>{{ t('Entiendo: mínimo $1.000/mes · 6 meses de compromiso', 'I understand: $1,000/month minimum · 6-month commitment') }}</span>
                    </button>
                  </template>

                  <button
                    class="lm-btn-primary"
                    :disabled="!qualifyPhraseMatch"
                    @click="acceptQualifyGate"
                  >
                    <span v-if="qualifyPhraseMatch">{{ t('Continuar con mi solicitud', 'Continue with my request') }} <i class="fa-solid fa-arrow-right"></i></span>
                    <span v-else>{{ isMobile ? t('Confirma para continuar', 'Confirm to continue') : t('Escribe la frase para continuar', 'Type the phrase to continue') }}</span>
                  </button>
                </div>

                <div class="lm-qualify-divider">
                  <span>{{ t('o si solo quieres explorar', 'or if you just want to look around') }}</span>
                </div>

                <div class="lm-qualify-curious">
                  <p class="lm-qualify-curious-text">
                    {{ t('¿Solo estás curioseando? Sin problema. Mira nuestras tarifas sin compromiso.', 'Just browsing? No problem. Check out our rates, no strings attached.') }}
                  </p>
                  <button class="lm-btn-ghost" @click="goToPrecios">
                    <i class="fa-solid fa-table-list"></i> {{ t('Solo quiero ver los precios', 'I just want to see the prices') }}
                  </button>
                </div>
              </div>
            </Transition>

            <!-- ── STEP 2 ── -->
            <Transition name="slide-up" mode="out-in">
              <div v-if="step === 2 && !showQualifyGate" key="s2" class="lm-body">
                <div class="lm-eyebrow">{{ t('Paso 2 de 2', 'Step 2 of 2') }}</div>
                <h2 class="lm-title"><template v-if="enIngles">ONE MORE<br>STEP</template><template v-else>UN PASO<br>MÁS</template></h2>
                <p class="lm-subtitle">{{ t('Para darte la mejor propuesta', 'So we can send you the best proposal') }}</p>

                <div class="lm-field-label">{{ t('¿Cómo te describes?', 'How would you describe yourself?') }}</div>
                <div class="lm-cards">
                  <button
                    v-for="opt in tipoOpts"
                    :key="opt.value"
                    type="button"
                    class="lm-card-opt"
                    :class="{ selected: form.tipo_cliente === opt.value }"
                    @click="form.tipo_cliente = opt.value"
                  >
                    <i :class="opt.icon" class="lm-card-icon"></i>
                    <span>{{ t(opt.label, opt.en) }}</span>
                  </button>
                </div>

                <Transition name="slide-up">
                  <div v-if="form.tipo_cliente === 'otro'" class="lm-otro-wrap">
                    <input
                      v-model="form.tipo_cliente_otro"
                      type="text"
                      class="lm-input lm-input--full"
                      :placeholder="t('Cuéntanos un poco más sobre ti…', 'Tell us a bit more about yourself…')"
                    />
                  </div>
                </Transition>

                <div class="lm-field-label">{{ t('¿Cuándo quieres recibir respuesta?', 'When would you like to hear back?') }}</div>
                <div class="lm-pills">
                  <button
                    v-for="opt in tiempoOpts"
                    :key="opt.value"
                    type="button"
                    class="lm-pill"
                    :class="{ selected: form.tiempo_respuesta === opt.value }"
                    @click="form.tiempo_respuesta = opt.value"
                  >{{ opt.label }}</button>
                </div>

                <div class="lm-field-label">{{ t('¿Cuál es tu objetivo principal?', 'What is your main goal?') }}</div>
                <div class="lm-pills">
                  <button
                    v-for="opt in objetivoOpts"
                    :key="opt.value"
                    type="button"
                    class="lm-pill"
                    :class="{ selected: form.objetivo === opt.value }"
                    @click="form.objetivo = opt.value"
                  >{{ opt.label }}</button>
                </div>

                <div class="lm-field-label">{{ t('¿Presupuesto mensual aproximado?', 'Approximate monthly budget?') }}</div>
                <div class="lm-pills">
                  <button
                    v-for="opt in presupuestoOpts"
                    :key="opt.value"
                    type="button"
                    class="lm-pill"
                    :class="{ selected: form.presupuesto === opt.value }"
                    @click="form.presupuesto = opt.value"
                  >{{ opt.label }}</button>
                </div>

                <!-- Missing fields hint -->
                <Transition name="slide-up">
                  <div v-if="!step2Complete" class="lm-step2-missing">
                    <div class="lm-step2-missing-title">
                      <i class="fa-solid fa-circle-exclamation"></i>
                      <template v-if="enIngles">{{ step2Missing.length }} {{ step2Missing.length === 1 ? 'question' : 'questions' }} left to answer:</template>
                      <template v-else>Faltan {{ step2Missing.length }} {{ step2Missing.length === 1 ? 'pregunta' : 'preguntas' }} por responder:</template>
                    </div>
                    <ul class="lm-step2-missing-list">
                      <li v-for="m in step2Missing" :key="m">{{ m }}</li>
                    </ul>
                  </div>
                </Transition>

                <div v-if="errorMsg" class="lm-error">
                  <i class="fa-solid fa-triangle-exclamation"></i> {{ errorMsg }}
                </div>

                <div class="lm-btn-row">
                  <button class="lm-btn-ghost" @click="step = 1">
                    <i class="fa-solid fa-arrow-left"></i> {{ t('Volver', 'Back') }}
                  </button>
                  <button
                    class="lm-btn-primary"
                    @click="handleSubmit"
                    :disabled="loading || !step2Complete"
                    :title="step2Complete ? '' : t('Responde todas las preguntas para continuar', 'Answer every question to continue')"
                  >
                    <span v-if="!loading">{{ t('Enviar solicitud', 'Send request') }} <i class="fa-solid fa-paper-plane"></i></span>
                    <span v-else><i class="fa-solid fa-circle-notch fa-spin"></i> {{ t('Enviando…', 'Sending…') }}</span>
                  </button>
                </div>
              </div>
            </Transition>

            <!-- ── STEP 3: SUCCESS ── -->
            <Transition name="slide-up" mode="out-in">
              <div v-if="step === 3" key="s3" class="lm-body lm-success">
                <i class="fa-solid fa-circle-check lm-success-icon"></i>
                <h2 class="lm-title lm-title--success"><template v-if="enIngles">ALL<br>SET!</template><template v-else>¡TODO<br>LISTO!</template></h2>
                <template v-if="!wasDisqualified">
                  <p class="lm-subtitle lm-subtitle--success">
                    <template v-if="enIngles">Your profile qualifies for a strategy call with Andersson.<br>
                    Book your slot now!</template>
                    <template v-else>Tu perfil califica para una llamada estratégica con Andersson.<br>
                    ¡Agenda tu espacio ahora!</template>
                  </p>
                  <button class="lm-btn-primary" @click="goToAgenda">
                    {{ t('Agenda tu llamada', 'Book your call') }} <i class="fa-solid fa-calendar-check"></i>
                  </button>
                  <button class="lm-btn-ghost lm-btn--sm" @click="forceClose">{{ t('Ahora no', 'Not now') }}</button>
                </template>
                <template v-else>
                  <p class="lm-subtitle lm-subtitle--success">
                    <template v-if="enIngles">We've received your information.<br>
                    Thanks for your interest in our services!</template>
                    <template v-else>Hemos recibido tu información.<br>
                    ¡Gracias por tu interés en nuestros servicios!</template>
                  </p>
                  <button class="lm-btn-ghost" @click="forceClose">{{ t('Cerrar', 'Close') }}</button>
                </template>
              </div>
            </Transition>

          </div><!-- /lm-card -->
        </div><!-- /lm-card-wrapper -->
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { gsap } from 'gsap'
import { useRouter } from 'vue-router'
import { useLeadModal } from '@/composables/useLeadModal'
import { t, enIngles } from '@/composables/useIdioma'

const router = useRouter()

const { isOpen, startStep2, closeModal } = useLeadModal()

const cardEl          = ref<HTMLElement | null>(null)
const step            = ref(1)
const loading         = ref(false)
const sendingContact  = ref(false)
const step1Error      = ref('')
const errorMsg        = ref('')
const showConfirm     = ref(false)
const wasDisqualified = ref(false)
const showQualifyGate  = ref(false)
const qualifyInput     = ref('')
const qualifyTapped    = ref(false)
const isMobile         = ref(false)

// ── PHONE ─────────────────────────────────────────────────────
const countryDial  = ref('+593')
const phoneNumber  = ref('')

interface Country { country: string; dial: string; flag: string; name: string; en: string }

const countryCodes: Country[] = [
  { country: 'EC', dial: '+593', flag: '🇪🇨', name: 'Ecuador', en: 'Ecuador' },
  { country: 'CO', dial: '+57',  flag: '🇨🇴', name: 'Colombia', en: 'Colombia' },
  { country: 'VE', dial: '+58',  flag: '🇻🇪', name: 'Venezuela', en: 'Venezuela' },
  { country: 'MX', dial: '+52',  flag: '🇲🇽', name: 'México', en: 'Mexico' },
  { country: 'US', dial: '+1',   flag: '🇺🇸', name: 'EE.UU.', en: 'USA' },
  { country: 'CA', dial: '+1',   flag: '🇨🇦', name: 'Canadá', en: 'Canada' },
  { country: 'ES', dial: '+34',  flag: '🇪🇸', name: 'España', en: 'Spain' },
  { country: 'AR', dial: '+54',  flag: '🇦🇷', name: 'Argentina', en: 'Argentina' },
  { country: 'CL', dial: '+56',  flag: '🇨🇱', name: 'Chile', en: 'Chile' },
  { country: 'PE', dial: '+51',  flag: '🇵🇪', name: 'Perú', en: 'Peru' },
  { country: 'PA', dial: '+507', flag: '🇵🇦', name: 'Panamá', en: 'Panama' },
  { country: 'CR', dial: '+506', flag: '🇨🇷', name: 'Costa Rica', en: 'Costa Rica' },
  { country: 'GT', dial: '+502', flag: '🇬🇹', name: 'Guatemala', en: 'Guatemala' },
  { country: 'DO', dial: '+1',   flag: '🇩🇴', name: 'R. Dominicana', en: 'Dominican Rep.' },
  { country: 'BO', dial: '+591', flag: '🇧🇴', name: 'Bolivia', en: 'Bolivia' },
  { country: 'PY', dial: '+595', flag: '🇵🇾', name: 'Paraguay', en: 'Paraguay' },
  { country: 'UY', dial: '+598', flag: '🇺🇾', name: 'Uruguay', en: 'Uruguay' },
  { country: 'PR', dial: '+1',   flag: '🇵🇷', name: 'Puerto Rico', en: 'Puerto Rico' },
]

const selectedCountry = computed(() =>
  countryCodes.find(c => c.dial === countryDial.value) ?? countryCodes[0]
)

const fullPhone = computed(() => {
  // Strip leading zero from local number (international convention)
  // Ecuador: 0995254965 + +593 → +593995254965 (not +5930995254965)
  const local = phoneNumber.value.replace(/^0+/, '')
  return `${countryDial.value}${local}`
})

async function detectCountry() {
  try {
    const res  = await fetch('https://ipapi.co/json/')
    const data = await res.json()
    const match = countryCodes.find(c => c.country === data.country_code)
    if (match) countryDial.value = match.dial
  } catch {
    // keep default Ecuador
  }
}

// ── SMART PHONE PARSER ────────────────────────────────────────
// If user types/pastes a full number like "+593 995254965" or "00593995254965",
// auto-detect the country code, update the selector, and keep only the local number.
function parseFullPhone(raw: string) {
  // Normalize: remove spaces, dashes, dots, parentheses
  let normalized = raw.replace(/[\s\-().]/g, '')

  // Handle "00..." international prefix → convert to "+"
  if (normalized.startsWith('00')) normalized = '+' + normalized.slice(2)

  if (!normalized.startsWith('+')) return // not a full international number, leave as-is

  // Sort dial codes longest-first to avoid "+1" matching before "+1809"
  const sorted = [...countryCodes].sort((a, b) => b.dial.length - a.dial.length)
  const match = sorted.find(c => normalized.startsWith(c.dial))

  if (!match) return // unknown country code, leave as-is

  const localRaw = normalized.slice(match.dial.length)
  const local = localRaw.replace(/^0+/, '') // strip leading zero

  countryDial.value = match.dial
  phoneNumber.value = local
}

watch(phoneNumber, (val) => {
  // Only attempt parse if input looks like a full international number
  const clean = val.replace(/[\s\-().]/g, '')
  if (clean.startsWith('+') || clean.startsWith('00')) {
    parseFullPhone(val)
  }
})

// ── FORM DATA ─────────────────────────────────────────────────
const form = ref({
  nombre: '',
  apellido: '',
  correo: '',
  tiempo_respuesta: '',
  tipo_cliente: '',
  tipo_cliente_otro: '',
  objetivo: '',
  presupuesto: '',
})

const hasData = computed(() =>
  form.value.nombre || form.value.apellido || form.value.correo ||
  phoneNumber.value || form.value.tipo_cliente || form.value.objetivo || form.value.presupuesto
)

const qualifyExpectedPhrase = computed(() =>
  `${t('Estoy interesado,', "I'm interested,")} ${form.value.nombre}`
)

const qualifyPhraseMatch = computed(() => {
  if (isMobile.value) return qualifyTapped.value
  return qualifyInput.value.trim().toLowerCase() === qualifyExpectedPhrase.value.trim().toLowerCase()
})

// ── STEP 2 VALIDATION ─────────────────────────────────────────
const step2Missing = computed(() => {
  const missing: string[] = []
  if (!form.value.tipo_cliente) missing.push(t('¿Cómo te describes?', 'How would you describe yourself?'))
  if (form.value.tipo_cliente === 'otro' && !form.value.tipo_cliente_otro.trim()) missing.push(t('Cuéntanos un poco más sobre ti', 'Tell us a bit more about yourself'))
  if (!form.value.tiempo_respuesta) missing.push(t('¿Cuándo quieres recibir respuesta?', 'When would you like to hear back?'))
  if (!form.value.objetivo) missing.push(t('¿Cuál es tu objetivo principal?', 'What is your main goal?'))
  if (!form.value.presupuesto) missing.push(t('¿Presupuesto mensual aproximado?', 'Approximate monthly budget?'))
  return missing
})
const step2Complete = computed(() => step2Missing.value.length === 0)

// ── OPTIONS ───────────────────────────────────────────────────
const tiempoOpts = [
  { value: 'inmediato',    label: 'Lo antes posible', en: 'As soon as possible' },
  { value: '1_2_dias',     label: 'En 1-2 días',      en: 'In 1-2 days' },
  { value: 'esta_semana',  label: 'Esta semana',      en: 'This week' },
  { value: 'sin_urgencia', label: 'Sin urgencia',     en: 'No rush' },
]

const tipoOpts = [
  { value: 'marca',       label: 'Marca establecida',    en: 'Established brand',  icon: 'fa-solid fa-building-columns' },
  { value: 'agencia',     label: 'Agencia de marketing', en: 'Marketing agency',   icon: 'fa-solid fa-bullhorn' },
  { value: 'emprendedor', label: 'Emprendedor',           en: 'Entrepreneur',       icon: 'fa-solid fa-seedling' },
  { value: 'otro',        label: 'Otro',                  en: 'Other',              icon: 'fa-solid fa-user' },
]

const objetivoOpts = [
  { value: 'ventas',          label: 'Más ventas',       en: 'More sales' },
  { value: 'awareness',       label: 'Brand awareness',  en: 'Brand awareness' },
  { value: 'lanzamiento',     label: 'Lanzamiento',      en: 'Product launch' },
  { value: 'posicionamiento', label: 'Posicionamiento',  en: 'Positioning' },
]

const presupuestoOpts = [
  { value: 'menos_1000', label: 'Menos de $1,000/mes', en: 'Under $1,000/month' },
  { value: '1000_3000',  label: '$1,000 – $3,000/mes', en: '$1,000 – $3,000/month' },
  { value: 'mas_3000',   label: 'Más de $3,000/mes',   en: 'Over $3,000/month' },
]

// ── CLOSE LOGIC ───────────────────────────────────────────────
function tryClose() {
  if (step.value === 3) { forceClose(); return }
  if (hasData.value) { showConfirm.value = true } else { forceClose() }
}

function forceClose() {
  showConfirm.value = false
  closeModal()
}

// ── SCORE ─────────────────────────────────────────────────────
// Disqualify if presupuesto = menos_1000 (below our $1,000/month minimum)
function calcScore(): { score: number; pipeline: string; tag: string; disqualified: boolean; disqualify_reason: string } {
  const p  = form.value.presupuesto
  const tr = form.value.tiempo_respuesta

  if (p === 'menos_1000') {
    return {
      score: 0,
      pipeline: 'Descalificado',
      tag: 'mk-descalificado',
      disqualified: true,
      disqualify_reason: 'Presupuesto menor a $1,000/mes — por debajo del mínimo de servicios',
    }
  }

  let score = 0
  if (p === 'mas_3000')      score += 40
  else if (p === '1000_3000') score += 25

  const tc = form.value.tipo_cliente
  if (tc === 'marca')            score += 20
  else if (tc === 'agencia')     score += 15
  else if (tc === 'emprendedor') score += 10

  if (tr === 'inmediato')        score += 20
  else if (tr === '1_2_dias')    score += 15
  else if (tr === 'esta_semana') score += 10
  // sin_urgencia = 0 pts (but not disqualified unless combined with menos_500)

  let pipeline = 'Nurture'
  let tag = 'mk-lead-frio'
  if (score >= 60)      { pipeline = 'Ventas Activas'; tag = 'mk-lead-caliente' }
  else if (score >= 35) { pipeline = 'Seguimiento';    tag = 'mk-lead-tibio' }

  return { score, pipeline, tag, disqualified: false, disqualify_reason: '' }
}

// ── NAVIGATE TO AGENDA ───────────────────────────────────────
function goToAgenda() {
  const params = new URLSearchParams({
    firstName: form.value.nombre,
    lastName:  form.value.apellido,
    email:     form.value.correo,
    phone:     fullPhone.value,
  })
  forceClose()
  router.push(`/agendar?${params.toString()}`)
}

// ── STEP 1 → fire webhook contact ────────────────────────────
async function goToStep2() {
  step1Error.value = ''
  const f = form.value
  if (!f.nombre || !f.apellido || !f.correo || !phoneNumber.value) {
    step1Error.value = t('Por favor completa todos los campos.', 'Please fill in all the fields.')
    return
  }
  sendingContact.value = true
  try {
    await axios.post(
      import.meta.env.VITE_GHL_WEBHOOK_CONTACT as string,
      {
        firstName:  f.nombre,
        lastName:   f.apellido,
        email:      f.correo,
        phone:      fullPhone.value,
        source:     'Media Kit 2026 — Step 1',
        page_url:   window.location.href,
        timestamp:  new Date().toISOString(),
      }
    )
  } catch {
    // Non-blocking: proceed even if webhook fails
  } finally {
    sendingContact.value = false
  }
  // Mark contact as given so /precios page skips the gate
  localStorage.setItem('mk_contact_given', JSON.stringify({
    nombre:   form.value.nombre,
    apellido: form.value.apellido,
    correo:   form.value.correo,
    telefono: fullPhone.value,
  }))
  isMobile.value = window.innerWidth < 768
  qualifyInput.value = ''
  qualifyTapped.value = false
  showQualifyGate.value = true
}

function acceptQualifyGate() {
  showQualifyGate.value = false
  step.value = 2
}

function goToPrecios() {
  forceClose()
  router.push('/precios')
}

// ── STEP 2 → fire webhook opportunity ────────────────────────
async function handleSubmit() {
  errorMsg.value = ''
  loading.value = true
  const { score, pipeline, tag, disqualified, disqualify_reason } = calcScore()
  wasDisqualified.value = disqualified
  const tipo = form.value.tipo_cliente === 'otro' && form.value.tipo_cliente_otro
    ? `otro: ${form.value.tipo_cliente_otro}`
    : form.value.tipo_cliente
  try {
    await axios.post(
      import.meta.env.VITE_GHL_WEBHOOK_OPPORTUNITY as string,
      {
        // ── Identificación del contacto (para buscar en GHL) ──
        firstName:            form.value.nombre,
        lastName:             form.value.apellido,
        email:                form.value.correo,
        phone:                fullPhone.value,

        // ── Datos de calificación ──────────────────────────────
        tipo_cliente:         tipo,
        objetivo:             form.value.objetivo,
        presupuesto:          form.value.presupuesto,
        tiempo_respuesta:     form.value.tiempo_respuesta,

        // ── Datos de oportunidad para GHL ─────────────────────
        opportunityName:      `${form.value.nombre} ${form.value.apellido} — Media Kit ${new Date().toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: '2-digit' })}`,
        pipelineName:         pipeline,          // "Ventas Activas" | "Seguimiento" | "Nurture"
        pipelineStage:        pipeline === 'Ventas Activas' ? 'Nuevo Lead Caliente'
                            : pipeline === 'Seguimiento'    ? 'Nuevo Lead Tibio'
                            :                                 'Lead Frío',
        opportunityStatus:    'open',
        monetaryValue:        form.value.presupuesto === 'mas_3000'    ? 3000
                            : form.value.presupuesto === '1000_3000'  ? 1000
                            :                                            0,

        // ── Tags y scoring ────────────────────────────────────
        tags:                 [tag, 'media-kit-2026', `presupuesto-${form.value.presupuesto}`],
        qualification_score:  score,
        disqualified,
        disqualify_reason,

        // ── Nota resumen para el contacto en GHL ─────────────
        lead_summary: [
          `📋 LEAD MEDIA KIT 2026`,
          `Tipo de cliente: ${tipo}`,
          `Objetivo: ${form.value.objetivo || 'No especificado'}`,
          `Presupuesto: ${form.value.presupuesto}`,
          `Urgencia: ${form.value.tiempo_respuesta}`,
          `Score de calificación: ${score}/100`,
          `Estado: ${disqualified ? '❌ Descalificado — ' + disqualify_reason : '✅ Calificado — ' + pipeline}`,
          `Fuente: Media Kit Web — ${window.location.href}`,
          `Fecha: ${new Date().toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })}`,
        ].join('\n'),

        // ── Metadata ─────────────────────────────────────────
        source:               'Media Kit 2026 — Andersson y Moni',
        page_url:             window.location.href,
        timestamp:            new Date().toISOString(),
      }
    )
    step.value = 3
  } catch {
    errorMsg.value = t('Hubo un problema al enviar. Por favor intenta de nuevo.', 'Something went wrong while sending. Please try again.')
  } finally {
    loading.value = false
  }
}

// ── RESET ─────────────────────────────────────────────────────
function resetForm() {
  step.value = 1
  step1Error.value = ''
  errorMsg.value = ''
  showConfirm.value = false
  showQualifyGate.value = false
  qualifyInput.value = ''
  qualifyTapped.value = false
  phoneNumber.value = ''
  Object.assign(form.value, {
    nombre: '', apellido: '', correo: '',
    tiempo_respuesta: '', tipo_cliente: '', tipo_cliente_otro: '',
    objetivo: '', presupuesto: '',
  })
}

watch(isOpen, (val) => {
  if (val) {
    resetForm()      // reset step/flags first
    detectCountry()

    // Pre-fill from localStorage if available
    try {
      const stored = localStorage.getItem('mk_contact_given')
      if (stored) {
        const data = JSON.parse(stored)
        if (data.nombre)   form.value.nombre   = data.nombre
        if (data.apellido) form.value.apellido = data.apellido
        if (data.correo)   form.value.correo   = data.correo
        if (data.telefono) parseFullPhone(data.telefono)
      }
    } catch { /* keep blank */ }

    // Jump to step 2 if triggered from /precios CTA
    if (startStep2.value) {
      showQualifyGate.value = false
      step.value = 2
      startStep2.value = false
    }

    setTimeout(() => {
      if (cardEl.value) {
        gsap.fromTo(cardEl.value,
          { scale: 0.92, opacity: 0, y: 30 },
          { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }
        )
      }
    }, 10)
  }
})

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (showConfirm.value) { showConfirm.value = false; return }
    tryClose()
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<style lang="scss" scoped>
.lm-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(8,8,8,0.88);
  backdrop-filter: blur(20px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

// ── CONFIRM OVERLAY ───────────────────────────────────────────
.lm-confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 2100;
  background: rgba(8,8,8,0.55);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.lm-confirm {
  background: #161616;
  border: 1px solid rgba(245,242,237,0.1);
  border-radius: 12px;
  padding: clamp(28px, 5vw, 44px);
  max-width: 400px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
  box-shadow: 0 32px 80px rgba(0,0,0,0.6);
}

.lm-confirm-icon {
  font-size: 2.5rem;
  color: #c9a84c;
  margin-bottom: 4px;
}

.lm-confirm-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(1.83rem, 4vw, 2.28rem);
  color: #f5f2ed;
  margin: 0;
  line-height: 1;
}

.lm-confirm-sub {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.28rem;
  color: rgba(245,242,237,0.5);
  margin: 0 0 8px;
}

.lm-confirm-btns {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

.lm-btn-danger {
  background: #c8392b;
  border: 1px solid #c8392b;
  border-radius: 6px;
  color: #f5f2ed;
  font-family: 'DM Sans', sans-serif;
  font-size: 1.23rem;
  font-weight: 700;
  padding: 12px 24px;
  cursor: pointer;
  transition: all 0.2s;
  &:hover { background: #a82d22; border-color: #a82d22; }
}

// ── CARD WRAPPER ──────────────────────────────────────────────
.lm-card-wrapper {
  position: relative;
  width: 100%;
  max-width: 540px;
  margin-top: 20px;
}

.lm-close {
  position: absolute;
  top: -18px;
  right: -18px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #1a1a1a;
  border: 1px solid rgba(245,242,237,0.15);
  color: rgba(245,242,237,0.6);
  font-size: 1.23rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s;
  z-index: 10;
  box-shadow: 0 4px 16px rgba(0,0,0,0.4);
  &:hover {
    background: rgba(200,57,43,0.2);
    border-color: rgba(200,57,43,0.5);
    color: #f5f2ed;
    transform: rotate(90deg);
  }
}

.lm-card {
  background: #111;
  border: 1px solid rgba(245,242,237,0.08);
  border-radius: 12px;
  padding: clamp(32px, 5vw, 52px);
  width: 100%;
  max-height: 85vh;
  overflow-y: auto;
  box-sizing: border-box;
  scrollbar-width: thin;
  scrollbar-color: rgba(245,242,237,0.1) transparent;
  transition: filter 0.3s ease;

  &.blurred {
    filter: blur(4px);
    pointer-events: none;
  }
}

// ── STEPS ─────────────────────────────────────────────────────
.lm-steps {
  display: flex;
  align-items: center;
  margin-top: 8px;
  margin-bottom: 36px;
}

.lm-step {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid rgba(245,242,237,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'DM Sans', sans-serif;
  font-size: 1.19rem;
  font-weight: 700;
  color: rgba(245,242,237,0.3);
  transition: all 0.3s;
  flex-shrink: 0;
  &.active { border-color: #c8392b; color: #f5f2ed; background: rgba(200,57,43,0.15); }
  &.done   { border-color: #c8392b; background: #c8392b; color: #f5f2ed; }
}

.lm-step-line {
  flex: 1;
  height: 2px;
  background: rgba(245,242,237,0.1);
  transition: background 0.3s;
  &.done { background: #c8392b; }
}

// ── BODY ──────────────────────────────────────────────────────
.lm-body { display: flex; flex-direction: column; }

.lm-eyebrow {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.14rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: #c9a84c;
  margin-bottom: 10px;
}

.lm-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(2.28rem, 5vw, 3rem);
  line-height: 0.95;
  color: #f5f2ed;
  margin: 0 0 8px;
  &--success { text-align: center; }
}

.lm-subtitle {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.23rem;
  color: rgba(245,242,237,0.5);
  margin: 0 0 24px;
  &--success { text-align: center; line-height: 1.6; }
}

// ── GRID + INPUTS ─────────────────────────────────────────────
.lm-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 20px;
  @media (max-width: 480px) { grid-template-columns: 1fr; }
}

.lm-input {
  background: #0d0d0d;
  border: 1px solid rgba(245,242,237,0.1);
  border-radius: 6px;
  padding: 13px 16px;
  color: #f5f2ed;
  font-family: 'DM Sans', sans-serif;
  font-size: 1.3rem;
  width: 100%;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.2s;
  &:focus { border-color: #c9a84c; }
  &::placeholder { color: rgba(245,242,237,0.28); }
  &--full { grid-column: 1 / -1; }
}

// ── PHONE FIELD ───────────────────────────────────────────────
.lm-phone-wrap {
  display: flex;
  align-items: center;
  background: #0d0d0d;
  border: 1px solid rgba(245,242,237,0.1);
  border-radius: 6px;
  overflow: hidden;
  transition: border-color 0.2s;
  position: relative;
  grid-column: 1 / -1;

  &:focus-within { border-color: #c9a84c; }
}

.lm-phone-flag {
  font-size: 1.47rem;
  padding: 0 0 0 14px;
  flex-shrink: 0;
  pointer-events: none;
  line-height: 1;
}

.lm-phone-select {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
  z-index: 2;
  width: 100px;
}

.lm-phone-dial {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.29rem;
  font-weight: 600;
  color: rgba(245,242,237,0.55);
  padding: 0 4px 0 6px;
  flex-shrink: 0;
  pointer-events: none;
  user-select: none;
}

.lm-phone-input {
  flex: 1;
  background: transparent;
  border: none;
  border-left: 1px solid rgba(245,242,237,0.08);
  color: #f5f2ed;
  font-family: 'DM Sans', sans-serif;
  font-size: 1.3rem;
  padding: 13px 16px;
  outline: none;
  margin-left: 4px;
  &::placeholder { color: rgba(245,242,237,0.28); }
}

// ── FIELD LABEL ───────────────────────────────────────────────
.lm-field-label {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.14rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(245,242,237,0.45);
  margin-bottom: 10px;
  margin-top: 4px;
}

// ── PILLS ─────────────────────────────────────────────────────
.lm-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
}

.lm-pill {
  padding: 8px 18px;
  border-radius: 100px;
  border: 1px solid rgba(245,242,237,0.15);
  background: transparent;
  color: rgba(245,242,237,0.65);
  font-family: 'DM Sans', sans-serif;
  font-size: 1.23rem;
  cursor: pointer;
  transition: all 0.2s;
  &:hover { border-color: rgba(245,242,237,0.4); color: #f5f2ed; }
  &.selected { background: #c8392b; border-color: #c8392b; color: #f5f2ed; }
}

// ── CARDS ─────────────────────────────────────────────────────
.lm-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
  @media (max-width: 400px) { grid-template-columns: 1fr; }
}

.lm-card-opt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 12px;
  border: 1px solid rgba(245,242,237,0.1);
  border-radius: 8px;
  background: rgba(245,242,237,0.02);
  color: rgba(245,242,237,0.6);
  font-family: 'DM Sans', sans-serif;
  font-size: 1.23rem;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
  &:hover { border-color: rgba(245,242,237,0.3); color: #f5f2ed; }
  &.selected {
    border-color: #c8392b;
    background: rgba(200,57,43,0.12);
    color: #f5f2ed;
    .lm-card-icon { color: #c9a84c; }
  }
}

.lm-card-icon {
  font-size: 1.66rem;
  color: rgba(201,168,76,0.6);
  transition: color 0.2s;
}

.lm-otro-wrap { margin-bottom: 20px; }

// ── ERROR ─────────────────────────────────────────────────────
.lm-error {
  background: rgba(200,57,43,0.1);
  border: 1px solid rgba(200,57,43,0.3);
  border-radius: 6px;
  padding: 12px 16px;
  color: #e87a6e;
  font-family: 'DM Sans', sans-serif;
  font-size: 1.23rem;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

// ── STEP 2 MISSING FIELDS ─────────────────────────────────────
.lm-step2-missing {
  background: rgba(201,168,76,0.07);
  border: 1px solid rgba(201,168,76,0.25);
  border-radius: 8px;
  padding: 14px 16px;
  margin-bottom: 16px;
}

.lm-step2-missing-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.23rem;
  font-weight: 700;
  color: #c9a84c;
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 8px;
  i { font-size: 1.23rem; }
}

.lm-step2-missing-list {
  margin: 0;
  padding: 0 0 0 20px;
  list-style: disc;
  li {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.19rem;
    color: rgba(201,168,76,0.8);
    line-height: 1.8;
  }
}

// ── BUTTONS ───────────────────────────────────────────────────
.lm-btn-primary {
  width: 100%;
  background: #c8392b;
  border: 2px solid #c8392b;
  border-radius: 6px;
  color: #f5f2ed;
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(1.53rem, 2.5vw, 1.75rem);
  letter-spacing: 0.06em;
  padding: 20px;
  cursor: pointer;
  transition: all 0.25s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 8px;
  &:hover:not(:disabled) { background: transparent; color: #c8392b; }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
  &.lm-btn--lg { padding: 22px; font-size: clamp(1.6rem, 2.8vw, 1.83rem); }
}

.lm-btn-ghost {
  background: transparent;
  border: 1px solid rgba(245,242,237,0.15);
  border-radius: 6px;
  color: rgba(245,242,237,0.55);
  font-family: 'DM Sans', sans-serif;
  font-size: 1.28rem;
  padding: 14px 22px;
  cursor: pointer;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  &:hover { border-color: rgba(245,242,237,0.4); color: #f5f2ed; }
  &.lm-btn--sm { font-size: 1.19rem; padding: 9px 18px; margin-top: 8px; }
}

.lm-btn-row {
  display: flex;
  gap: 12px;
  margin-top: 8px;
  .lm-btn-primary { flex: 1; }
}

// ── SUCCESS ───────────────────────────────────────────────────
.lm-success {
  align-items: center;
  text-align: center;
  padding: 16px 0;
}

.lm-success-icon {
  font-size: clamp(3rem, 8vw, 4.5rem);
  color: #c9a84c;
  margin-bottom: 16px;
}

// ── QUALIFY GATE ──────────────────────────────────────────────
.lm-qualify {
  align-items: flex-start;
  gap: 4px;
}

.lm-qualify-icon {
  font-size: 2.8rem;
  color: #c9a84c;
  margin-bottom: 8px;
}

.lm-title--qualify {
  color: #f5f2ed;
  margin-bottom: 12px;
}

.lm-qualify-intro {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.28rem;
  color: rgba(245,242,237,0.6);
  line-height: 1.6;
  margin: 0 0 24px;
}

.lm-qualify-requirements {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-bottom: 28px;
  border: 1px solid rgba(245,242,237,0.1);
  border-radius: 10px;
  overflow: hidden;
}

.lm-qualify-req {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 18px 20px;
  border-bottom: 1px solid rgba(245,242,237,0.07);
  background: rgba(245,242,237,0.02);
  &:last-child { border-bottom: none; }

  &--warning {
    background: rgba(200,57,43,0.06);
    border-left: 3px solid #c8392b;
  }
}

.lm-qualify-req-icon {
  font-size: 1.53rem;
  color: #c9a84c;
  margin-top: 3px;
  flex-shrink: 0;
  width: 20px;
  text-align: center;

  .lm-qualify-req--warning & { color: #c8392b; }
}

.lm-qualify-req-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.33rem;
  font-weight: 600;
  color: #f5f2ed;
  margin-bottom: 4px;

  strong {
    color: #c9a84c;
    font-size: 1.38rem;
  }

  .lm-qualify-req--warning & strong { color: #e87a6e; }
}

.lm-qualify-req-sub {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.19rem;
  color: rgba(245,242,237,0.45);
  line-height: 1.55;

  em { color: rgba(245,242,237,0.35); font-style: italic; }
}

.lm-qualify-confirm {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}

.lm-qualify-confirm-label {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.14rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(245,242,237,0.4);
  display: flex;
  align-items: center;
  gap: 8px;
  i { color: #c9a84c; }
}

.lm-qualify-phrase {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.33rem;
  color: rgba(245,242,237,0.55);
  background: rgba(245,242,237,0.04);
  border: 1px dashed rgba(245,242,237,0.12);
  border-radius: 6px;
  padding: 12px 16px;
  letter-spacing: 0.01em;

  strong { color: #c9a84c; font-weight: 700; }
}

.lm-qualify-input-wrap {
  position: relative;
}

.lm-qualify-input {
  background: #0d0d0d;
  border: 1px solid rgba(245,242,237,0.15) !important;
  border-radius: 6px;
  padding: 14px 44px 14px 16px !important;
  font-size: 1.33rem !important;
  transition: border-color 0.25s, box-shadow 0.25s;

  &--ok {
    border-color: #2ecc71 !important;
    box-shadow: 0 0 0 2px rgba(46,204,113,0.12);
  }

  &--err {
    border-color: rgba(200,57,43,0.5) !important;
  }
}

.lm-qualify-check {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #2ecc71;
  font-size: 1.38rem;
}

.lm-qualify-hint {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.14rem;
  color: rgba(245,242,237,0.28);
  margin: 0;

  kbd {
    font-family: monospace;
    background: rgba(245,242,237,0.08);
    border: 1px solid rgba(245,242,237,0.15);
    border-radius: 3px;
    padding: 1px 5px;
    font-size: 1.09rem;
    color: rgba(245,242,237,0.45);
  }
}

.lm-qualify-tap-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 16px 18px;
  background: rgba(245,242,237,0.03);
  border: 2px solid rgba(245,242,237,0.12);
  border-radius: 10px;
  color: rgba(245,242,237,0.6);
  font-family: 'DM Sans', sans-serif;
  font-size: 1.33rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s;
  line-height: 1.4;

  i {
    font-size: 1.56rem;
    flex-shrink: 0;
    color: rgba(245,242,237,0.3);
    transition: color 0.2s;
  }

  &--active {
    border-color: #2ecc71;
    background: rgba(46,204,113,0.06);
    color: #f5f2ed;

    i { color: #2ecc71; }
  }
}

.lm-qualify-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0 16px;

  &::before, &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: rgba(245,242,237,0.07);
  }

  span {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.14rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(245,242,237,0.25);
    white-space: nowrap;
  }
}

.lm-qualify-curious {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: rgba(245,242,237,0.02);
  border: 1px solid rgba(245,242,237,0.06);
  border-radius: 10px;
}

.lm-qualify-curious-text {
  font-family: 'DM Sans', sans-serif;
  font-size: 1.23rem;
  color: rgba(245,242,237,0.4);
  text-align: center;
  margin: 0;
  line-height: 1.5;
}

.lm-btn-ghost.lm-btn--sm { align-self: center; }

// ── TRANSITIONS ───────────────────────────────────────────────
.modal-fade-enter-active, .modal-fade-leave-active { transition: opacity 0.3s ease; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; }

.slide-up-enter-active, .slide-up-leave-active { transition: all 0.28s ease; }
.slide-up-enter-from { opacity: 0; transform: translateY(18px); }
.slide-up-leave-to   { opacity: 0; transform: translateY(-12px); }
</style>
