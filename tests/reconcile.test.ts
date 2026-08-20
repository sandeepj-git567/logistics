import { describe, it, expect } from 'vitest'
import { reconcile } from '../src/domain/reconcile'
import type { DispatchTrip, VehicleTelematics, PromiseRecord } from '../src/domain/models'

const BASE_TIME_MS = new Date('2026-06-17T03:30:00.000Z').getTime() // 09:00:00 IST

const sampleTrip = (overrides?: Partial<DispatchTrip>): DispatchTrip => ({
  tripId: 'TRIP-1001',
  vehicleId: 'KA01AB1234',
  orderRef: 'ORD-77001',
  driver: { name: 'Ravi Kumar', phone: '+91 90000 11001' },
  route: { from: 'Bengaluru', to: 'Chennai' },
  status: 'in_transit',
  etaIso: '2026-06-17T05:00:00Z', // 10:30 IST
  consignment: { description: 'Auto parts', weightKg: 12400 },
  ...overrides,
})

const sampleVehicle = (overrides?: Partial<VehicleTelematics>): VehicleTelematics => ({
  assetId: 'KA01AB1234',
  speedMs: 17.0, // 61.2 km/h
  headingDeg: 112,
  fuelPct: 64,
  lastPing: {
    at: '2026-06-17T08:59:15+05:30', // 45s before 09:00 IST
    lat: 12.9716,
    lng: 77.5946,
  },
  ...overrides,
})

const samplePromise = (overrides?: Partial<PromiseRecord>): PromiseRecord => ({
  order: 'ORD-77001',
  revision: 1,
  state: 'OUT_FOR_DELIVERY',
  windowStart: '2026-06-17T09:30:00+05:30',
  windowEnd: '2026-06-17T10:30:00+05:30',
  ...overrides,
})

describe('Domain Reconciliation', () => {
  describe('Status Precedence Rules', () => {
    it('Rule 1a: Dispatch cancelled wins over all other feeds', () => {
      const trips = [sampleTrip({ status: 'cancelled' })]
      const vehicles = [sampleVehicle({ speedMs: 20 })] // Moving vehicle
      const promises = [samplePromise({ state: 'OUT_FOR_DELIVERY' })]

      const [result] = reconcile(trips, vehicles, promises, BASE_TIME_MS)

      expect(result.status).toBe('cancelled')
      expect(result.isLate).toBe(false)
      expect(result.disagreement).toContain('Trip cancelled in dispatch')
    })

    it('Rule 1b: Customer current DELIVERED revision overrides dispatch in_transit', () => {
      const trips = [sampleTrip({ status: 'in_transit' })]
      const vehicles = [sampleVehicle()]
      const promises = [
        samplePromise({ revision: 1, state: 'OUT_FOR_DELIVERY' }),
        samplePromise({
          revision: 2,
          state: 'DELIVERED',
          deliveredAt: '2026-06-17T08:45:00+05:30',
        }),
      ]

      const [result] = reconcile(trips, vehicles, promises, BASE_TIME_MS)

      expect(result.status).toBe('delivered')
      expect(result.isLate).toBe(false)
      expect(result.disagreement).toContain('Customer confirmed Delivered')
    })

    it('Rule 1c: Dispatch status is authoritative when no override applies', () => {
      const trips = [sampleTrip({ status: 'on_hold' })]
      const [result] = reconcile(trips, [], [], BASE_TIME_MS)

      expect(result.status).toBe('on_hold')
    })
  })

  describe('Telematics & GPS Staleness Rules', () => {
    it('marks ping within 5 minutes as live with correct km/h speed conversion', () => {
      const trips = [sampleTrip()]
      const vehicles = [
        sampleVehicle({
          speedMs: 17.0, // 17 * 3.6 = 61.2 -> 61 km/h
          lastPing: { at: '2026-06-17T08:58:00+05:30', lat: 12, lng: 77 },
        }),
      ]

      const [result] = reconcile(trips, vehicles, [], BASE_TIME_MS)

      expect(result.gpsFreshness).toBe('live')
      expect(result.speedKmh).toBe(61)
    })

    it('Rule 2: GPS older than 5 minutes is marked stale, and speed is not displayed as live movement', () => {
      const trips = [sampleTrip()]
      const vehicles = [
        sampleVehicle({
          speedMs: 0.0,
          // 2.5 hours before 09:00:00 reference time
          lastPing: { at: '2026-06-17T06:30:00+05:30', lat: 14, lng: 78 },
        }),
      ]

      const [result] = reconcile(trips, vehicles, [], BASE_TIME_MS)

      expect(result.gpsFreshness).toBe('stale')
      expect(result.speedKmh).toBeNull() // Stale radio is not treated as parked 0 km/h
      expect(result.attentionReasons.some((r) => r.type === 'stale_gps')).toBe(true)
    })

    it('handles missing vehicle telematics gracefully', () => {
      const trips = [sampleTrip({ vehicleId: 'UNREGISTERED_VEHICLE' })]
      const [result] = reconcile(trips, [], [], BASE_TIME_MS)

      expect(result.telematics).toBeNull()
      expect(result.gpsFreshness).toBe('missing')
      expect(result.speedKmh).toBeNull()
      expect(result.attentionReasons.some((r) => r.type === 'missing_gps')).toBe(true)
    })
  })

  describe('Customer ETA & Late Detection', () => {
    it('selects highest revision promise and evaluates late correctly with timezone offsets', () => {
      const trips = [
        sampleTrip({
          etaIso: '2026-06-17T05:00:00Z', // 10:30 IST
        }),
      ]
      const promises = [
        samplePromise({
          revision: 1,
          windowEnd: '2026-06-17T08:00:00+05:30', // Old window
        }),
        samplePromise({
          revision: 2,
          windowEnd: '2026-06-17T10:30:00+05:30', // Revised window (matches 10:30 IST)
        }),
      ]

      const [result] = reconcile(trips, [], promises, BASE_TIME_MS)

      expect(result.promise?.revision).toBe(2)
      expect(result.isLate).toBe(false)
    })

    it('flags trip as late when ETA exceeds promised window end', () => {
      const trips = [
        sampleTrip({
          etaIso: '2026-06-17T06:00:00Z', // 11:30 IST
        }),
      ]
      const promises = [
        samplePromise({
          revision: 1,
          windowEnd: '2026-06-17T10:30:00+05:30', // 10:30 IST
        }),
      ]

      const [result] = reconcile(trips, [], promises, BASE_TIME_MS)

      expect(result.isLate).toBe(true)
      expect(result.delayMinutes).toBe(60)
      expect(result.attentionReasons.some((r) => r.type === 'late')).toBe(true)
    })
  })

  describe('Data Boundary Resilience', () => {
    it('handles null consignment without errors', () => {
      const trips = [sampleTrip({ consignment: null })]
      const [result] = reconcile(trips, [], [], BASE_TIME_MS)

      expect(result.consignment).toBeNull()
      expect(result.tripId).toBe('TRIP-1001')
    })
  })
})
