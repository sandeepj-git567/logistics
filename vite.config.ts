/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Statically hosted: `npm run build` emits a plain static bundle to dist/,
// and the three feeds live as static JSON under public/data/. Nothing here
// needs a server of its own.
export default defineConfig({
  plugins: [vue()],
  base: './',
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
