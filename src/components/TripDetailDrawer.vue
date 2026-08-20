<script setup lang="ts">
import type { ReconciledTrip } from '../domain/models'
import StatusBadge from './StatusBadge.vue'
import { formatSpeed, formatTime, formatEta, formatWeight, formatTimeAgo } from '../domain/format'

defineProps<{ row: ReconciledTrip }>()
defineEmits<{ (e: 'close'): void }>()
</script>

<template>
  <aside class="drawer" aria-label="Trip Details">
    <div class="drawer__header">
      <div>
        <div class="drawer__pretitle">{{ row.tripId }} · {{ row.vehicleId }}</div>
        <h2 class="drawer__title">{{ row.route.from }} → {{ row.route.to }}</h2>
      </div>
      <button class="drawer__close" aria-label="Close panel" @click="$emit('close')">×</button>
    </div>

    <!-- Feed Disagreement Alert -->
    <div v-if="row.disagreement" class="alert-box alert-box--disagreement">
      <div class="alert-box__title">⚠️ Feed Disagreement</div>
      <div class="alert-box__detail">{{ row.disagreement }}</div>
    </div>

    <!-- Active Attention Reasons -->
    <div v-if="row.attentionReasons.length > 0" class="drawer__section">
      <h3 class="section-title">Attention Required</h3>
      <div class="attention-list">
        <div
          v-for="(reason, idx) in row.attentionReasons"
          :key="idx"
          class="attention-chip"
          :class="`attention-chip--${reason.severity}`"
        >
          <div class="attention-chip__title">{{ reason.title }}</div>
          <div class="attention-chip__detail">{{ reason.detail }}</div>
        </div>
      </div>
    </div>

    <!-- Status & Operations Overview -->
    <div class="drawer__section">
      <h3 class="section-title">Operations Status</h3>
      <div class="kv">
        <span class="kv__k">Reconciled Status</span>
        <StatusBadge :status="row.status" />
      </div>
      <div v-if="row.rawDispatchStatus !== row.status" class="kv">
        <span class="kv__k">Dispatch Feed</span>
        <span class="subtle">{{ row.rawDispatchStatus }}</span>
      </div>
      <div class="kv">
        <span class="kv__k">Driver</span>
        <span>{{ row.driverName }} <span v-if="row.driverPhone" class="subtle">({{ row.driverPhone }})</span></span>
      </div>
      <div class="kv">
        <span class="kv__k">Order Ref</span>
        <span class="monospace">{{ row.orderRef }}</span>
      </div>
    </div>

    <!-- Timing & Customer Promises -->
    <div class="drawer__section">
      <h3 class="section-title">ETA & Customer Promises</h3>
      <div class="kv">
        <span class="kv__k">Dispatch ETA</span>
        <span class="value-highlight">{{ formatEta(row.etaIso) }}</span>
      </div>
      <template v-if="row.promise">
        <div class="kv">
          <span class="kv__k">Promised Window</span>
          <span>{{ formatTime(row.promise.windowStart) }} – {{ formatTime(row.promise.windowEnd) }}</span>
        </div>
        <div class="kv">
          <span class="kv__k">Promise Revision</span>
          <span>Rev {{ row.promise.revision }} <span class="subtle">({{ row.promise.state }})</span></span>
        </div>
        <div v-if="row.promise.deliveredAt" class="kv">
          <span class="kv__k">Delivered At</span>
          <span class="text-ok">{{ formatTime(row.promise.deliveredAt) }}</span>
        </div>
      </template>
      <div v-else class="empty-state-notice">
        No customer promise recorded for this order.
      </div>
    </div>

    <!-- Telematics & Live Radio -->
    <div class="drawer__section">
      <h3 class="section-title">Telematics & Radio</h3>
      <template v-if="row.telematics">
        <div class="kv">
          <span class="kv__k">Signal State</span>
          <span
            class="badge"
            :class="row.gpsFreshness === 'live' ? 'badge--live' : 'badge--stale'"
          >
            {{ row.gpsFreshness === 'live' ? '● Live Radio' : '⚠️ Stale Ping' }}
          </span>
        </div>
        <div class="kv">
          <span class="kv__k">Speed</span>
          <span>
            <template v-if="row.gpsFreshness === 'live'">
              {{ formatSpeed(row.telematics.speedMs) }}
            </template>
            <template v-else>
              <span class="subtle">Unknown (GPS radio quiet)</span>
            </template>
          </span>
        </div>
        <div class="kv">
          <span class="kv__k">Last Ping</span>
          <span>
            {{ formatTime(row.telematics.lastPing.at) }}
            <span class="subtle">({{ formatTimeAgo(row.telematics.lastPing.at) }})</span>
          </span>
        </div>
        <div v-if="row.telematics.fuelPct !== undefined" class="kv">
          <span class="kv__k">Fuel Level</span>
          <span>{{ row.telematics.fuelPct }}%</span>
        </div>
        <div class="kv">
          <span class="kv__k">Coordinates</span>
          <span class="subtle monospace">
            {{ row.telematics.lastPing.lat.toFixed(4) }}, {{ row.telematics.lastPing.lng.toFixed(4) }}
          </span>
        </div>
      </template>
      <div v-else class="empty-state-notice">
        ⚠️ No telematics radio detected for vehicle {{ row.vehicleId }}.
      </div>
    </div>

    <!-- Consignment -->
    <div class="drawer__section">
      <h3 class="section-title">Consignment</h3>
      <template v-if="row.consignment">
        <div class="kv">
          <span class="kv__k">Goods Description</span>
          <span>{{ row.consignment.description }}</span>
        </div>
        <div class="kv">
          <span class="kv__k">Weight</span>
          <span>{{ formatWeight(row.consignment.weightKg) }}</span>
        </div>
      </template>
      <div v-else class="empty-state-notice">
        No consignment manifest recorded for this trip.
      </div>
    </div>
  </aside>
</template>

<style scoped>
.drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 420px;
  max-width: 90vw;
  background: var(--panel);
  border-left: 1px solid var(--line);
  padding: 24px;
  overflow-y: auto;
  z-index: 100;
  box-shadow: -8px 0 24px rgba(0, 0, 0, 0.4);
}
.drawer__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}
.drawer__pretitle {
  font-size: 12px;
  color: var(--muted);
  font-family: ui-monospace, SFMono-Regular, monospace;
}
.drawer__title {
  margin: 4px 0 0;
  font-size: 18px;
  font-weight: 700;
}
.drawer__close {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--line);
  border-radius: 6px;
  color: var(--muted);
  font-size: 18px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s;
}
.drawer__close:hover {
  background: var(--panel-2);
  color: var(--text);
}
.drawer__section {
  margin-bottom: 20px;
  background: rgba(255, 255, 255, 0.015);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 12px 14px;
}
.section-title {
  margin: 0 0 10px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted);
}
.alert-box {
  border-radius: 8px;
  padding: 12px 14px;
  margin-bottom: 18px;
}
.alert-box--disagreement {
  background: rgba(210, 153, 34, 0.1);
  border: 1px solid rgba(210, 153, 34, 0.3);
}
.alert-box__title {
  font-weight: 700;
  font-size: 12px;
  color: var(--warn);
  margin-bottom: 4px;
}
.alert-box__detail {
  font-size: 12px;
  color: var(--text);
}
.attention-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.attention-chip {
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 12px;
}
.attention-chip--critical {
  background: rgba(248, 81, 73, 0.1);
  border: 1px solid rgba(248, 81, 73, 0.3);
}
.attention-chip--critical .attention-chip__title {
  color: var(--bad);
  font-weight: 600;
}
.attention-chip--warning {
  background: rgba(210, 153, 34, 0.1);
  border: 1px solid rgba(210, 153, 34, 0.3);
}
.attention-chip--warning .attention-chip__title {
  color: var(--warn);
  font-weight: 600;
}
.attention-chip__detail {
  font-size: 11px;
  margin-top: 2px;
  color: var(--muted);
}
.monospace {
  font-family: ui-monospace, SFMono-Regular, monospace;
}
.text-ok {
  color: var(--ok);
  font-weight: 600;
}
.value-highlight {
  font-weight: 600;
}
.empty-state-notice {
  font-size: 12px;
  color: var(--muted);
  font-style: italic;
  padding: 4px 0;
}
.badge--live {
  color: var(--ok);
  border-color: rgba(63, 185, 80, 0.4);
  background: rgba(63, 185, 80, 0.1);
}
.badge--stale {
  color: var(--warn);
  border-color: rgba(210, 153, 34, 0.4);
  background: rgba(210, 153, 34, 0.1);
}
</style>

