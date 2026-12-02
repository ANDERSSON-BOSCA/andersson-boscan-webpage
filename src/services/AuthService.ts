import APIBase from './httpBase'

/**
 * Login del panel interno. El correo y la contraseña se validan SOLO en el
 * servidor (api/tiktok/sesion, contra PANEL_ACCESO_HASH), que entrega una
 * sesión firmada `<vence>.<hmac>` de 30 días. Esa sesión abre /metricas,
 * /mcp, /integraciones y las APIs que hay detrás.
 */
const CLAVES = ['access_token', 'tiktok_panel_key']

export function sesion(): string {
  const s = localStorage.getItem('access_token') ?? ''
  return Number(s.split('.')[0]) > Date.now() ? s : ''
}

export function cerrarSesion() {
  for (const k of CLAVES) localStorage.removeItem(k)
  for (const k of Object.keys(localStorage)) if (k.startsWith('metricas:')) localStorage.removeItem(k) // copia local de MetricasView
}

class AuthService extends APIBase {
  public async login(email: string, password: string): Promise<void> {
    const r = await this.post<{ clave: string }>('tiktok/sesion', { email: email.trim(), password })
    for (const k of CLAVES) localStorage.setItem(k, r.data.clave)
  }
}

export const authService = new AuthService()
