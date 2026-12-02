// Colección de páginas vistas del sitio (la llena api/visita.ts, la lee api/metricas.ts).
import { MongoClient, type Collection } from 'mongodb'

export interface Visita {
  t: Date
  p: string // ruta
  r: string // dominio de donde vino ('' = directo)
  c: string // país (código ISO)
  ci: string // ciudad
  d: 'movil' | 'pc'
  v: string // visitante anónimo: hash de IP + navegador + día; no se guarda la IP
}

let indice: Promise<unknown> | undefined

export async function visitas(): Promise<Collection<Visita>> {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI no está configurado en Vercel')
  const g = globalThis as unknown as { __tiktokMongo?: Promise<MongoClient> } // mismo cliente que TikTok y X
  if (!g.__tiktokMongo) g.__tiktokMongo = new MongoClient(uri).connect()
  const col = (await g.__tiktokMongo).db('andersson').collection<Visita>('visitas')
  indice ??= col.createIndex({ t: 1 }).catch(() => (indice = undefined))
  return col
}
