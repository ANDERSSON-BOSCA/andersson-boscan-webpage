/**
 * Traducciones al inglés de los textos que viven en la configuración
 * (catálogo, respuestas del chat, datos compartidos). La llave es el texto
 * en español TAL CUAL aparece en el archivo de origen; tx() de
 * src/composables/useIdioma.ts las busca aquí. Lo que no esté, sale en español.
 */
import { EN_CAMPANA } from './en-campana'
import { EN_PRECIOS } from './en-precios'
import { EN_MK } from './en-mk'

export const EN: Record<string, string> = { ...EN_MK, ...EN_PRECIOS, ...EN_CAMPANA }
