// Datos del panel /metricas. Solo responde con el código METRICAS_CODIGO
// (variable de Vercel; el repo es público).
import { timingSafeEqual } from 'node:crypto'
import { vercelCache, vercelDiario, visitas } from './_visitas.js'
import { authorized } from './tiktok/_lib.js'

type Req = { method?: string; body?: any; headers: Record<string, string | string[] | undefined> }
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void }

const iguales = (a: string, b: string) => {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}
const TZ = 'America/Guayaquil'
const top = (campo: string, n: number) => [
  { $group: { _id: `$${campo}`, n: { $sum: 1 } } },
  { $sort: { n: -1 } },
  { $limit: n },
]

// ── Vercel Observability: cada petición que sirvió Vercel, con ~30 días de detalle.
// Páginas vistas = respuestas HTML a quien Vercel no marca como bot.
const VERCEL = 'https://api.vercel.com/v2/observability/query?teamId=team_ZB0eFNsqFQo6bL8QgAMAWUHa'
const HUMANOS_HTML = "content_type eq 'text/html; charset=utf-8' and bot_category eq '' and environment eq 'production'"
const DIA = 86_400_000
const FRESCO = 10 * 60_000 // Vercel tarda en consolidar sus números; 10 min de caché no pierde nada

async function vercelConCache(desde: Date, dias: number) {
  const cache = await vercelCache()
  const hit = await cache.findOne({ _id: String(dias) })
  if (hit && Date.now() - hit.t.getTime() < FRESCO) return hit.datos
  const datos = await vercel(desde)
  if (!('error' in datos)) await cache.updateOne({ _id: String(dias) }, { $set: { t: new Date(), datos } }, { upsert: true })
  // Si Vercel falla o se demora, mejor mostrar lo último que se tuvo que un error.
  else if (hit) return hit.datos
  return datos
}

async function vercel(desde: Date) {
  const token = process.env.VERCEL_TOKEN_METRICAS
  if (!token) return { error: 'Falta la variable VERCEL_TOKEN_METRICAS en Vercel.' }
  // Vercel rechaza filtros que empiecen hace más de ~30 días.
  const ini = new Date(Math.max(desde.getTime(), Date.now() - 29 * DIA))
  const q = async (groupBy: string[], limit = 10) => {
    const r = await fetch(VERCEL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scope: { type: 'project', ownerId: 'team_ZB0eFNsqFQo6bL8QgAMAWUHa', projectIds: ['prj_NWLL2FKRCgTM1ENSJknW7cbYY8lO'] },
        metric: 'vercel.request.count',
        aggregation: 'sum',
        groupBy,
        limit,
        filter: HUMANOS_HTML,
        startTime: ini.toISOString(),
        endTime: new Date().toISOString(),
        granularity: { days: 1 },
        bucketTimezone: TZ,
      }),
    })
    const d = (await r.json()) as { data?: Record<string, any>[]; summary?: Record<string, any>[]; error?: { message?: string } }
    if (!r.ok) throw new Error(d.error?.message ?? `Vercel ${r.status}`)
    return d
  }
  const filas = (d: Awaited<ReturnType<typeof q>>, k: string) =>
    (d.summary ?? []).map((x) => ({ _id: String(x[k] ?? ''), n: x.vercel_request_count_sum as number })).filter((x) => x.n > 0)
  try {
    const [total, paginas, paises, fuentes] = await Promise.all([
      q([]),
      q(['request_path'], 25),
      q(['client_ip_country'], 10),
      q(['referrer_hostname'], 16),
    ])
    const porDia = (total.data ?? []).map((x) => ({
      _id: new Date(x.timestamp).toLocaleDateString('en-CA', { timeZone: TZ }),
      visitas: x.vercel_request_count_sum as number,
    }))
    // Vercel borra el detalle a los ~30 días: los totales diarios se guardan en Mongo y se suman a lo viejo.
    const col = await vercelDiario()
    if (porDia.length) await col.bulkWrite(porDia.map((d) => ({ updateOne: { filter: { _id: d._id }, update: { $set: { visitas: d.visitas } }, upsert: true } })))
    const guardados = await col.find({ _id: { $gte: desde.toLocaleDateString('en-CA', { timeZone: TZ }) } }).sort({ _id: 1 }).toArray()
    return {
      vistas: guardados.reduce((s, d) => s + d.visitas, 0),
      porDia: guardados,
      paginas: filas(paginas, 'request_path'),
      paises: filas(paises, 'client_ip_country'),
      fuentes: filas(fuentes, 'referrer_hostname').filter((x) => x._id && !x._id.endsWith('boscanymoni.com')),
    }
  } catch (e) {
    return { error: `Vercel: ${(e as Error).message}` }
  }
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {})
  const real = process.env.METRICAS_CODIGO ?? ''
  // Sesión del panel (login) o el código METRICAS_CODIGO.
  if (!authorized(req) && !(real && iguales(String(body.codigo ?? '').trim(), real))) {
    await new Promise((r) => setTimeout(r, 1500)) // frena a quien pruebe códigos a ciegas
    return res.status(401).json({ error: 'Código incorrecto.' })
  }

  const dias = Math.min(365, Math.max(1, Number(body.dias) || 30))
  const desde = new Date()
  desde.setUTCHours(5, 0, 0, 0) // medianoche en Ecuador (UTC-5)
  if (desde > new Date()) desde.setUTCDate(desde.getUTCDate() - 1)
  desde.setUTCDate(desde.getUTCDate() - (dias - 1))

  // parte: 'vercel' | 'propio' para que el panel pinte cada bloque apenas llega; sin parte, ambos.
  const parte = body.parte
  if (parte === 'vercel') return res.status(200).json({ dias, vercel: await vercelConCache(desde, dias) })
  const col = await visitas()
  const deVercel = parte === 'propio' ? undefined : vercelConCache(desde, dias)
  const [d] = await col
    .aggregate(
      [
        { $match: { t: { $gte: desde } } },
        {
          $facet: {
            total: [{ $group: { _id: '$v', n: { $sum: 1 } } }, { $group: { _id: null, visitas: { $sum: '$n' }, visitantes: { $sum: 1 } } }],
            ahora: [{ $match: { t: { $gte: new Date(Date.now() - 30 * 60_000) } } }, { $group: { _id: '$v' } }, { $count: 'n' }],
            porDia: [
              { $group: { _id: { dia: { $dateToString: { format: '%Y-%m-%d', date: '$t', timezone: TZ } }, v: '$v' }, n: { $sum: 1 } } },
              { $group: { _id: '$_id.dia', visitas: { $sum: '$n' }, visitantes: { $sum: 1 } } },
              { $sort: { _id: 1 } },
            ],
            paginas: top('p', 25),
            fuentes: [{ $match: { r: { $nin: ['', 'boscanymoni.com'] } } }, ...top('r', 15)],
            paises: top('c', 10),
            ciudades: [{ $match: { ci: { $ne: '' } } }, ...top('ci', 10)],
            dispositivos: top('d', 2),
          },
        },
      ],
      { allowDiskUse: true },
    )
    .toArray()

  res.status(200).json({
    dias,
    desde,
    visitas: d.total[0]?.visitas ?? 0,
    visitantes: d.total[0]?.visitantes ?? 0,
    ahora: d.ahora[0]?.n ?? 0,
    porDia: d.porDia,
    paginas: d.paginas,
    fuentes: d.fuentes,
    paises: d.paises,
    ciudades: d.ciudades,
    dispositivos: d.dispositivos,
    ...(deVercel && { vercel: await deVercel }),
  })
}
