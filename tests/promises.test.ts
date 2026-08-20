import { describe, it, expect } from 'vitest'
import { promiseForOrder, getLatestPromisesMap, type PromiseRecord } from '../src/data/promises'

const samplePromises: PromiseRecord[] = [
  {
    order: 'ORD-77001',
    revision: 1,
    state: 'OUT_FOR_DELIVERY',
    windowStart: '2026-06-17T07:00:00+05:30',
    windowEnd: '2026-06-17T08:00:00+05:30',
  },
  {
    order: 'ORD-77001',
    revision: 2,
    state: 'OUT_FOR_DELIVERY',
    windowStart: '2026-06-17T09:30:00+05:30',
    windowEnd: '2026-06-17T10:30:00+05:30',
  },
  {
    order: 'ORD-77005',
    revision: 1,
    state: 'OUT_FOR_DELIVERY',
    windowStart: '2026-06-17T08:00:00+05:30',
    windowEnd: '2026-06-17T09:00:00+05:30',
  },
  {
    order: 'ORD-77005',
    revision: 2,
    state: 'DELIVERED',
    deliveredAt: '2026-06-17T08:45:00+05:30',
    windowStart: '2026-06-17T08:00:00+05:30',
    windowEnd: '2026-06-17T09:00:00+05:30',
  },
]

describe('Promises Data Layer', () => {
  it('promiseForOrder returns the highest revision', () => {
    const p1 = promiseForOrder(samplePromises, 'ORD-77001')
    expect(p1?.revision).toBe(2)
    expect(p1?.windowEnd).toBe('2026-06-17T10:30:00+05:30')

    const p5 = promiseForOrder(samplePromises, 'ORD-77005')
    expect(p5?.revision).toBe(2)
    expect(p5?.state).toBe('DELIVERED')
    expect(p5?.deliveredAt).toBe('2026-06-17T08:45:00+05:30')
  })

  it('promiseForOrder returns undefined for unknown order', () => {
    expect(promiseForOrder(samplePromises, 'NON_EXISTENT')).toBeUndefined()
  })

  it('getLatestPromisesMap indexes by order with highest revision only', () => {
    const map = getLatestPromisesMap(samplePromises)
    expect(map.size).toBe(2)
    expect(map.get('ORD-77001')?.revision).toBe(2)
    expect(map.get('ORD-77005')?.state).toBe('DELIVERED')
  })
})
