// Landscape geometry of the home painting: the two ridge lines and the seeded texture strokes drawn from them.
import { cun, flagstones, moss, ripples, smooth, type Pt } from './paint'

export const FAR: readonly Pt[] = [
  [-10, 150],
  [26, 132],
  [52, 116],
  [78, 128],
  [100, 98],
  [126, 70],
  [146, 84],
  [166, 64],
  [190, 98],
  [216, 118],
  [246, 104],
  [282, 134],
  [318, 150],
  [346, 122],
  [376, 96],
  [404, 66],
  [438, 38],
  [464, 54],
  [490, 40],
  [522, 80],
  [552, 100],
  [584, 126],
  [612, 108],
  [646, 90],
  [680, 102],
  [714, 92]
]
export const MID: readonly Pt[] = [
  [-10, 206],
  [30, 190],
  [64, 200],
  [100, 176],
  [140, 186],
  [176, 170],
  [210, 190],
  [250, 200],
  [292, 184],
  [334, 196],
  [372, 176],
  [410, 190],
  [448, 210],
  [490, 198],
  [532, 214],
  [574, 196],
  [612, 206],
  [652, 190],
  [714, 204]
]
export const FAR_BASE = 222
export const MID_BASE = 268

export const FAR_CUN = cun(FAR, { count: 150, len: [14, 46], floor: 214, seed: 11, lean: 0.1 })
export const FAR_MOSS = moss(FAR, 70, 12, 14)
export const MID_CUN = cun(MID, { count: 120, len: [10, 34], floor: 262, seed: 21, lean: -0.08 })
export const MID_MOSS = moss(MID, 130, 22, 12)
export const RIPPLES = ripples(0, 270, 704, 24, 70, 31)
export const RIPPLES_NEAR = ripples(0, 286, 704, 10, 26, 32)
export const STONES = flagstones(300, 303, 404, 43, 3, 41)
export const LEFT_STONES = flagstones(0, 306, 300, 40, 3, 42)
export const FAR_EDGE = smooth(FAR)
export const MID_EDGE = smooth(MID)

export const WASH_FAR = 'M-10 150L714 92'
