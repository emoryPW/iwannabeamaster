// npm run icon - writes a generated 1024x1024 placeholder build/icon.png.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { root } from './lib/aliases.mjs'

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2b1b5e"/><stop offset="1" stop-color="#0f6b8f"/></linearGradient></defs>
  <rect width="1024" height="1024" rx="200" fill="url(#g)"/>
  <circle cx="512" cy="512" r="330" fill="none" stroke="#f5c542" stroke-width="40"/>
  <path d="M512 512V270M512 512l150 90" stroke="#f5c542" stroke-width="40" stroke-linecap="round" fill="none"/>
  <circle cx="512" cy="512" r="36" fill="#f5c542"/>
</svg>`
const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1024 } }).render().asPng()
mkdirSync(join(root, 'build'), { recursive: true })
writeFileSync(join(root, 'build', 'icon.png'), png)
console.log('wrote build/icon.png')
