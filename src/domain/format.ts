import { nowMs } from './clock'

/** Converts speed from m/s to km/h and formats with unit. */
export function formatSpeed(speedMs: number | null | undefined): string {
  if (speedMs == null || Number.isNaN(speedMs)) return '—'
  const kmh = Math.round(speedMs * 3.6)
  return `${kmh} km/h`
}

/** Formats ETA ISO string nicely. */
export function formatEta(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/** Formats timestamp ISO string for table and drawer display. */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

/** Formats elapsed time relative to the reference clock. */
export function formatTimeAgo(iso: string | null | undefined, refMs = nowMs()): string {
  if (!iso) return '—'
  const targetMs = new Date(iso).getTime()
  if (Number.isNaN(targetMs)) return '—'

  const diffMs = Math.max(0, refMs - targetMs)
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)

  if (diffSec < 60) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) {
    const remMin = diffMin % 60
    return remMin > 0 ? `${diffHour}h ${remMin}m ago` : `${diffHour}h ago`
  }
  return `${Math.floor(diffHour / 24)}d ago`
}

export function formatWeight(kg: number | null | undefined): string {
  if (kg == null || Number.isNaN(kg)) return '—'
  return `${kg.toLocaleString()} kg`
}

/**
 * Is the trip expected to arrive past its promised delivery window?
 * Uses epoch timestamps to handle mixed timezones (+05:30 vs UTC 'Z') accurately.
 */
export function isLate(
  etaIso: string | null | undefined,
  windowEnd: string | null | undefined,
): boolean {
  if (!etaIso || !windowEnd) return false
  const etaTime = new Date(etaIso).getTime()
  const endTime = new Date(windowEnd).getTime()
  if (Number.isNaN(etaTime) || Number.isNaN(endTime)) return false
  return etaTime > endTime
}

