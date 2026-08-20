import { z } from 'zod'
import { fetchJson } from './http'

const ConsignmentSchema = z
  .object({
    description: z.string(),
    weightKg: z.number(),
  })
  .nullable()

const DispatchTripSchema = z.object({
  tripId: z.string(),
  vehicleId: z.string(),
  orderRef: z.string(),
  driver: z.object({ name: z.string(), phone: z.string() }),
  route: z.object({ from: z.string(), to: z.string() }),
  status: z.string(),
  etaIso: z.string(),
  consignment: ConsignmentSchema,
})

const DispatchPayloadSchema = z.object({
  source: z.string().optional(),
  generatedAt: z.string().optional(),
  trips: z.array(DispatchTripSchema),
})

export type DispatchTrip = z.infer<typeof DispatchTripSchema>
export type Consignment = NonNullable<z.infer<typeof ConsignmentSchema>>

export async function getDispatch(): Promise<DispatchTrip[]> {
  const raw = await fetchJson<unknown>('dispatch')
  try {
    return DispatchPayloadSchema.parse(raw).trips
  } catch {
    // Be tolerant of shape drift so the board still shows something.
    return (raw as { trips: DispatchTrip[] }).trips
  }
}
