import type {
  DispatchTrip,
  VehicleTelematics,
  PromiseRecord,
  ReconciledTrip,
  GpsFreshness,
  AttentionReason,
} from './models'
import { STALE_AFTER_MS } from './models'
import { getLatestPromisesMap } from '../data/promises'
import { nowMs } from './clock'
import { isLate, formatTime, formatEta, formatTimeAgo } from './format'

/**
 * Reconciles the three independent feeds (Dispatch, Telematics, Customer Promises)
 * into a single truthful fleet board representation.
 *
 * Precedence Rules:
 *   1. Dispatch `cancelled` always wins.
 *   2. If Customer Promise (current highest revision) is DELIVERED, status is `delivered`.
 *   3. Otherwise, Dispatch status is the authority.
 *
 * Telematics Truth:
 *   - GPS older than STALE_AFTER_MS (5 min) is classified as `stale`, not `stopped`.
 *   - Speeds for stale or missing telematics are not displayed as live movement.
 */
export function reconcile(
  trips: DispatchTrip[],
  vehicles: VehicleTelematics[],
  promises: PromiseRecord[],
  currentTimeMs: number = nowMs(),
): ReconciledTrip[] {
  const promisesMap = getLatestPromisesMap(promises)
  const telematicsMap = new Map<string, VehicleTelematics>()
  for (const v of vehicles) {
    telematicsMap.set(v.assetId, v)
  }

  return trips.map((t): ReconciledTrip => {
    const telematics = telematicsMap.get(t.vehicleId) ?? null
    const promise = promisesMap.get(t.orderRef) ?? null

    // 1. Evaluate GPS freshness & live speed
    let gpsFreshness: GpsFreshness = 'missing'
    let pingAgeMs: number | null = null
    let speedKmh: number | null = null

    if (telematics?.lastPing?.at) {
      const pingTime = new Date(telematics.lastPing.at).getTime()
      if (!Number.isNaN(pingTime)) {
        pingAgeMs = Math.max(0, currentTimeMs - pingTime)
        if (pingAgeMs > STALE_AFTER_MS) {
          gpsFreshness = 'stale'
          speedKmh = null // Never present stale ping as live movement
        } else {
          gpsFreshness = 'live'
          speedKmh = Math.round(telematics.speedMs * 3.6)
        }
      }
    }

    // 2. Authoritative Status Derivation
    let derivedStatus: string = t.status
    let disagreement: string | null = null

    const rawDispatch = (t.status || '').toLowerCase()
    const promiseState = (promise?.state || '').toUpperCase()

    if (rawDispatch === 'cancelled') {
      derivedStatus = 'cancelled'
      if (promise && promiseState !== 'CANCELLED' && promiseState !== 'DELIVERED') {
        disagreement = `Trip cancelled in dispatch, but customer promise is still '${promise.state}' (rev ${promise.revision})`
      }
    } else if (promiseState === 'DELIVERED') {
      derivedStatus = 'delivered'
      if (rawDispatch !== 'delivered') {
        const deliveredTimeStr = promise?.deliveredAt ? ` at ${formatTime(promise.deliveredAt)}` : ''
        disagreement = `Customer confirmed Delivered${deliveredTimeStr}, while dispatch still shows '${t.status}'`
      }
    } else {
      derivedStatus = t.status
    }

    // 3. Late Delivery Evaluation (only for active, incomplete trips)
    const isClosed = derivedStatus === 'delivered' || derivedStatus === 'cancelled'
    const tripIsLate = !isClosed && !!promise?.windowEnd && isLate(t.etaIso, promise.windowEnd)

    let delayMinutes: number | null = null
    if (tripIsLate && promise?.windowEnd) {
      const etaTime = new Date(t.etaIso).getTime()
      const endTime = new Date(promise.windowEnd).getTime()
      delayMinutes = Math.max(1, Math.round((etaTime - endTime) / 60_000))
    }

    // 4. Compute Attention Items
    const attentionReasons: AttentionReason[] = []

    if (tripIsLate && promise?.windowEnd) {
      attentionReasons.push({
        type: 'late',
        title: 'Late Delivery Risk',
        detail: `ETA (${formatEta(t.etaIso)}) is ~${delayMinutes}m past promised window end (${formatEta(promise.windowEnd)})`,
        severity: 'critical',
      })
    }

    if (disagreement) {
      attentionReasons.push({
        type: 'disagreement',
        title: 'Feed Status Conflict',
        detail: disagreement,
        severity: derivedStatus === 'delivered' ? 'warning' : 'critical',
      })
    }

    if (derivedStatus === 'on_hold') {
      attentionReasons.push({
        type: 'on_hold',
        title: 'Trip On Hold',
        detail: 'Consignment is held up by dispatch / operations',
        severity: 'warning',
      })
    }

    const isActiveTrip =
      derivedStatus === 'in_transit' ||
      derivedStatus === 'started' ||
      derivedStatus === 'loaded' ||
      derivedStatus === 'at_drop'

    if (isActiveTrip) {
      if (gpsFreshness === 'stale' && telematics?.lastPing?.at) {
        attentionReasons.push({
          type: 'stale_gps',
          title: 'Stale GPS Radio',
          detail: `Last ping was ${formatTimeAgo(telematics.lastPing.at, currentTimeMs)} (${formatTime(telematics.lastPing.at)})`,
          severity: 'warning',
        })
      } else if (gpsFreshness === 'missing') {
        attentionReasons.push({
          type: 'missing_gps',
          title: 'No Telematics Signal',
          detail: `Vehicle ${t.vehicleId} has no active telematics stream`,
          severity: 'warning',
        })
      }
    }

    return {
      tripId: t.tripId,
      vehicleId: t.vehicleId,
      orderRef: t.orderRef,
      driverName: t.driver?.name ?? 'Unknown',
      driverPhone: t.driver?.phone ?? '',
      route: t.route,
      status: derivedStatus,
      rawDispatchStatus: t.status,
      etaIso: t.etaIso,
      telematics,
      consignment: t.consignment ?? null,
      promise,
      gpsFreshness,
      pingAgeMs,
      speedKmh,
      isLate: tripIsLate,
      delayMinutes,
      disagreement,
      attentionReasons,
      needsAttention: attentionReasons.length > 0,
    }
  })
}

