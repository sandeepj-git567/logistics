import { describe, it, expect } from 'vitest'
import { reconcile } from '../src/domain/reconcile'

// This exists only to prove the runner works: `npm test`.
// Add your own tests for the logic you change. The reconcile step in
// src/domain is the obvious place to start — it's a pure function, so you
// can feed it the three inputs and assert the row it should produce
// (status precedence, stale GPS, the right promise revision, missing data).
describe('smoke', () => {
  it('reconcile returns one row per dispatch trip', () => {
    const rows = reconcile(
      [
        {
          tripId: 'T1',
          vehicleId: 'V1',
          orderRef: 'O1',
          driver: { name: 'A', phone: 'x' },
          route: { from: 'X', to: 'Y' },
          status: 'in_transit',
          etaIso: '2026-06-17T05:00:00Z',
          consignment: { description: 'g', weightKg: 1 },
        },
      ],
      [],
      [],
    )
    expect(rows).toHaveLength(1)
    expect(rows[0].tripId).toBe('T1')
  })
})
