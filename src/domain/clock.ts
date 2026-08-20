// The dataset is frozen to a fixed reference time so that every candidate — and
// every reviewer — sees exactly the same board, regardless of when they run it.
// Treat `now()` as "the current moment" everywhere in the app. Don't reach for
// `Date.now()` or `new Date()` directly for "now"; use this so behaviour stays
// reproducible. (In production this would be the real clock.)
//
// Reference moment: 2026-06-17T09:00:00 India Standard Time (UTC+05:30).
const REFERENCE_NOW_ISO = '2026-06-17T03:30:00.000Z'

export function now(): Date {
  return new Date(REFERENCE_NOW_ISO)
}

export function nowMs(): number {
  return now().getTime()
}
