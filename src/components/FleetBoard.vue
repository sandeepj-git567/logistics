<script setup lang="ts">
import { ref } from 'vue'
import { useFleetStore } from '../stores/fleet'
import { getDispatch, type DispatchTrip } from '../data/dispatch'
import { getTelematics, type VehicleTelematics } from '../data/telematics'
import { getPromises, type PromiseRecord } from '../data/promises'
import { reconcile } from '../domain/reconcile'
import { usePollFleet } from '../composables/usePollFleet'
import TripRow from './TripRow.vue'
import TripDetailDrawer from './TripDetailDrawer.vue'
import AttentionPanel from './AttentionPanel.vue'

const store = useFleetStore()
const isRefreshing = ref(false)
const cachedTrips = ref<DispatchTrip[]>([])
const cachedVehicles = ref<VehicleTelematics[]>([])
const cachedPromises = ref<PromiseRecord[]>([])

async function load() {
  isRefreshing.value = true
  store.setFeedStatus('dispatch', 'loading')
  store.setFeedStatus('telematics', 'loading')
  store.setFeedStatus('promises', 'loading')

  const [dispatchResult, telematicsResult, promisesResult] = await Promise.allSettled([
    getDispatch(),
    getTelematics(),
    getPromises(),
  ])

  // Handle Dispatch feed
  let trips = cachedTrips.value
  if (dispatchResult.status === 'fulfilled') {
    trips = dispatchResult.value
    cachedTrips.value = trips
    store.setFeedStatus('dispatch', 'ok')
  } else {
    store.setFeedStatus('dispatch', 'error', dispatchResult.reason?.message || 'Dispatch feed offline')
  }

  // Handle Telematics feed
  let vehicles = cachedVehicles.value
  if (telematicsResult.status === 'fulfilled') {
    vehicles = telematicsResult.value
    cachedVehicles.value = vehicles
    store.setFeedStatus('telematics', 'ok')
  } else {
    store.setFeedStatus('telematics', 'error', telematicsResult.reason?.message || 'Telematics gateway offline')
    if (cachedVehicles.value.length === 0) {
      vehicles = []
    }
  }

  // Handle Customer Promises feed
  let promises = cachedPromises.value
  if (promisesResult.status === 'fulfilled') {
    promises = promisesResult.value
    cachedPromises.value = promises
    store.setFeedStatus('promises', 'ok')
  } else {
    store.setFeedStatus('promises', 'error', promisesResult.reason?.message || 'Customer ETA service unavailable')
    if (cachedPromises.value.length === 0) {
      promises = []
    }
  }

  if (trips.length > 0) {
    store.setRows(reconcile(trips, vehicles, promises))
  }

  store.setLoading(false)
  isRefreshing.value = false
}

usePollFleet(load)
</script>

<template>
  <!-- Feed Health & Global Control Bar -->
  <div class="top-controls">
    <div class="feed-health-bar">
      <span class="feed-health-label">Feed Status:</span>
      <div
        class="feed-chip"
        :class="`feed-chip--${store.feedHealth.dispatch}`"
        :title="store.feedErrors.dispatch"
      >
        <span class="feed-dot"></span>
        Dispatch
      </div>
      <div
        class="feed-chip"
        :class="`feed-chip--${store.feedHealth.telematics}`"
        :title="store.feedErrors.telematics"
      >
        <span class="feed-dot"></span>
        Telematics
      </div>
      <div
        class="feed-chip"
        :class="`feed-chip--${store.feedHealth.promises}`"
        :title="store.feedErrors.promises"
      >
        <span class="feed-dot"></span>
        Customer ETA
      </div>
    </div>

    <div class="toolbar-actions">
      <span class="subtle stats-summary">
        {{ store.rows.length }} active trips · {{ store.attentionCounts.total }} flagged
      </span>
      <button
        class="refresh-btn"
        :disabled="isRefreshing"
        aria-label="Refresh feeds"
        @click="load"
      >
        <span :class="{ 'spin-icon': isRefreshing }">↻</span>
        {{ isRefreshing ? 'Refreshing...' : 'Refresh' }}
      </button>
    </div>
  </div>

  <!-- Feed Error Banner if any upstream is degraded -->
  <div v-if="store.hasFeedErrors" class="feed-warning-banner" role="alert">
    <span class="banner-icon">⚠️</span>
    <div class="banner-content">
      <strong>Feed Degradation:</strong>
      <span v-if="store.feedHealth.telematics === 'error'">
        Telematics gateway offline — showing last known dispatch data with GPS radio unlinked.
      </span>
      <span v-if="store.feedHealth.promises === 'error'">
        Customer ETA promises unavailable — ETA windows unverified.
      </span>
      <span v-if="store.feedHealth.dispatch === 'error'">
        Dispatch planning service offline — displaying cached fleet snapshot.
      </span>
    </div>
  </div>

  <!-- Needs Attention Console -->
  <AttentionPanel />

  <!-- Initial Loading Skeleton -->
  <div v-if="store.isLoading && store.rows.length === 0" class="skeleton-wrapper">
    <div class="skeleton-row" v-for="n in 6" :key="n"></div>
  </div>

  <!-- Empty Fleet State -->
  <div v-else-if="store.rows.length === 0" class="empty-board">
    <h3>No active trips found</h3>
    <p class="subtle">Unable to retrieve dispatch trips or no trips currently in progress.</p>
    <button class="refresh-btn" @click="load">Retry Connection</button>
  </div>

  <!-- Truthful Fleet Table -->
  <div v-else class="board-table-container">
    <table class="board" aria-label="Fleet Board">
      <thead>
        <tr>
          <th>Trip / Vehicle</th>
          <th>Route & Discrepancy</th>
          <th>Driver</th>
          <th>Status</th>
          <th>Live Movement</th>
          <th>ETA & Window</th>
        </tr>
      </thead>
      <tbody>
        <TripRow
          v-for="row in store.sortedRows"
          :key="row.tripId"
          :row="row"
          @open="store.select(row.tripId)"
        />
      </tbody>
    </table>
  </div>

  <!-- Trip Detail Drawer -->
  <TripDetailDrawer
    v-if="store.selected"
    :row="store.selected"
    @close="store.clearSelection()"
  />
</template>

<style scoped>
.top-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.feed-health-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.feed-health-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted);
  font-weight: 600;
}
.feed-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid var(--line);
  background: var(--panel-2);
}
.feed-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.feed-chip--ok {
  color: var(--ok);
  border-color: rgba(63, 185, 80, 0.25);
  background: rgba(63, 185, 80, 0.05);
}
.feed-chip--ok .feed-dot {
  background: var(--ok);
}
.feed-chip--error {
  color: var(--bad);
  border-color: rgba(248, 81, 73, 0.3);
  background: rgba(248, 81, 73, 0.1);
}
.feed-chip--error .feed-dot {
  background: var(--bad);
}
.feed-chip--loading {
  color: var(--accent);
}
.feed-chip--loading .feed-dot {
  background: var(--accent);
}
.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}
.stats-summary {
  font-size: 13px;
  font-weight: 500;
}
.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--panel-2);
  border: 1px solid var(--line);
  color: var(--text);
  padding: 6px 14px;
  border-radius: 6px;
  font-weight: 600;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.refresh-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
}
.spin-icon {
  display: inline-block;
  animation: spin 1s linear infinite;
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.feed-warning-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 8px;
  background: rgba(210, 153, 34, 0.12);
  border: 1px solid rgba(210, 153, 34, 0.3);
  margin-bottom: 16px;
  font-size: 12px;
  color: #ffe099;
}
.banner-icon {
  font-size: 16px;
  flex-shrink: 0;
}
.board-table-container {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
  overflow: hidden;
}
.skeleton-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
}
.skeleton-row {
  height: 48px;
  background: linear-gradient(90deg, var(--panel) 25%, var(--panel-2) 50%, var(--panel) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 6px;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.empty-board {
  text-align: center;
  padding: 48px 24px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
}
</style>

