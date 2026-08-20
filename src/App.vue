<script setup lang="ts">
import FleetBoard from './components/FleetBoard.vue'
</script>

<template>
  <div class="app">
    <header class="app__header">
      <div class="app__brand">
        <span class="app__logo">LOBB</span>
        <span class="app__title">Ops — Live Fleet Board</span>
      </div>
      <div class="app__sub">Active trips across the fleet · dispatch · telematics · customer ETA</div>
    </header>
    <main class="app__main">
      <FleetBoard />
    </main>
  </div>
</template>
