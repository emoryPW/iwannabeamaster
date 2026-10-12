// Third-party notices shown on the About page (PLAN 8.3).
// Pictures are drawn in code; icons from game-icons.net are redrawn to suit each skin.
// No third-party music or samples ship.
export type CreditRole = 'font' | 'icons' | 'library' | 'runtime'

export interface Credit {
  name: string
  role: CreditRole
  license: string
  url: string
  note?: string
}

export const CREDITS: readonly Credit[] = [
  { name: 'Inter', role: 'font', license: 'SIL OFL-1.1', url: 'https://rsms.me/inter/' },
  {
    name: 'Noto Sans SC',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/noto/specimen/Noto+Sans+SC'
  },
  {
    name: 'JetBrains Mono',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://www.jetbrains.com/lp/mono/'
  },
  {
    name: 'Shippori Mincho',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/specimen/Shippori+Mincho'
  },
  {
    name: 'Zen Old Mincho',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/specimen/Zen+Old+Mincho'
  },
  {
    name: 'Noto Serif SC',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/noto/specimen/Noto+Serif+SC'
  },
  {
    name: 'LXGW WenKai',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://github.com/lxgw/LxgwWenKai'
  },
  {
    name: 'Noto Serif',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/noto/specimen/Noto+Serif'
  },
  {
    name: 'Cinzel',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/specimen/Cinzel'
  },
  {
    name: 'Alegreya',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/specimen/Alegreya'
  },
  {
    name: 'Alegreya Sans',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/specimen/Alegreya+Sans'
  },
  {
    name: 'Jersey',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://fonts.google.com/specimen/Jersey+10'
  },
  {
    name: 'Fusion Pixel Font',
    role: 'font',
    license: 'SIL OFL-1.1',
    url: 'https://github.com/TakWolf/fusion-pixel-font',
    note: 'Includes Ark Pixel, Cubic 11, Galmuri and Boutique Bitmap 9x9 (SIL OFL-1.1).'
  },
  { name: 'Lucide', role: 'icons', license: 'ISC', url: 'https://lucide.dev' },
  {
    name: 'game-icons.net',
    role: 'icons',
    license: 'CC BY 3.0',
    url: 'https://game-icons.net',
    note: 'By Lorc, Delapouite, Skoll, Carl Olsen and Lord Berandas; changed: redrawn.'
  },
  { name: 'Electron', role: 'runtime', license: 'MIT', url: 'https://www.electronjs.org' },
  {
    name: 'steamworks.js',
    role: 'runtime',
    license: 'MIT',
    url: 'https://github.com/ceifa/steamworks.js'
  },
  { name: 'React', role: 'library', license: 'MIT', url: 'https://react.dev' },
  { name: 'i18next', role: 'library', license: 'MIT', url: 'https://www.i18next.com' },
  { name: 'Zustand', role: 'library', license: 'MIT', url: 'https://github.com/pmndrs/zustand' },
  { name: 'Zod', role: 'library', license: 'MIT', url: 'https://zod.dev' },
  { name: 'd3-hierarchy', role: 'library', license: 'ISC', url: 'https://d3js.org' },
  { name: 'Tailwind CSS', role: 'library', license: 'MIT', url: 'https://tailwindcss.com' }
]
