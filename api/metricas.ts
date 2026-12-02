// Datos del panel /metricas. Solo responde con el código METRICAS_CODIGO
// (variable de Vercel; el repo es público).
import { timingSafeEqual } from 'node:crypto'
import { visitas } from './_visitas.js'

type Req = { method?: string; body?: any }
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

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {})
  const real = process.env.METRICAS_CODIGO ?? ''
  if (!real) return res.status(503).json({ error: 'El panel todavía no está configurado.' })
  if (!iguales(String(body.codigo ?? '').trim(), real)) {
    await new Promise((r) => setTimeout(r, 1500)) // frena a quien pruebe códigos a ciegas
    return res.status(401).json({ error: 'Código incorrecto.' })
  }

  const dias = Math.min(365, Math.max(1, Number(body.dias) || 30))
  const desde = new Date()
  desde.setUTCHours(5, 0, 0, 0) // medianoche en Ecuador (UTC-5)
  if (desde > new Date()) desde.setUTCDate(desde.getUTCDate() - 1)
  desde.setUTCDate(desde.getUTCDate() - (dias - 1))

  const col = await visitas()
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
  })
}
