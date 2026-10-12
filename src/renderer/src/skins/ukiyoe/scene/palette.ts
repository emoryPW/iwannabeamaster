// The woodblock inks as literals for the SVG art. Static illustration in a light-only skin: the same hex values as
// tokens.css (`--sumi`, `--shu`, ...), kept here because SVG attributes cannot be themed from one place cheaply.
export const INK = '#242B34'
export const INK2 = '#4F5862'
export const WASHI = '#F5EBDD'
export const WASHI2 = '#EBDEC3'
export const WASHI3 = '#FCF6EA'
export const SHU = '#AB3F32'
export const SHUD = '#8F3025'
export const OCHRE = '#B48A4E'
export const MATSU = '#507A68'
export const SAKURA = '#E7A9A2'
export const PRUS = '#2B4C7E'
export const SAND = '#E3C98A'
export const GOLD = '#ECC766'

export const MATSU_DEEP = '#2F5246'
export const PRUS_DEEP = '#1D355C'
export const PRUS_PALE = '#9DB3C4'
export const MIST = '#C5D0D2'
export const CEDAR = '#7A5238'
export const CEDAR_DEEP = '#4A3022'
export const CEDAR_PALE = '#B98D63'
export const TILE = '#3C4856'

export const TONE_FILL = {
  matsu: MATSU,
  ochre: OCHRE,
  sakura: SAKURA,
  shu: SHU,
  prussian: PRUS
} as const
