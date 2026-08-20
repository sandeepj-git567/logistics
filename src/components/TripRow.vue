<script setup lang="ts">
import type { ReconciledTrip } from '../domain/models'
import StatusBadge from './StatusBadge.vue'
import { formatEta, formatTimeAgo } from '../domain/format'

defineProps<{ row: ReconciledTrip }>()
defineEmits<{ (e: 'open'): void }>()
</script>

<template>
  <tr
    class="trip-row"
    :class="{ 'trip-row--attention': row.needsAttention }"
    @click="$emit('open')"
  >
    <td>
      <div class="trip-id-cell">
        <span v-if="row.needsAttention" class="attention-indicator" title="Needs Attention"></span>
        <span class="trip-id">{{ row.tripId }}</span>
      </div>
      <div class="subtle trip-sub">{{ row.vehicleId }}</div>
    </td>
    <td>
      <span class="route">{{ row.route.from }} → {{ row.route.to }}</span>
      <div v-if="row.disagreement" class="disagreement-pill" :title="row.disagreement">
        ⚡ Feed Mismatch
      </div>
    </td>
    <td>
      <div class="driver-name">{{ row.driverName }}</div>
      <div v-if="row.driverPhone" class="subtle driver-phone">{{ row.driverPhone }}</div>
    </td>
    <td>
      <StatusBadge :status="row.status" />
    </td>
    <td>
      <div class="telematics-cell">
        <template v-if="row.status === 'cancelled'">
          <span class="subtle">—</span>
        </template>
        <template v-else-if="row.status === 'delivered'">
          <span class="subtle">Completed</span>
        </template>
        <template v-else-if="row.gpsFreshness === 'stale'">
          <span class="badge badge--stale" :title="`Last ping ${formatTimeAgo(row.telematics?.lastPing?.at)}`">
            📡 Stale GPS ({{ formatTimeAgo(row.telematics?.lastPing?.at) }})
          </span>
        </template>
        <template v-else-if="row.gpsFreshness === 'missing'">
          <span class="badge badge--missing">📡 No GPS</span>
        </template>
        <template v-else>
          <span class="speed-live">
            <span class="speed-value">{{ row.speedKmh }} km/h</span>
            <span v-if="row.speedKmh && row.speedKmh > 0" class="moving-indicator">● Moving</span>
            <span v-else class="stopped-indicator">○ Idle</span>
          </span>
        </template>
      </div>
    </td>
    <td>
      <div class="eta-cell">
        <span v-if="row.status === 'cancelled'" class="subtle">Cancelled</span>
        <span v-else-if="row.status === 'delivered'" class="eta-delivered">
          Delivered
        </span>
        <template v-else>
          <span class="eta-time">{{ formatEta(row.etaIso) }}</span>
          <span
            v-if="row.isLate"
            class="badge badge--late"
            :title="`Expected arrival exceeds customer window by ~${row.delayMinutes}m`"
          >
            Late (+{{ row.delayMinutes }}m)
          </span>
        </template>
      </div>
    </td>
  </tr>
</template>

<style scoped>
.trip-row {
  transition: background-color 0.15s ease;
  cursor: pointer;
}
.trip-row--attention {
  background: rgba(210, 153, 34, 0.03);
}
.trip-id-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}
.attention-indicator {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--warn);
  box-shadow: 0 0 6px var(--warn);
  flex-shrink: 0;
}
.trip-id {
  font-weight: 600;
  font-family: ui-monospace, SFMono-Regular, monospace;
}
.trip-sub {
  font-size: 11px;
  margin-top: 2px;
}
.disagreement-pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  color: var(--warn);
  margin-top: 3px;
  background: rgba(210, 153, 34, 0.1);
  padding: 1px 6px;
  border-radius: 4px;
}
.driver-name {
  font-weight: 500;
}
.driver-phone {
  font-size: 11px;
}
.telematics-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.speed-live {
  display: flex;
  align-items: center;
  gap: 8px;
}
.speed-value {
  font-weight: 600;
}
.moving-indicator {
  font-size: 11px;
  color: var(--ok);
  font-weight: 500;
}
.stopped-indicator {
  font-size: 11px;
  color: var(--muted);
}
.badge--stale {
  color: var(--warn);
  border-color: rgba(210, 153, 34, 0.4);
  background: rgba(210, 153, 34, 0.08);
}
.badge--missing {
  color: var(--muted);
  border-color: var(--line);
}
.eta-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.eta-time {
  font-weight: 600;
}
.eta-delivered {
  color: var(--ok);
  font-weight: 600;
}
.badge--late {
  color: var(--bad);
  border-color: var(--bad);
  background: rgba(248, 81, 73, 0.1);
}
</style>

