// POST /api/tiktok/sesion  { email, password }
// Valida el acceso del panel EN EL SERVIDOR y entrega una sesión firmada de 30 días
// con la que el panel puede pedir y copiar el token (access-token.ts).
import { parseBody, sesionPanel, type VReq, type VRes } from './_lib.js'

export default async function handler(req: VReq, res: VRes) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const body = parseBody(req.body)
  const clave = sesionPanel(String(body.email ?? ''), String(body.password ?? ''))
  if (!clave) {
    await new Promise((r) => setTimeout(r, 1500)) // frena a quien pruebe a ciegas
    return res.status(401).json({ error: 'Acceso incorrecto' })
  }
  return res.status(200).json({ clave })
}
