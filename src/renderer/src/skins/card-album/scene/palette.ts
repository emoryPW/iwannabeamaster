// The card album's inks as literals for the SVG art (same hex values as tokens.css): static illustration in a
// dark-only skin, kept here because SVG attributes cannot read a theme cheaply.
export const INK = '#191D24'
export const INK2 = '#4F5560'
export const CREAM = '#F7F3E8'
export const CREAM_DIM = '#E9E2CF'
export const CREAM_LOW = '#DAD1B9'
export const FELT = '#1F2733'
export const FELT_DEEP = '#161D27'
export const CORAL = '#CF6A58'
export const LEMON = '#DDBF72'
export const MINT = '#62B3AE'
export const LAV = '#A798CC'
export const ORANGE = '#E3905A'
export const WOOD = '#5B3A22'
export const GOLD = '#C8A65F'
export const TEAL = '#3D8D8A'
export const PURPLE = '#8477AD'

/** The five candy fills the rank cards and the bust backgrounds cycle through. */
export const CANDY = [CORAL, LEMON, MINT, LAV, ORANGE] as const
export const CANDY_NAMES = ['coral', 'lemon', 'mint', 'lav', 'orange'] as const
export type CandyName = (typeof CANDY_NAMES)[number]
