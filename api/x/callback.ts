// GET /api/x/callback?code&state → guarda la cuenta y devuelve su enlace de 1 año.
import { llaveCuenta, type VReq, type VRes } from '../tiktok/_lib.js'
import { pedirToken, PERMITIDAS, REDIRECT, xColl } from './_lib.js'

export default async function handler(req: VReq, res: VRes) {
  res.setHeader('Cache-Control', 'no-store')
  const cookie = String(req.headers.cookie ?? '').match(/(?:^|;\s*)x_pkce=([^;]+)/)?.[1] ?? ''
  const [state, verifier] = cookie.split('.')
  if (req.query?.error) return res.status(400).json({ error: `X: ${req.query.error}` })
  if (!state || state !== req.query?.state || !verifier) return res.status(400).json({ error: 'Sesión vencida: abre de nuevo /api/x/conectar' })
  try {
    const t = await pedirToken({ grant_type: 'authorization_code', code: String(req.query?.code ?? ''), redirect_uri: REDIRECT, code_verifier: verifier })
    const r = await fetch('https://api.x.com/2/users/me', { headers: { Authorization: `Bearer ${t.access_token}` } })
    const me = (await r.json().catch(() => ({}))) as { data?: { id: string; username: string } }
    if (!me.data) return res.status(502).json({ error: `X no devolvió la cuenta (${r.status})` })
    if (!PERMITIDAS.includes(me.data.username.toLowerCase())) return res.status(403).json({ error: `@${me.data.username} no está permitida` })
    await (await xColl()).updateOne({ user_id: me.data.id }, { $set: { user_id: me.data.id, username: me.data.username, ...t } }, { upsert: true })
    const { llave, vence } = llaveCuenta(`x:${me.data.id}`)
    res.setHeader('Set-Cookie', 'x_pkce=; Path=/api/x; Max-Age=0')
    return res.status(200).json({ success: true, cuenta: `@${me.data.username}`, enlace: `https://boscanymoni.com/api/x/access-token?id=${me.data.id}&llave=${llave}`, vence: new Date(vence).toISOString() })
  } catch (e) {
    return res.status(502).json({ error: (e as Error).message })
  }
}
