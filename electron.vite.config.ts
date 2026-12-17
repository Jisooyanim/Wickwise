import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'

// Development only: Vite's refresh preamble, injected styles and reload socket (DEC-35).
// The built page keeps the source policy unchanged; C11 and an e2e case check that.
const devCsp: Plugin = {
  name: 'wickwise-dev-csp',
  apply: 'serve',
  transformIndexHtml: (html) =>
    html
      .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
      .replace("style-src 'self'", "style-src 'self' 'unsafe-inline'")
      .replace("connect-src 'none'", 'connect-src ws://localhost:*')
}

export default defineConfig({
  main: {},
  // A sandboxed preload cannot require packages, so everything it imports is bundled.
  preload: { build: { externalizeDeps: false } },
  renderer: { plugins: [react(), devCsp] }
})
