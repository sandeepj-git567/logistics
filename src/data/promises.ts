import { z } from 'zod'
import { fetchJson } from './http'

const PromiseSchema = z.object({
  order: z.string(),
  revision: z.number(),
  state: z.string(),
  windowStart: z.string(),
  windowEnd: z.string(),
  deliveredAt: z.string().optional(),
})

const PromisesPayloadSchema = z.object({
  source: z.string().optional(),
  note: z.string().optional(),
  promises: z.array(PromiseSchema),
})

export type PromiseRecord = z.infer<typeof PromiseSchema>

export async function getPromises(): Promise<PromiseRecord[]> {
  const raw = await fetchJson<unknown>('promises')
  return PromisesPayloadSchema.parse(raw).promises
}

/** The latest (highest revision) promise for an order, used by the reconcile step. */
export function promiseForOrder(
  promises: PromiseRecord[],
  order: string,
): PromiseRecord | undefined {
  const matching = promises.filter((p) => p.order === order)
  if (matching.length === 0) return undefined
  return matching.reduce((latest, curr) => (curr.revision > latest.revision ? curr : latest))
}

/** Pre-indexes all promises by order reference, keeping only the highest revision. */
export function getLatestPromisesMap(promises: PromiseRecord[]): Map<string, PromiseRecord> {
  const map = new Map<string, PromiseRecord>()
  for (const p of promises) {
    const existing = map.get(p.order)
    if (!existing || p.revision > existing.revision) {
      map.set(p.order, p)
    }
  }
  return map
}

