import { describe, it, expect } from 'vitest'
import { formatSpeed, isLate, formatTimeAgo, formatWeight } from '../src/domain/format'

describe('Domain Formatting', () => {
  describe('formatSpeed', () => {
    it('converts m/s to km/h correctly', () => {
      expect(formatSpeed(17.0)).toBe('61 km/h')
      expect(formatSpeed(12.5)).toBe('45 km/h')
      expect(formatSpeed(0.0)).toBe('0 km/h')
    })

    it('handles null and undefined gracefully', () => {
      expect(formatSpeed(null)).toBe('—')
      expect(formatSpeed(undefined)).toBe('—')
      expect(formatSpeed(Number.NaN)).toBe('—')
    })
  })

  describe('isLate', () => {
    it('accurately compares UTC Z format with +05:30 offset format', () => {
      // 05:00 UTC = 10:30 IST
      const etaIso = '2026-06-17T05:00:00Z'

      // 08:00 IST (2.5 hours earlier than 10:30 IST) -> isLate = true
      const earlierWindowEnd = '2026-06-17T08:00:00+05:30'
      expect(isLate(etaIso, earlierWindowEnd)).toBe(true)

      // 10:30 IST (on time) -> isLate = false
      const onTimeWindowEnd = '2026-06-17T10:30:00+05:30'
      expect(isLate(etaIso, onTimeWindowEnd)).toBe(false)

      // 11:30 IST (ahead of time) -> isLate = false
      const laterWindowEnd = '2026-06-17T11:30:00+05:30'
      expect(isLate(etaIso, laterWindowEnd)).toBe(false)
    })

    it('returns false for missing arguments', () => {
      expect(isLate(null, '2026-06-17T10:00:00Z')).toBe(false)
      expect(isLate('2026-06-17T10:00:00Z', null)).toBe(false)
    })
  })

  describe('formatTimeAgo', () => {
    const referenceMs = new Date('2026-06-17T09:00:00+05:30').getTime()

    it('formats seconds and minutes correctly', () => {
      expect(formatTimeAgo('2026-06-17T08:59:30+05:30', referenceMs)).toBe('just now')
      expect(formatTimeAgo('2026-06-17T08:45:00+05:30', referenceMs)).toBe('15m ago')
    })

    it('formats hours and minutes correctly', () => {
      expect(formatTimeAgo('2026-06-17T06:30:00+05:30', referenceMs)).toBe('2h 30m ago')
      expect(formatTimeAgo('2026-06-17T07:00:00+05:30', referenceMs)).toBe('2h ago')
    })
  })

  describe('formatWeight', () => {
    it('formats kilograms with thousands separator', () => {
      expect(formatWeight(12400)).toBe('12,400 kg')
      expect(formatWeight(null)).toBe('—')
    })
  })
})
