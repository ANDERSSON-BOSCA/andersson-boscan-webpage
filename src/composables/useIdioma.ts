/**
 * Idioma del sitio (español / inglés).
 *
 * - Se elige con el selector ES | EN (portada grande; en las demás páginas,
 *   el botón flotante de App.vue).
 * - Se recuerda en localStorage y se puede forzar con ?lang=en / ?lang=es
 *   (así se comparte un enlace en inglés). No hay rutas /en/ porque
 *   vercel.json enumera las rutas de la SPA.
 * - forzarEspanol (router) sirve para una página que deba ir solo en español;
 *   hoy ninguna lo usa: desde el 8-dic-2026 el media kit también va en inglés.
 *
 * Uso en un componente:
 *   import { t, tx, enIngles } from '@/composables/useIdioma'
 *   {{ t('Quiero periodismo', 'I want journalism') }}
 *   {{ tx(item.nombre) }}   // texto que viene de src/config: busca en src/config/en.ts
 */
import { ref, computed } from 'vue'
import { EN } from '@/config/en'

export type Idioma = 'es' | 'en'

const KEY = 'bym_idioma'

function inicial(): Idioma {
  if (typeof window === 'undefined') return 'es'
  const q = new URLSearchParams(window.location.search).get('lang')
  if (q === 'en' || q === 'es') {
    try { localStorage.setItem(KEY, q) } catch { /* modo privado */ }
    return q
  }
  try {
    const s = localStorage.getItem(KEY)
    if (s === 'en' || s === 'es') return s
  } catch { /* modo privado */ }
  return 'es'
}

/** Lo que eligió la persona. */
export const idiomaElegido = ref<Idioma>(inicial())
/** true en páginas que siempre van en español (media kit). */
export const forzarEspanol = ref(false)

/** Idioma con el que se pinta la página actual. */
export const idioma = computed<Idioma>(() => (forzarEspanol.value ? 'es' : idiomaElegido.value))
export const enIngles = computed(() => idioma.value === 'en')

export function setIdioma(l: Idioma) {
  idiomaElegido.value = l
  try { localStorage.setItem(KEY, l) } catch { /* modo privado */ }
  if (typeof window !== 'undefined') {
    document.documentElement.lang = l
    // Deja la URL compartible en el idioma elegido
    const url = new URL(window.location.href)
    if (l === 'en') url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
  }
}

/** Texto en línea: t('Hola', 'Hello'). */
export function t(es: string, en: string): string {
  return idioma.value === 'en' ? en : es
}

/** Texto que viene de la configuración (catálogo, respuestas): busca su traducción en src/config/en.ts. */
export function tx(es: string | undefined | null): string {
  if (es == null) return ''
  if (idioma.value !== 'en') return es
  return EN[es] ?? es
}

/** Enlace al sitio de investigaciones en el idioma actual. */
export function rutaPeriodismo(): string {
  return idioma.value === 'en' ? '/periodismo/en/' : '/periodismo/'
}

/** Formato de números y fechas según el idioma. */
export function locale(): string {
  return idioma.value === 'en' ? 'en-US' : 'es-EC'
}
