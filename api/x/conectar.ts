// GET /api/x/conectar → manda a X para autorizar la cuenta (solo @BoscanyMoni y @AnderssonBoscan quedan guardadas).
import { pkce, REDIRECT, SCOPES } from './_lib.js'
import type { VReq, VRes } from '../tiktok/_lib.js'

export default function handler(_req: VReq, res: VRes) {
  const { verifier, challenge, state } = pkce()
  const q = new URLSearchParams({
    response_type: 'code', client_id: process.env.X_CLIENT_ID ?? '', redirect_uri: REDIRECT, scope: SCOPES,
    state, code_challenge: challenge, code_challenge_method: 'S256',
  })
  res.setHeader('Set-Cookie', `x_pkce=${state}.${verifier}; Path=/api/x; HttpOnly; Secure; SameSite=Lax; Max-Age=600`)
  res.setHeader('Location', `https://x.com/i/oauth2/authorize?${q}`)
  res.setHeader('Cache-Control', 'no-store')
  res.status(302).json({})
}
