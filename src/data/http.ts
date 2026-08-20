const BASE = import.meta.env.BASE_URL
const DEFAULT_TIMEOUT_MS = 6000

function flags(name: string): string[] {
  if (typeof window === 'undefined') return []
  const v = new URLSearchParams(window.location.search).get(name)
  return v ? v.split(',') : []
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    if (signal) {
      signal.addEventListener('abort', () => {
        clearTimeout(timer)
        reject(new Error('Request aborted due to timeout'))
      })
    }
  })
}

/**
 * The "field network". Adds a little latency, and exposes two switches you can flip
 * from the URL to reproduce incidents the ops desk has filed:
 *   ?fail=telematics    -> that feed returns an error (the 10 Jun gateway outage)
 *   ?slow=promises      -> that feed hangs for a long time (the 4 Jun "app froze")
 * You can combine them, e.g. ?fail=promises&slow=telematics
 */
export async function fetchJson<T = unknown>(name: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    await delay(200 + Math.random() * 200, controller.signal)
    if (flags('slow').includes(name)) {
      await delay(60_000, controller.signal)
    }
    if (flags('fail').includes(name)) {
      throw new Error(`[${name}] upstream 503`)
    }

    const res = await fetch(`${BASE}data/${name}.json`, { signal: controller.signal })
    if (!res.ok) throw new Error(`[${name}] HTTP ${res.status}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(timeoutId)
  }
}

