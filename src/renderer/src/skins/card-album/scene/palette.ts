// The card album's inks as literals for the SVG art (same hex values as tokens.css): static illustration in a
// dark-only skin, kept here because SVG attributes cannot read a theme cheaply.
export const INK = '#25201A'
export const INK2 = '#5B5240'
export const CREAM = '#F4ECDA'
export const CREAM_DIM = '#E4D9BC'
export const CREAM_LOW = '#D8CDB0'
export const FELT = '#0F3D35'
export const FELT_DEEP = '#0A2B26'
export const CORAL = '#F06A5A'
export const LEMON = '#F3C53A'
export const MINT = '#46B890'
export const LAV = '#B09DEE'
export const ORANGE = '#F08A2C'
export const WOOD = '#5B3A22'
export const GOLD = '#C79A3A'

/** The five candy fills the rank cards and the bust backgrounds cycle through. */
export const CANDY = [CORAL, LEMON, MINT, LAV, ORANGE] as const
export const CANDY_NAMES = ['coral', 'lemon', 'mint', 'lav', 'orange'] as const
export type CandyName = (typeof CANDY_NAMES)[number]
