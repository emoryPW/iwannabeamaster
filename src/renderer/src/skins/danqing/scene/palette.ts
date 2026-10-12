// The mineral and ink pigments as literals for the SVG art, the same hex values as tokens.css (`--silk*`, `--cinnabar*`,
// `--gilt*`, ...). SVG attributes cannot be themed from one place cheaply, so the painting keeps its own names.
export const PAPER = '#efe3c8'
export const SILK = '#f6ecd6'
export const SILK_DEEP = '#e4d6b6'
export const INK = '#283932'
export const INK_SOFT = '#4c5a52'
export const CIN = '#a43d34'
export const CIN_DEEP = '#7e2a24'
export const CIN_GLOW = '#d9573f'
export const JADE = '#3b8264'
export const JADE_DEEP = '#1f5a46'
export const AZU = '#28657a'
export const AZU_DEEP = '#1f4a5a'
export const OCHRE = '#af8848'
export const OCHRE_DEEP = '#8a6a2c'
export const OCHRE_PALE = '#e3cf9c'
export const EARTH = '#8a6a3a'
export const EARTH_DEEP = '#5e4626'
export const FLAME = '#f4c65a'
export const WOOD = '#6a4a2a'
export const DIM = '#6f7a70'
/** Stone-blue and stone-green washes, far to near (aerial perspective). */
export const BLUE = ['#d3e1db', '#a9c8c9', '#7fadb7', '#4f8aa0'] as const
export const GREEN = ['#d2dfbc', '#aecb9f', '#86b08a', '#5e9a78'] as const
