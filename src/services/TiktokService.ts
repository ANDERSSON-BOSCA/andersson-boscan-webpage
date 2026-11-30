import APIBase from './httpBase'

export interface TiktokAccount {
  open_id: string;
  handle?: string;
  union_id?: string;
  avatar_url?: string;
  display_name?: string;
  username?: string;
  connected?: boolean;
  access_expires_at?: number;
  refresh_expires_at?: number;
}

class TiktokService extends APIBase {
  public async getAccounts(): Promise<TiktokAccount[]> {
    const response = await this.get<{ success: boolean; data: TiktokAccount[] }>('tiktok/accounts')
    return response.data.data
  }

  // Solo manda el code: el client_secret vive en el backend (el repo es público).
  public async exchangeToken(code: string, redirectUri: string, handle?: string): Promise<any> {
    const response = await this.post<any>('tiktok/token', {
      code,
      redirect_uri: redirectUri,
      handle
    })
    return response.data
  }

  // Token fresco (24 h) para copiar; exige la sesión firmada que da el login.
  public async getAccessToken(openId: string): Promise<string> {
    const key = localStorage.getItem('tiktok_panel_key') ?? ''
    const response = await this.get<{ access_token: string }>(
      `tiktok/access-token?open_id=${encodeURIComponent(openId)}`,
      { Authorization: `Bearer ${key}` },
    )
    return response.data.access_token
  }

  // Enlace de 1 año: cada vez que se abre devuelve un token fresco de esa cuenta.
  public async getEnlace(openId: string): Promise<{ enlace: string; vence: number }> {
    const key = localStorage.getItem('tiktok_panel_key') ?? ''
    const response = await this.get<{ enlace: string; vence: number }>(
      `tiktok/access-token?open_id=${encodeURIComponent(openId)}&enlace=1`,
      { Authorization: `Bearer ${key}` },
    )
    return response.data
  }

  public async deleteAccount(openId: string): Promise<void> {
    await this.delete(`tiktok/accounts/${openId}`)
  }
}

export const tiktokService = new TiktokService()
