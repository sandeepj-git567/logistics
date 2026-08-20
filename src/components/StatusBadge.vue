<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status?: string }>()

const LABELS: Record<string, string> = {
  assigned: 'Assigned',
  started: 'Started',
  at_pickup: 'At pickup',
  loaded: 'Loaded',
  in_transit: 'In transit',
  at_drop: 'At drop',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  on_hold: 'On hold',
}

const COLORS: Record<string, string> = {
  assigned: 'var(--muted)',
  started: 'var(--info)',
  at_pickup: 'var(--info)',
  loaded: 'var(--info)',
  in_transit: 'var(--info)',
  at_drop: 'var(--accent)',
  delivered: 'var(--ok)',
  cancelled: 'var(--bad)',
  on_hold: 'var(--warn)',
}

const label = computed(() => {
  const s = (props.status || '').trim()
  if (!s) return 'Unknown'
  if (LABELS[s]) return LABELS[s]
  return s.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
})

const color = computed(() => {
  const s = (props.status || '').trim()
  return (s && COLORS[s]) || 'var(--muted)'
})
</script>

<template>
  <span class="badge status-badge" :style="{ color: color, borderColor: color }">
    <span class="status-dot" :style="{ background: color }"></span>
    {{ label }}
  </span>
</template>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.03);
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}
</style>

