// GET /api/tiktok/access-token[?open_id=...]
// Header obligatorio:  Authorization: Bearer <TIKTOK_API_SECRET>
//
// ESTE es el endpoint que usa la automatización: devuelve un access_token
// siempre fresco (lo refresca solo si venció). Sin open_id, usa la única cuenta.
import { authorized, freshAccessToken, llaveCuenta, llaveValida, tiktokColl, type VReq, type VRes } from './_lib.js'

export default async function handler(req: VReq, res: VRes) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Usa GET' })
  let openId = String(req.query?.open_id ?? '').trim()
  const llave = String(req.query?.llave ?? '')
  const conSesion = authorized(req)
  // Sin cabecera vale ?llave= (el enlace de 1 año que da el panel), solo para su cuenta.
  if (!conSesion && !(openId && llave && llaveValida(openId, llave))) return res.status(401).json({ error: 'No autorizado' })

  // ?enlace=1 (solo con sesión del panel o el secreto): crea el enlace de 1 año de esa cuenta.
  if (req.query?.enlace && conSesion) {
    if (!openId) return res.status(400).json({ error: 'Falta open_id' })
    const { llave: nueva, vence } = llaveCuenta(openId)
    const enlace = `https://boscanymoni.com/api/tiktok/access-token?open_id=${encodeURIComponent(openId)}&llave=${nueva}`
    return res.status(200).json({ success: true, enlace, vence })
  }

  try {
    if (!openId) {
      const first = await (await tiktokColl()).findOne({})
      if (!first) return res.status(404).json({ error: 'No hay cuentas vinculadas' })
      openId = first.open_id
    }
    const token = await freshAccessToken(openId)
    return res.status(200).json({ success: true, open_id: openId, access_token: token })
  } catch (e) {
    return res.status(502).json({ error: (e as Error)?.message ?? 'Error al obtener el token' })
  }
}
