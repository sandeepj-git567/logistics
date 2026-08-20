import { onMounted, onUnmounted } from 'vue'

/**
 * Keeps the board fresh by re-running `load` on a timer.
 * Automatically pauses polling when the tab is in the background to prevent unnecessary
 * network load on upstream telemetry gateways, and resumes immediately when focused.
 */
export function usePollFleet(load: () => Promise<void> | void, intervalMs = 4000) {
  let timer: number | undefined
  let isExecuting = false

  async function executeSafe() {
    if (isExecuting) return
    isExecuting = true
    try {
      await load()
    } finally {
      isExecuting = false
    }
  }

  function startTimer() {
    if (timer !== undefined) clearInterval(timer)
    timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      void executeSafe()
    }, intervalMs)
  }

  function stopTimer() {
    if (timer !== undefined) {
      clearInterval(timer)
      timer = undefined
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      stopTimer()
    } else {
      void executeSafe()
      startTimer()
    }
  }

  onMounted(() => {
    void executeSafe()
    startTimer()
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange)
    }
  })

  onUnmounted(() => {
    stopTimer()
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  })
}

