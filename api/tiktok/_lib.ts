// Núcleo del backend de TikTok (Content Posting API oficial).
//
// Qué resuelve: el panel /integraciones autoriza la cuenta por OAuth; aquí se
// intercambia el `code` por tokens, se GUARDA el refresh_token y se renueva el
// access_token solo cuando hace falta. Así la automatización nunca usa un token
// vencido ni la cookie de sesión del navegador.
//
// Seguridad: el repo es PÚBLICO. client_secret, MONGODB_URI y TIKTOK_API_SECRET
// viven SOLO en variables de entorno de Vercel. El access_token nunca se expone
// a un endpoint abierto: lo entrega access-token.ts tras validar TIKTOK_API_SECRET.
import { MongoClient, type Collection } from 'mongodb'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const OAUTH_URL = 'https://open.tiktokapis.com/v2/oauth/token/'
// user.info.basic da open_id, display_name y avatar; `username` exige el scope
// user.info.profile (no pedido), así que puede venir vacío.
const USERINFO_URL =
  'https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name'
const DB_NAME = 'andersson'
const COLL = 'tiktok_accounts'

export interface TiktokDoc {
  open_id: string
  handle?: string // @usuario elegido en el panel al conectar
  union_id?: string
  display_name?: string
  avatar_url?: string
  access_token: string
  refresh_token: string
  access_expires_at: number // epoch ms
  refresh_expires_at: number // epoch ms
  scope?: string
  updated_at: number
}

// Tipos mínimos del handler de Vercel (sin @vercel/node, igual que el resto de api/).
export interface VReq {
  method?: string
  body?: unknown
  query?: Record<string, string | string[] | undefined>
  headers: Record<string, string | string[] | undefined>
}
export interface VRes {
  status(code: number): VRes
  setHeader(name: string, value: string): void
  json(body: unknown): void
}

// --- Mongo: conexión reutilizada entre invocaciones (patrón serverless) ---
export async function tiktokColl(): Promise<Collection<TiktokDoc>> {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI no está configurado en Vercel')
  const g = globalThis as unknown as { __tiktokMongo?: Promise<MongoClient> }
  if (!g.__tiktokMongo) g.__tiktokMongo = new MongoClient(uri).connect()
  const client = await g.__tiktokMongo
  return client.db(DB_NAME).collection<TiktokDoc>(COLL)
}

// Pura: ¿el token vence dentro de `skewMs`? (auto-verificada en _lib.selfcheck.mjs)
export function isExpired(expiresAt: number, skewMs = 120_000): boolean {
  return Date.now() + skewMs >= expiresAt
}

interface TokenResp {
  access_token: string
  refresh_token: string
  expires_in: number
  refresh_expires_in: number
  open_id: string
  scope?: string
  error?: string
  error_description?: string
}

async function callOAuth(extra: Record<string, string>): Promise<TokenResp> {
  const key = process.env.TIKTOK_CLIENT_KEY ?? ''
  const secret = process.env.TIKTOK_CLIENT_SECRET ?? ''
  if (!key || !secret) throw new Error('TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET no configurados en Vercel')
  const r = await fetch(OAUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: key, client_secret: secret, ...extra }).toString(),
  })
  const d = (await r.json().catch(() => ({}))) as TokenResp
  if (!r.ok || d.error) throw new Error(`TikTok OAuth ${r.status}: ${d.error ?? ''} ${d.error_description ?? ''}`.trim())
  return d
}

// Campos de token+vencimiento a guardar en cada intercambio/refresco.
function tokenFields(t: TokenResp): Partial<TiktokDoc> {
  const now = Date.now()
  return {
    access_token: t.access_token,
    refresh_token: t.refresh_token,
    access_expires_at: now + t.expires_in * 1000,
    refresh_expires_at: now + t.refresh_expires_in * 1000,
    scope: t.scope,
    updated_at: now,
  }
}

async function getUserInfo(accessToken: string): Promise<Partial<TiktokDoc>> {
  try {
    const r = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } })
    const d = (await r.json().catch(() => ({}))) as { data?: { user?: Record<string, string> } }
    const u = d?.data?.user ?? {}
    return { union_id: u.union_id, display_name: u.display_name, avatar_url: u.avatar_url }
  } catch {
    return {}
  }
}

// Intercambia el `code` del OAuth y hace upsert de la cuenta. Devuelve metadata (sin token).
export async function exchangeCode(code: string, redirectUri: string, handle?: string) {
  const t = await callOAuth({ code, grant_type: 'authorization_code', redirect_uri: redirectUri })
  const profile = await getUserInfo(t.access_token)
  const col = await tiktokColl()
  await col.updateOne(
    { open_id: t.open_id },
    { $set: { open_id: t.open_id, ...(handle ? { handle } : {}), ...profile, ...tokenFields(t) } },
    { upsert: true },
  )
  return { open_id: t.open_id, display_name: profile.display_name }
}

// Devuelve un access_token VÁLIDO, refrescándolo con el refresh_token si venció.
export async function freshAccessToken(openId: string): Promise<string> {
  const col = await tiktokColl()
  const acc = await col.findOne({ open_id: openId })
  if (!acc) throw new Error('Cuenta no vinculada')
  if (!isExpired(acc.access_expires_at)) return acc.access_token
  if (isExpired(acc.refresh_expires_at, 0)) {
    throw new Error('refresh_token vencido: reconectar la cuenta en /integraciones')
  }
  const t = await callOAuth({ grant_type: 'refresh_token', refresh_token: acc.refresh_token })
  await col.updateOne({ open_id: openId }, { $set: tokenFields(t) })
  return t.access_token
}

// Guardia del secreto: solo pasa quien manda `Authorization: Bearer <TIKTOK_API_SECRET>`.
const iguales = (x: string, y: string) => {
  const a = Buffer.from(x)
  const b = Buffer.from(y)
  return a.length === b.length && timingSafeEqual(a, b)
}

// Sesión del panel: `<vence>.<hmac>` firmada con TIKTOK_API_SECRET (30 días).
const firma = (vence: string) => createHmac('sha256', process.env.TIKTOK_API_SECRET ?? '').update(`panel:${vence}`).digest('hex')
export function sesionPanel(email: string, password: string): string | null {
  // PANEL_ACCESO_HASH: SHA-256 de `correo:contraseña`, separados por coma si hay varios. Solo servidor.
  const hashes = (process.env.PANEL_ACCESO_HASH ?? '').split(',').map((h) => h.trim()).filter(Boolean)
  const got = createHash('sha256').update(`${email.trim().toLowerCase()}:${password}`).digest('hex')
  if (!process.env.TIKTOK_API_SECRET || !hashes.some((h) => iguales(got, h))) return null
  const vence = String(Date.now() + 30 * 864e5)
  return `${vence}.${firma(vence)}`
}

// Enlace de 1 año por cuenta: `<vence>.<hmac>` atado al open_id. Cambiar TIKTOK_API_SECRET los anula todos.
const firmaCuenta = (openId: string, vence: string) =>
  createHmac('sha256', process.env.TIKTOK_API_SECRET ?? '').update(`cuenta:${openId}:${vence}`).digest('hex')
export function llaveCuenta(openId: string) {
  const vence = String(Date.now() + 365 * 864e5)
  return { llave: `${vence}.${firmaCuenta(openId, vence)}`, vence: Number(vence) }
}
export function llaveValida(openId: string, llave: string): boolean {
  const [vence, mac] = llave.split('.')
  return !!process.env.TIKTOK_API_SECRET && !!mac && Number(vence) > Date.now() && iguales(mac, firmaCuenta(openId, vence))
}

// Vale el secreto de la automatización o una sesión del panel vigente.
export function authorized(req: VReq): boolean {
  const secret = process.env.TIKTOK_API_SECRET ?? ''
  if (!secret) return false
  const raw = req.headers['authorization']
  const got = (Array.isArray(raw) ? raw[0] : raw ?? '').replace(/^Bearer\s+/i, '')
  if (iguales(got, secret)) return true
  const [vence, mac] = got.split('.')
  return !!mac && Number(vence) > Date.now() && iguales(mac, firma(vence))
}

export function parseBody(body: unknown): Record<string, unknown> {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body || '{}')
    } catch {
      return {}
    }
  }
  return (body as Record<string, unknown>) ?? {}
}

// Sube un video a los BORRADORES de la cuenta (inbox). Es lo único que TikTok permite a una app sin
// auditar en cuentas públicas: a la persona le llega una notificación y lo publica desde la app.
export async function enviarBorrador(openId: string, bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const token = await freshAccessToken(openId)
  const api = async (path: string, body: unknown) => {
    const r = await fetch(`https://open.tiktokapis.com/v2/post/publish/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(body),
    })
    const d = (await r.json().catch(() => ({}))) as { data?: any; error?: { code?: string; message?: string } }
    // TikTok manda error.code = "ok" también cuando todo sale bien.
    if (!r.ok || (d.error?.code && d.error.code !== 'ok')) throw new Error(`TikTok: ${d.error?.code ?? r.status} ${d.error?.message ?? ''}`.trim())
    return d.data
  }
  const size = bytes.length
  const chunk = size <= 64e6 ? size : 10_000_000 // un trozo hasta 64 MB; si no, de 10 MB y el último con el resto
  const count = Math.floor(size / chunk)
  const { publish_id, upload_url } = await api('inbox/video/init/', {
    source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunk, total_chunk_count: count },
  })
  for (let i = 0; i < count; i++) {
    const start = i * chunk
    const end = i === count - 1 ? size : start + chunk
    const r = await fetch(upload_url, {
      method: 'PUT',
      headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${start}-${end - 1}/${size}` },
      body: bytes.subarray(start, end),
    })
    if (!r.ok) throw new Error(`TikTok rechazó la subida (${r.status})`)
  }
  for (let i = 0; i < 10; i++) {
    const { status, fail_reason } = await api('status/fetch/', { publish_id })
    if (status === 'SEND_TO_USER_INBOX' || status === 'PUBLISH_COMPLETE') return status
    if (status === 'FAILED') throw new Error(`TikTok no lo aceptó: ${fail_reason}`)
    await new Promise((res) => setTimeout(res, 4000))
  }
  return 'PROCESSING'
}
