// Hero base body: 48 x 72 art px, facing front: skin Y (shade O), hair P, undershirt I/Z, trousers Z/I, boots P, outline K.
import type { Grid } from '../../../_kit/sprite'

export const HERO_W = 48
export const HERO_H = 72

/** A blank 48 x 72 layer. */
export function blank(): Grid {
  return Array.from({ length: HERO_H }, () => '.'.repeat(HERO_W))
}

/** Put sparse rows at (x, y) on a blank 48 x 72 layer. */
export function place(rows: readonly string[], x: number, y: number): Grid {
  const out = blank().map((r) => r.split(''))
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '.') out[y + j][x + i] = row[i]
    }
  })
  return out.map((r) => r.join(''))
}

/** Body, frame 1. */
export const base: Grid = place(
  [
    '...........KKKKK..........',
    '.........KKPPPPPKK........',
    '........KPPPPPPPPPK.......',
    '.......KPPPPPPPPPPPK......',
    '......KPPPPPPPPPPPPPK.....',
    '.....KPPPPPPPPPPPPPPPK....',
    '.....KPYYYYPPYYPYYYYPK....',
    '....KPPYYYYYYYYYYYYYPPK...',
    '....KPPYYYYYYYYYYYYYPPK...',
    '....KPPYYYYYYYYYYYYYPPK...',
    '....KPPYYYYYYYYYYYYYPPK...',
    '....KPPYYKYYYYYYYKYYPPK...',
    '....KYYYYYYYYYYYYYYYYOK...',
    '....KYYYYYYYYYYYYYYYYOK...',
    '.....KYYYYYYYYYYYYYYYK....',
    '.....KYYYYYYOOYYYYYYOK....',
    '......KYYYYYYYYYYYYOK.....',
    '.......KOYYYYYYYYYOK......',
    '........KOOOYYYOOOK.......',
    '.........KKOOOOOKK........',
    '.....KKKKKKOOOOKKKKKK.....',
    '....KIIIIIIOOOOIIIZZZK....',
    '.KKKKIIIIIIOOOOIIIZZZKKKK.',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KIIIIIIIIIIIIIIIIIZZZIIIIK',
    'KYYYOIIIIIIIIIIIIIZZZYYYOK',
    'KYYYOIIIIIIIIIIIIIZZZYYYOK',
    'KYYYOIIIIIIIIIIIIIZZZYYYOK',
    'KYYYOIIIIIIIIIIIIIZZZYYYOK',
    'KYYYOIIIIIIIIIIIIIZZZYYYOK',
    'KYYYOIIIIIIIIIIIIIZZZYYYOK',
    'KYYYOPPPPPPPYYPPPPPPPYYYOK',
    'KYYYOPPPPPPPYYPPPPPPPYYYOK',
    'KOOOOPPPPPPPYYPPPPPPPOOOOK',
    '.KKKKKZZZZIIZZZZZZIIKKKKK.',
    '.....KZZZZIIZZZZZZIIK.....',
    '.....KZZZZIIZZZZZZIIK.....',
    '.....KZZZZIIZZZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KZZZZIIKKZZZZIIK.....',
    '.....KPPPPPPKKPPPPPPK.....',
    '....KPPPPPPPKKPPPPPPPK....',
    '....KPPPPPPPKKPPPPPPPK....',
    '...KPPPPPPPPKKPPPPPPPPK...',
    '...KPPPPPPPPKKPPPPPPPPK...',
    '...KIIIIIIIIKKIIIIIIIIK...',
    '....KKKKKKKK..KKKKKKKK....'
  ],
  11,
  8
)
