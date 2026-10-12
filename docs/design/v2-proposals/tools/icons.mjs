/* global process, console */
// Print an inline SVG sprite of game-icons.net icons for a mockup (CC BY 3.0: list each icon in notes.md).
// usage: node docs/design/v2-proposals/tools/icons.mjs lorc/laurel-crown delapouite/mountain-climbing ...
//        node docs/design/v2-proposals/tools/icons.mjs --find crown      (search names)
// Paste the output right after <body>; draw an icon with
//   <svg class="gi" viewBox="0 0 512 512"><use href="#gi-laurel-crown"/></svg>   (it takes currentColor).
// The library lives in /tmp (gone after a reboot). To restore it:
//   mkdir -p /tmp/iwbam-assets/dl /tmp/iwbam-assets/game-icons
//   curl -sL -o /tmp/iwbam-assets/dl/gi.zip https://game-icons.net/archives/svg/zip/ffffff/transparent/game-icons.net.svg.zip
//   unzip -q -o /tmp/iwbam-assets/dl/gi.zip -d /tmp/iwbam-assets/game-icons
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const LIB = '/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1'
const args = process.argv.slice(2)
if (args[0] === '--find') {
  const q = (args[1] ?? '').toLowerCase()
  for (const author of readdirSync(LIB)) {
    for (const f of readdirSync(join(LIB, author))) {
      if (f.toLowerCase().includes(q)) console.log(`${author}/${f.replace(/\.svg$/, '')}`)
    }
  }
  process.exit(0)
}
if (!args.length) {
  console.error('usage: icons.mjs <author/name>... | --find <word>')
  process.exit(2)
}
let out = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">\n'
let missing = 0
for (const ref of args) {
  const file = join(LIB, `${ref.replace(/\.svg$/, '')}.svg`)
  if (!existsSync(file)) {
    console.error(`missing: ${ref}`)
    missing++
    continue
  }
  const svg = readFileSync(file, 'utf8')
  const inner = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/fill="#fff"/g, 'fill="currentColor"')
    .replace(/<path d="M0 0h512v512H0z"\s*\/>/g, '')
  const id = `gi-${ref.split('/').pop().replace(/\.svg$/, '')}`
  out += `  <symbol id="${id}" viewBox="0 0 512 512">${inner}</symbol>\n`
}
out += '</svg>'
console.log(out)
process.exit(missing ? 1 : 0)
