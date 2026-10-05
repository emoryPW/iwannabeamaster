import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { aliases, buildDefines } from './scripts/lib/aliases.mjs'

// `serve` only ('unsafe-inline' for script-src: @vitejs/plugin-react injects its Fast Refresh preamble as an
// inline module script; production CSP is untouched): the page is served from the dev server, whose origin (http and ws) the CSP must allow.
function devCsp(): Plugin {
  return {
    name: 'iwbam-dev-csp',
    apply: 'serve',
    transformIndexHtml(html, ctx) {
      const base = ctx.server?.resolvedUrls?.local[0] ?? 'http://localhost:5173/'
      const http = new URL(base).origin
      const ws = http.replace(/^http/, 'ws')
      return html
        .replace("script-src 'self'", `script-src 'self' 'unsafe-inline' ${http}`)
        .replace("connect-src 'self'", `connect-src 'self' ${http} ${ws}`)
    }
  }
}

const define = buildDefines()

export default defineConfig({
  main: { resolve: { alias: aliases }, define },
  preload: { resolve: { alias: aliases }, define },
  renderer: {
    resolve: { alias: aliases },
    define,
    plugins: [react(), tailwindcss(), devCsp()],
    build: { minify: true } // electron-vite defaults to minify:false
  }
})
