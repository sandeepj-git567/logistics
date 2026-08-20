import { defineStore } from 'pinia'
import type { ReconciledTrip } from '../domain/models'

export type FeedStatusState = 'ok' | 'error' | 'loading' | 'idle'

export interface FeedHealth {
  dispatch: FeedStatusState
  telematics: FeedStatusState
  promises: FeedStatusState
}

interface State {
  rows: ReconciledTrip[]
  selectedTripId: string | null
  isLoading: boolean
  lastLoadedAt: Date | null
  feedHealth: FeedHealth
  feedErrors: {
    dispatch?: string
    telematics?: string
    promises?: string
  }
  attentionFilter: 'all' | 'late' | 'stale_gps' | 'disagreement' | 'on_hold'
}

export const useFleetStore = defineStore('fleet', {
  state: (): State => ({
    rows: [],
    selectedTripId: null,
    isLoading: true,
    lastLoadedAt: null,
    feedHealth: {
      dispatch: 'idle',
      telematics: 'idle',
      promises: 'idle',
    },
    feedErrors: {},
    attentionFilter: 'all',
  }),
  getters: {
    // Immutable sort: earliest ETA first using epoch milliseconds
    sortedRows(state): ReconciledTrip[] {
      return [...state.rows].sort((a, b) => {
        const timeA = new Date(a.etaIso).getTime() || 0
        const timeB = new Date(b.etaIso).getTime() || 0
        return timeA - timeB
      })
    },
    selected(state): ReconciledTrip | null {
      return state.rows.find((r) => r.tripId === state.selectedTripId) ?? null
    },
    attentionTrips(state): ReconciledTrip[] {
      return state.rows.filter((r) => r.needsAttention)
    },
    filteredAttentionTrips(state): ReconciledTrip[] {
      if (state.attentionFilter === 'all') {
        return state.rows.filter((r) => r.needsAttention)
      }
      if (state.attentionFilter === 'stale_gps') {
        return state.rows.filter((r) =>
          r.attentionReasons.some(
            (reason) => reason.type === 'stale_gps' || reason.type === 'missing_gps',
          ),
        )
      }
      return state.rows.filter((r) =>
        r.attentionReasons.some((reason) => reason.type === state.attentionFilter),
      )
    },

    attentionCounts(state) {
      let late = 0
      let staleGps = 0
      let disagreement = 0
      let onHold = 0

      for (const trip of state.rows) {
        for (const reason of trip.attentionReasons) {
          if (reason.type === 'late') late++
          else if (reason.type === 'stale_gps' || reason.type === 'missing_gps') staleGps++
          else if (reason.type === 'disagreement') disagreement++
          else if (reason.type === 'on_hold') onHold++
        }
      }

      return {
        total: state.rows.filter((r) => r.needsAttention).length,
        late,
        staleGps,
        disagreement,
        onHold,
      }
    },
    hasFeedErrors(state): boolean {
      return (
        state.feedHealth.dispatch === 'error' ||
        state.feedHealth.telematics === 'error' ||
        state.feedHealth.promises === 'error'
      )
    },
  },
  actions: {
    setRows(rows: ReconciledTrip[]) {
      this.rows = rows
      this.lastLoadedAt = new Date()
    },
    select(tripId: string) {
      this.selectedTripId = tripId
    },
    clearSelection() {
      this.selectedTripId = null
    },
    setLoading(loading: boolean) {
      this.isLoading = loading
    },
    setFeedStatus(
      feed: keyof FeedHealth,
      status: FeedStatusState,
      errorMessage?: string,
    ) {
      this.feedHealth[feed] = status
      if (errorMessage) {
        this.feedErrors[feed] = errorMessage
      } else if (status === 'ok') {
        delete this.feedErrors[feed]
      }
    },
    setAttentionFilter(filter: State['attentionFilter']) {
      this.attentionFilter = filter
    },
  },
})

