import { ref, watch } from 'vue'
import { findAnswer, normalize, AD_ESCALATION_MESSAGE, AD_KNOWLEDGE, type KnowledgeEntry } from '@/config/respuestas'
import { GhlWebhookService } from '@/services/GhlWebhookService'
import { useAdFunnel, trackAdEvent } from '@/composables/useCampana'

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  text: string
  ts: number
  /** El asistente no supo responder: muestra el formulario de escalamiento */
  escalate?: boolean
  /**
   * Versión en inglés de un mensaje armado con datos (el "Listo, …").
   * Los mensajes fijos guardan el español y se traducen al pintarlos con tx().
   */
  en?: string
}

const STORAGE_KEY = 'ad_chat'

const isOpen   = ref(false)
const messages = ref<ChatMessage[]>([])
const escalating = ref(false)
const escalated  = ref(false)
const sending    = ref(false)

try {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw) {
    const d = JSON.parse(raw)
    messages.value = d.messages ?? []
    escalated.value = !!d.escalated
  }
} catch { /* ignore */ }

watch([messages, escalated], () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages: messages.value, escalated: escalated.value })) } catch { /* ignore */ }
}, { deep: true })

const WELCOME = 'Hola. Respondo al instante sobre tarifas, formatos, plataformas, tiempos y pagos. Si algo se sale de eso, lo pasamos a Andersson o Mónica y te contestan por escrito. ¿Qué quieres saber?'

/**
 * Palabras clave en inglés por tema (mismo id que AD_KNOWLEDGE). Las claves de
 * respuestas.ts están en español: sin esto, una pregunta escrita en inglés
 * siempre escalaría a humano. Se usan solo si la búsqueda en español no halla nada.
 */
const EN_KEYWORDS: Record<string, string[]> = {
  precios: ['price', 'pric', 'cost', 'rate', 'how much', 'budget', 'fee', 'usd', 'dollar'],
  reunion: ['meeting', 'meet', 'call', 'zoom', 'schedul', 'book', 'talk'],
  plataformas: ['platform', 'network', 'social', 'tiktok', 'youtube', 'instagram', 'facebook', 'spotify', 'where', 'channel', 'publish'],
  entregables: ['deliverable', 'include', 'production', 'script', 'material', 'assets'],
  revisiones: ['revision', 'change', 'edit', 'approv', 'correct', 'round'],
  tiempos: ['time', 'when', 'how long', 'take', 'deadline', 'week', 'day', 'fast', 'quick', 'date', 'availab', 'slot', 'opening', 'turnaround'],
  pago: ['pay', 'card', 'transfer', 'invoice', 'method', 'paypal', 'charge', 'billing'],
  audiencia: ['audience', 'follower', 'impression', 'reach', 'view', 'people', 'countr', 'age', 'demograph', 'listener'],
  resultados: ['guarantee', 'result', 'sales', 'roi', 'performance'],
  exclusividad: ['exclusiv', 'competitor', 'compet', 'category', 'categories', 'restrict', 'forbid', 'allow', 'gambling', 'betting', 'casino', 'alcohol', 'crypto', 'politic'],
  descuento: ['discount', 'deal', 'promo', 'offer', 'negotiat', 'cheaper'],
  reporte: ['report', 'metric', 'stats', 'statistic', 'analytics'],
}

function findAnswerEn(question: string): KnowledgeEntry | null {
  const q = normalize(question).replace(/[^a-z0-9\s]/g, ' ')
  const words = q.split(/\s+/).filter(Boolean)
  let best: { e: KnowledgeEntry; hits: number } | null = null
  for (const e of AD_KNOWLEDGE) {
    const keys = EN_KEYWORDS[e.id] ?? []
    const hits = keys.filter(k => k.includes(' ') ? q.includes(k) : words.some(w => w.startsWith(k))).length
    if (hits && (!best || hits > best.hits)) best = { e, hits }
  }
  if (!best) return null
  // Igual que en español: una sola coincidencia en una pregunta larga se escala.
  if (best.hits === 1 && words.length > 9) return null
  return best.e
}

export function useAdChat() {
  const funnel = useAdFunnel()

  function open() {
    isOpen.value = true
    if (messages.value.length === 0) {
      messages.value.push({ role: 'assistant', text: WELCOME, ts: Date.now() })
    }
    trackAdEvent('ad_question_opened', { stage: funnel.state.value.stage })
  }
  function close() { isOpen.value = false }
  function toggle() { isOpen.value ? close() : open() }

  function ask(text: string) {
    const q = text.trim()
    if (!q) return
    messages.value.push({ role: 'user', text: q, ts: Date.now() })
    const hit = findAnswer(q) ?? findAnswerEn(q)
    setTimeout(() => {
      if (hit) {
        messages.value.push({ role: 'assistant', text: hit.answer, ts: Date.now() })
        trackAdEvent('ad_question_ai_resolved', { id: hit.id })
        // §8B: la pregunta y su respuesta quedan en el CRM, pero NO se crea
        // tarea humana. Sin correo conocido no hay contacto que actualizar.
        if (funnel.state.value.email) {
          void GhlWebhookService.contact({
            ...funnel.contextSummary(),
            tags: ['pregunta-ia-resuelta'],
            ad_question_status: 'resolved_ai',
            ad_ai_resolved: true,
            ad_human_review_required: false,
            pregunta: q,
            respuesta: hit.answer,
            source: 'Publicidad — pregunta resuelta por IA',
          })
        }
      } else {
        messages.value.push({ role: 'assistant', text: AD_ESCALATION_MESSAGE, ts: Date.now(), escalate: true })
        escalating.value = true
      }
    }, 350)
  }

  async function escalate(data: { first_name: string; company: string; email: string; whatsapp: string; question: string }) {
    sending.value = true
    const transcript = messages.value
      .filter(m => m.role !== 'system')
      .map(m => `${m.role === 'user' ? 'Cliente' : 'Asistente'}: ${m.text}`)
      .join('\n')

    const ctx = funnel.contextSummary()
    // Completar datos del funnel con lo que llega del formulario
    if (!funnel.state.value.first_name) funnel.state.value.first_name = data.first_name
    if (!funnel.state.value.email)      funnel.state.value.email = data.email
    if (!funnel.state.value.brand)      funnel.state.value.brand = data.company
    if (!funnel.state.value.phone && data.whatsapp) funnel.state.value.phone = data.whatsapp
    funnel.saveContact()

    await GhlWebhookService.contact({
      ...ctx,
      firstName: data.first_name || ctx.firstName,
      email: data.email || ctx.email,
      phone: data.whatsapp || ctx.phone,
      empresa: data.company || ctx.empresa,
      tags: ['pregunta-humana-publicidad'],
      ad_question_status: 'pending',
      ad_ai_resolved: false,
      ad_human_review_required: true,
      pregunta: data.question,
      chat_transcript: transcript,
      source: 'Publicidad — Tengo una pregunta',
    })
    await funnel.syncStage('Pregunta pendiente', ['pregunta-humana-publicidad'])
    sending.value = false
    escalating.value = false
    escalated.value = true
    messages.value.push({
      role: 'assistant',
      text: `Listo, ${data.first_name}. Tu pregunta quedó en la cola de Andersson y Mónica. Te respondemos por ${data.whatsapp ? 'WhatsApp o correo' : 'correo'} en el próximo bloque comercial. Puedes seguir armando tu campaña mientras tanto.`,
      en: `Done, ${data.first_name}. Your question is in Andersson and Mónica’s queue. We’ll reply by ${data.whatsapp ? 'WhatsApp or email' : 'email'} in our next sales window. Feel free to keep building your campaign in the meantime.`,
      ts: Date.now(),
    })
    trackAdEvent('ad_question_human_escalated', { priority: ctx.ad_question_priority })
  }

  function clear() {
    messages.value = [{ role: 'assistant', text: WELCOME, ts: Date.now() }]
    escalating.value = false
    escalated.value = false
  }

  const suggestions = AD_KNOWLEDGE.slice(0, 5).map(k => k.question)

  return { isOpen, messages, escalating, escalated, sending, suggestions, open, close, toggle, ask, escalate, clear }
}
