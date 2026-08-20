import { z } from 'zod'
import { fetchJson } from './http'

const VehicleSchema = z.object({
  assetId: z.string(),
  speedMs: z.number(),
  headingDeg: z.number().optional(),
  fuelPct: z.number().optional(),
  lastPing: z.object({
    at: z.string(),
    lat: z.number(),
    lng: z.number(),
  }),
})

const TelematicsPayloadSchema = z.object({
  source: z.string().optional(),
  note: z.string().optional(),
  vehicles: z.array(VehicleSchema),
})

export type VehicleTelematics = z.infer<typeof VehicleSchema>

export async function getTelematics(): Promise<VehicleTelematics[]> {
  const raw = await fetchJson<unknown>('telematics')
  return TelematicsPayloadSchema.parse(raw).vehicles
}
