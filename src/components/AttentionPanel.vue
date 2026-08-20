<script setup lang="ts">
import { useFleetStore } from '../stores/fleet'
import StatusBadge from './StatusBadge.vue'

const store = useFleetStore()

type FilterType = 'all' | 'late' | 'stale_gps' | 'disagreement' | 'on_hold'

function setFilter(filter: FilterType) {
  store.setAttentionFilter(filter)
}
</script>

<template>
  <section class="attention-console" aria-label="Needs Attention Console">
    <div class="attention-header">
      <div class="attention-header__left">
        <div class="attention-badge-row">
          <span class="attention-icon">⚠️</span>
          <h3 class="attention-title">Needs Attention</h3>
          <span
            class="count-badge"
            :class="{ 'count-badge--has-items': store.attentionCounts.total > 0 }"
          >
            {{ store.attentionCounts.total }}
          </span>
        </div>
        <div class="attention-subtitle">
          Trips requiring immediate human intervention (late delivery risks, stale telemetry, or cross-feed conflicts)
        </div>
      </div>

      <!-- Quick Filter Pills -->
      <div v-if="store.attentionCounts.total > 0" class="filter-pills">
        <button
          class="filter-pill"
          :class="{ 'filter-pill--active': store.attentionFilter === 'all' }"
          @click="setFilter('all')"
        >
          All ({{ store.attentionCounts.total }})
        </button>
        <button
          v-if="store.attentionCounts.late > 0"
          class="filter-pill filter-pill--bad"
          :class="{ 'filter-pill--active': store.attentionFilter === 'late' }"
          @click="setFilter('late')"
        >
          ⏰ Late ({{ store.attentionCounts.late }})
        </button>
        <button
          v-if="store.attentionCounts.staleGps > 0"
          class="filter-pill filter-pill--warn"
          :class="{ 'filter-pill--active': store.attentionFilter === 'stale_gps' }"
          @click="setFilter('stale_gps')"
        >
          📡 Stale GPS ({{ store.attentionCounts.staleGps }})
        </button>
        <button
          v-if="store.attentionCounts.disagreement > 0"
          class="filter-pill filter-pill--warn"
          :class="{ 'filter-pill--active': store.attentionFilter === 'disagreement' }"
          @click="setFilter('disagreement')"
        >
          ⚡ Conflicts ({{ store.attentionCounts.disagreement }})
        </button>
        <button
          v-if="store.attentionCounts.onHold > 0"
          class="filter-pill filter-pill--muted"
          :class="{ 'filter-pill--active': store.attentionFilter === 'on_hold' }"
          @click="setFilter('on_hold')"
        >
          ⏸️ On Hold ({{ store.attentionCounts.onHold }})
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="store.attentionCounts.total === 0" class="attention-empty">
      <span class="empty-icon">✅</span>
      <div>
        <strong>All clear.</strong> No active trips currently have missed delivery windows, stale telemetry, or feed conflicts.
      </div>
    </div>

    <!-- Active Attention Cards Grid -->
    <div v-else class="attention-grid">
      <article
        v-for="trip in store.filteredAttentionTrips"
        :key="trip.tripId"
        class="attention-card"
        :class="{ 'attention-card--selected': store.selectedTripId === trip.tripId }"
        tabindex="0"
        role="button"
        :aria-label="`Review trip ${trip.tripId}`"
        @click="store.select(trip.tripId)"
        @keydown.enter="store.select(trip.tripId)"
      >
        <div class="card-top">
          <div class="card-identity">
            <span class="trip-code">{{ trip.tripId }}</span>
            <span class="subtle vehicle-code">{{ trip.vehicleId }}</span>
          </div>
          <StatusBadge :status="trip.status" />
        </div>

        <div class="card-route">
          {{ trip.route.from }} → {{ trip.route.to }}
        </div>

        <div class="card-driver subtle">
          👤 {{ trip.driverName }}
        </div>

        <div class="reasons-container">
          <div
            v-for="(reason, rIdx) in trip.attentionReasons"
            :key="rIdx"
            class="reason-tag"
            :class="`reason-tag--${reason.severity}`"
          >
            <span class="reason-tag__title">{{ reason.title }}:</span>
            <span class="reason-tag__detail">{{ reason.detail }}</span>
          </div>
        </div>

        <div class="card-footer">
          <span class="inspect-hint">Click to inspect details →</span>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.attention-console {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 16px 18px;
  margin-bottom: 20px;
  background: var(--panel);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}
.attention-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}
.attention-badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.attention-icon {
  font-size: 16px;
}
.attention-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text);
}
.count-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--muted);
}
.count-badge--has-items {
  background: var(--warn);
  color: #0f1115;
}
.attention-subtitle {
  font-size: 12px;
  color: var(--muted);
  margin-top: 4px;
}
.filter-pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.filter-pill {
  background: var(--panel-2);
  border: 1px solid var(--line);
  color: var(--muted);
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.filter-pill:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
}
.filter-pill--active {
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.3);
  font-weight: 600;
}
.filter-pill--bad.filter-pill--active {
  background: rgba(248, 81, 73, 0.2);
  color: var(--bad);
  border-color: var(--bad);
}
.filter-pill--warn.filter-pill--active {
  background: rgba(210, 153, 34, 0.2);
  color: var(--warn);
  border-color: var(--warn);
}
.attention-empty {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 6px;
  background: rgba(63, 185, 80, 0.08);
  border: 1px solid rgba(63, 185, 80, 0.2);
  color: var(--text);
  font-size: 13px;
}
.empty-icon {
  font-size: 18px;
}
.attention-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 12px;
}
.attention-card {
  background: var(--panel-2);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 12px 14px;
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.attention-card:hover {
  border-color: rgba(255, 255, 255, 0.25);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}
.attention-card--selected {
  border-color: var(--accent);
  background: rgba(255, 210, 63, 0.04);
}
.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.card-identity {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.trip-code {
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: 13px;
}
.vehicle-code {
  font-size: 11px;
}
.card-route {
  font-weight: 600;
  font-size: 13px;
}
.card-driver {
  font-size: 12px;
}
.reasons-container {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 4px;
}
.reason-tag {
  font-size: 11px;
  padding: 5px 8px;
  border-radius: 5px;
  line-height: 1.4;
}
.reason-tag--critical {
  background: rgba(248, 81, 73, 0.12);
  border: 1px solid rgba(248, 81, 73, 0.3);
  color: #ff9b96;
}
.reason-tag--critical .reason-tag__title {
  color: var(--bad);
  font-weight: 700;
  margin-right: 4px;
}
.reason-tag--warning {
  background: rgba(210, 153, 34, 0.12);
  border: 1px solid rgba(210, 153, 34, 0.3);
  color: #ffd983;
}
.reason-tag--warning .reason-tag__title {
  color: var(--warn);
  font-weight: 700;
  margin-right: 4px;
}
.card-footer {
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.04);
}
.inspect-hint {
  font-size: 11px;
  color: var(--muted);
  font-weight: 500;
}
.attention-card:hover .inspect-hint {
  color: var(--accent);
}
</style>

