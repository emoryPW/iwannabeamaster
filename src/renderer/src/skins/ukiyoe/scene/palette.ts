// The woodblock inks as literals for the SVG art. Static illustration in a light-only skin: the same hex values as
// tokens.css (`--sumi`, `--shu`, ...), kept here because SVG attributes cannot be themed from one place cheaply.
export const INK = '#1E1A17'
export const INK2 = '#5A4E43'
export const WASHI = '#F3E9D2'
export const WASHI2 = '#E8DBB9'
export const WASHI3 = '#FBF5E6'
export const SHU = '#C8432B'
export const SHUD = '#A83420'
export const OCHRE = '#C99A3B'
export const MATSU = '#3F6B4A'
export const SAKURA = '#E7A9A2'
export const PRUS = '#2B4C7E'
export const SAND = '#E3C98A'
export const GOLD = '#ECC766'

export const TONE_FILL = {
  matsu: MATSU,
  ochre: OCHRE,
  sakura: SAKURA,
  shu: SHU,
  prussian: PRUS
} as const
