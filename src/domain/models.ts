import type { DispatchTrip, Consignment } from '../data/dispatch'
import type { VehicleTelematics } from '../data/telematics'
import type { PromiseRecord } from '../data/promises'

export type { DispatchTrip, Consignment, VehicleTelematics, PromiseRecord }

/** A GPS ping older than this is no longer "live". (5 minutes) */
export const STALE_AFTER_MS = 5 * 60 * 1000

/** The vocabulary the BOARD speaks. */
export const TRIP_STATUSES = [
  'assigned',
  'started',
  'at_pickup',
  'loaded',
  'in_transit',
  'at_drop',
  'delivered',
  'cancelled',
  'on_hold',
] as const

export type TripStatus = (typeof TRIP_STATUSES)[number]

export type GpsFreshness = 'live' | 'stale' | 'missing'

export type AttentionSeverity = 'critical' | 'warning' | 'info'

export interface AttentionReason {
  type: 'late' | 'stale_gps' | 'missing_gps' | 'disagreement' | 'on_hold'
  title: string
  detail: string
  severity: AttentionSeverity
}

/** The truthful, reconciled representation of a trip rendered across the ops board. */
export interface ReconciledTrip {
  tripId: string
  vehicleId: string
  orderRef: string
  driverName: string
  driverPhone: string
  route: { from: string; to: string }
  /** Derived authoritative status */
  status: TripStatus | string
  rawDispatchStatus: string
  etaIso: string
  telematics: VehicleTelematics | null
  consignment: Consignment | null
  promise: PromiseRecord | null
  gpsFreshness: GpsFreshness
  pingAgeMs: number | null
  speedKmh: number | null
  isLate: boolean
  delayMinutes: number | null
  disagreement: string | null
  attentionReasons: AttentionReason[]
  needsAttention: boolean
}

