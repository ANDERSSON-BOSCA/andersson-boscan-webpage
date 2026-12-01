// X (Twitter) por OAuth 2.0: las apps nuevas ya no tienen OAuth 1.0a, y su token dura 2 horas.
// Aquí se guarda el refresh_token (rota en cada uso) y se renueva solo; Andersson usa el enlace de 1 año.
import { MongoClient, type Collection } from 'mongodb'
import { createHash, randomBytes } from 'node:crypto'

export const REDIRECT = 'https://boscanymoni.com/api/x/callback'
export const SCOPES = 'tweet.read tweet.write users.read media.write offline.access'
export const PERMITIDAS = ['boscanymoni', 'anderssonboscan'] // solo estas cuentas se pueden conectar

export interface XDoc {
  user_id: string
  username: string
  access_token: string
  refresh_token: string
  expires_at: number // epoch ms
  updated_at: number
}

export async function xColl(): Promise<Collection<XDoc>> {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI no está configurado en Vercel')
  const g = globalThis as unknown as { __tiktokMongo?: Promise<MongoClient> } // mismo cliente que TikTok
  if (!g.__tiktokMongo) g.__tiktokMongo = new MongoClient(uri).connect()
  return (await g.__tiktokMongo).db('andersson').collection<XDoc>('x_accounts')
}

export function pkce() {
  const verifier = randomBytes(32).toString('base64url')
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url'), state: randomBytes(16).toString('hex') }
}

export async function pedirToken(params: Record<string, string>) {
  const id = process.env.X_CLIENT_ID ?? ''
  const secret = process.env.X_CLIENT_SECRET ?? ''
  if (!id || !secret) throw new Error('X_CLIENT_ID / X_CLIENT_SECRET no configurados en Vercel')
  const r = await fetch('https://api.x.com/2/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}` },
    body: new URLSearchParams(params).toString(),
  })
  const d = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string; error_description?: string }
  if (!r.ok || !d.access_token || !d.refresh_token) throw new Error(`X OAuth ${r.status}: ${d.error ?? ''} ${d.error_description ?? ''}`.trim())
  const now = Date.now()
  return { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: now + (d.expires_in ?? 7200) * 1000, updated_at: now }
}

// Token vigente de la cuenta; lo renueva si vence en menos de 5 minutos (o si forzar).
export async function tokenX(userId: string, forzar = false): Promise<string> {
  const col = await xColl()
  const doc = await col.findOne({ user_id: userId })
  if (!doc) throw new Error('Esa cuenta de X no está conectada')
  if (!forzar && doc.expires_at - 300_000 > Date.now()) return doc.access_token
  try {
    const t = await pedirToken({ grant_type: 'refresh_token', refresh_token: doc.refresh_token })
    await col.updateOne({ user_id: userId, refresh_token: doc.refresh_token }, { $set: t })
    return t.access_token
  } catch (e) {
    // Otra llamada pudo renovarlo al mismo tiempo (el refresh_token rota): usar el que guardó.
    const otra = await col.findOne({ user_id: userId })
    if (otra && otra.refresh_token !== doc.refresh_token && otra.expires_at > Date.now()) return otra.access_token
    throw e
  }
}
