// GET /api/x/access-token?id=<user_id>&llave=<llave> → { access_token } vigente (dura 2 h; pedir uno nuevo cada vez).
// ?renovar=1 con Authorization: Bearer <TIKTOK_API_SECRET> fuerza la renovación (para probarla).
import { authorized, llaveValida, type VReq, type VRes } from '../tiktok/_lib.js'
import { tokenX } from './_lib.js'

export default async function handler(req: VReq, res: VRes) {
  res.setHeader('Cache-Control', 'no-store')
  const id = String(req.query?.id ?? '')
  const conSesion = authorized(req)
  if (!id || !(conSesion || llaveValida(`x:${id}`, String(req.query?.llave ?? '')))) return res.status(401).json({ error: 'No autorizado' })
  try {
    return res.status(200).json({ success: true, access_token: await tokenX(id, conSesion && !!req.query?.renovar) })
  } catch (e) {
    return res.status(502).json({ error: (e as Error).message })
  }
}
