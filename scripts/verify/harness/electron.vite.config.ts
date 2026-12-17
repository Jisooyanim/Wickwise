// The spike harness (DEC-49): the app's own window, preload, page address and security policy,
// with its own entry. Nothing under src/ imports this folder.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'

const root = resolve(__dirname, '../../..')
const out = resolve(__dirname, 'out')

// The policy is read from the app's page, never copied here.
const appPolicy = /<meta http-equiv="Content-Security-Policy" content="[^"]*" \/>/.exec(
  readFileSync(resolve(root, 'src/renderer/index.html'), 'utf8')
)?.[0]
if (!appPolicy) throw new Error('no security policy found in src/renderer/index.html')

// The one style block the chart library injects for its TradingView logo.
const library = readFileSync(
  resolve(root, 'node_modules/lightweight-charts/dist/lightweight-charts.production.mjs'),
  'utf8'
)
const logoStyle = /innerText="(a#tv-attr-logo[^"]*)"/.exec(library)?.[1]
if (!logoStyle) throw new Error('the chart library no longer injects the expected logo style')
const logoHash = `'sha256-${createHash('sha256').update(logoStyle).digest('base64')}'`

const injectPolicy: Plugin = {
  name: 'harness-app-policy',
  transformIndexHtml: (html, context) => {
    if (!html.includes('<!-- app-policy -->')) throw new Error(`${context.filename} has no place for the policy`)
    const policy = context.filename.endsWith('hashed.html')
      ? appPolicy.replace("style-src 'self'", `style-src 'self' ${logoHash}`)
      : appPolicy
    return html.replace('<!-- app-policy -->', policy)
  }
}

export default defineConfig({
  main: {
    define: { LOGO_HASH: JSON.stringify(logoHash) },
    build: {
      outDir: resolve(out, 'main'),
      externalizeDeps: false,
      rollupOptions: { input: { index: resolve(__dirname, 'main.ts') } }
    }
  },
  preload: {
    build: {
      outDir: resolve(out, 'preload'),
      externalizeDeps: false,
      rollupOptions: { input: { index: resolve(root, 'src/preload/index.ts') } }
    }
  },
  renderer: {
    root: __dirname,
    plugins: [injectPolicy],
    build: {
      outDir: resolve(out, 'renderer'),
      rollupOptions: {
        input: { index: resolve(__dirname, 'index.html'), hashed: resolve(__dirname, 'hashed.html') }
      }
    }
  }
})
