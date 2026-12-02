// Recibe el beacon de public/visita.js y guarda una página vista anónima.
import { createHash } from 'node:crypto'
import { visitas } from './_visitas.js'

type Req = { method?: string; body?: any; headers: Record<string, string | string[] | undefined> }
type Res = { status(code: number): Res; end(): void }

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|axios/i
const h = (req: Req, k: string) => String([req.headers[k]].flat()[0] ?? '')

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') return res.status(405).end()
  const ua = h(req, 'user-agent')
  let b: { p?: unknown; r?: unknown } = {}
  try {
    b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body ?? {})
  } catch {}
  const p = String(b.p ?? '').slice(0, 200).replace(/index\.html$/, '')
  if (!ua || BOT.test(ua) || !p.startsWith('/') || /^\/(metricas|acceso-eureka|mcp|integraciones)(\/|\?|$)/.test(p)) return res.status(204).end()

  let r = ''
  try {
    r = new URL(String(b.r ?? '')).hostname.replace(/^www\./, '')
  } catch {}
  const ip = h(req, 'x-forwarded-for').split(',')[0].trim()
  const dia = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  // La "sal" es un secreto que ya existe: sin ella el hash de una IP se podría adivinar.
  const v = createHash('sha256').update(`${ip}|${ua}|${dia}|${process.env.MONGODB_URI}`).digest('hex').slice(0, 16)
  let ci = ''
  try {
    ci = decodeURIComponent(h(req, 'x-vercel-ip-city'))
  } catch {}

  try {
    const col = await visitas()
    await col.insertOne({ t: new Date(), p, r, c: h(req, 'x-vercel-ip-country'), ci, d: /Mobi|Android|iPhone|iPad/i.test(ua) ? 'movil' : 'pc', v })
  } catch (e) {
    console.error('visita', e)
  }
  res.status(204).end()
}
