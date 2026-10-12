// Hero outfit 2: sparse layers in stack order (cloak is drawn behind the body by compose).
// Letters: h l b s = ramp tones of the tier, K outline, other letters fixed colours.
import type { Grid } from '../../../_kit/sprite'
import { blank, place } from './base'

export const layers: { name: string; grid: Grid }[] = [
  {
    name: 'cloak',
    grid: place(
      [
        '.........KKKKKKKKKKKKKKKKKKKKKKK..........',
        '........KRRRPRRRRPRRRRPRRRRPRRRRK.........',
        '........KRRPRRRRPRRRRPRRRRPRRRRPK.........',
        '........KRPRRRRPRRRRPRRRRPRRRRPRK.........',
        '.......KRPRRRRPRRRRPRRRRPRRRRPRRRK........',
        '.......KPRRRRPRRRRPRRRRPRRRRPRRRRK........',
        '.......KRRRRPRRRRPRRRRPRRRRPRRRRPK........',
        '.......KRRRPRRRRPRRRRPRRRRPRRRRPRK........',
        '.......KRRPRRRRPRRRRPRRRRPRRRRPRRK........',
        '.......KRPRRRRPRRRRPRRRRPRRRRPRRRRK.......',
        '.......KPRRRRPRRRRPRRRRPRRRRPRRRRPK.......',
        '......KPRRRRPRRRRPRRRRPRRRRPRRRRPRK.......',
        '......KRRRRPRRRRPRRRRPRRRRPRRRRPRRK.......',
        '......KRRRPRRRRPRRRRPRRRRPRRRRPRRRK.......',
        '......KRRPRRRRPRRRRPRRRRPRRRRPRRRRPK......',
        '......KRPRRRRPRRRRPRRRRPRRRRPRRRRPRK......',
        '......KPRRRRPRRRRPRRRRPRRRRPRRRRPRRK......',
        '.....KPRRRRPRRRRPRRRRPRRRRPRRRRPRRRK......',
        '.....KRRRRPRRRRPRRRRPRRRRPRRRRPRRRRK......',
        '.....KRRRPRRRRPRRRRPRRRRPRRRRPRRRRPK......',
        '.....KRRPRRRRPRRRRPRRRRPRRRRPRRRRPRRKK....',
        '....KPPPRRRRPRRRRPRRRRPRRRRPRRRRPRRPPPK...',
        '....KPPPRRRPRRRRPRRRRPRRRRPRRRRPRRRPPPK...',
        '....KPPPRRPRRRRPRRRRPRRRRPRRRRPRRRRPPPK...',
        '....KPPPRPRRRRPRRRRPRRRRPRRRRPRRRRPPPPK...',
        '....KPPPPRRRRPRRRRPRRRRPRRRRPRRRRPRPPPK...',
        '....KPPPRRRRPRRRRPRRRRPRRRRPRRRRPRRPPPK...',
        '....KPPPRRRPRRRRPRRRRPRRRRPRRRRPRRRPPPK...',
        '....KPPPRRPRRRRPRRRRPRRRRPRRRRPRRRRPPPK...',
        '....KPPPRPRRRRPRRRRPRRRRPRRRRPRRRRPPPPK...',
        '...KRPPPPRRRRPRRRRPRRRRPRRRRPRRRRPRPPPK...',
        '...KRPPPRRRRPRRRRPRRRRPRRRRPRRRRPRRPPPK...',
        '...KRPPPRRRPRRRRPRRRRPRRRRPRRRRPRRRPPPK...',
        '...KRPPPRRPRRRRPRRRRPRRRRPRRRRPRRRRPPPK...',
        '..KRPPPPRPRRRRPRRRRPRRRRPRRRRPRRRRPPPPRK..',
        '.KRPRPPPPRRRRPRRRRPRRRRPRRRRPRRRRPRPPPPRK.',
        'KRPRRPPPRRRRPRRRRPRRRRPRRRRPRRRRPRRPPPRRRK',
        '.KKKKPPPKKKKKKKKKKKKKKKKKKKKKKKKKKKPPPKKK.',
        '.....KKK...........................KKK....'
      ],
      3,
      29
    )
  },
  {
    name: 'armour',
    grid: place(
      [
        '........KKKKKKKKKKKKKKKK........',
        '...KKKKKhhhhhhllllllllllKKKKK...',
        '..KhhhhhlbbbbbbbbbbbbbbblllllK..',
        '.KhlbbbbbbbbbbbllbbbbbbbbbbbbbK.',
        'KhlbbbbbbbbbbbbllbbbbbbbbbbbbbbK',
        'KlbbbbbbbbbbbbbllbbbbbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbllbbbbbbbbbbbbbsK',
        '.KbbbbbbbbbbbbbllbbbbbbbbbbbbsK.',
        '..KbbbbbbbbbhhhhhhhhbbbbbbbbsK..',
        '...KlbbbbbbbbbbllbbbbbbbbbbsK...',
        '...KlbbbbbbbbbbllbbbbbbbbbbsK...',
        '...KlbbbbbbbbbbllbbbbbbbbbbsK...',
        '...KlbbbbbbbsbbslbsbbsbbbbbsK...',
        '...KlbbbbbbsbbsllsbbsbbbbbbsK...',
        '...KlbbbbbsbbsblsbbsbbbbbbbsK...',
        '...KlsssbbbbsbbsbbsbbsbbssssK...',
        '....KKKKlbbsbbsbbsbbsbbsKKKK....',
        '.......KlbbbbbbbbbbbbbbsK.......',
        '.......KlbbbbbbbbbbbbbbsK.......',
        '.......KlbbbbbbbbbbbbbbsK.......',
        '.......KlsbbbbbbbbbbbbbsK.......',
        '........KKlbbbbbbbbbbbsK........',
        '.........KlbbbbbbbbbbbsK........',
        '.........KlbbbbbbbbbbbsK........',
        '.........KlbbbbbbbbbbbsK........',
        '.........KlbbbbbbbbbbbsK........',
        '.........KlbbbbbbbbbbbsK........',
        '.........KlbbbbbbbbbbbsK........',
        '.........KlbbbbsssbbbbsK........',
        '.........KlbbbsKKKlbbbsK........',
        '.........KlbbbsK.KlbbbsK........',
        '.........KlbbbsK.KlbbbsK........',
        '.........KlssssK.KlssssK........',
        '..........KKKKK...KKKKK.........'
      ],
      8,
      28
    )
  },
  {
    name: 'belt',
    grid: place(['llllllWWWWllllll', 'llllllWWWWllllll', 'ssssssWWWWssssss'], 16, 45)
  },
  {
    name: 'shield',
    grid: place(
      [
        '.KKKKKKKKKKKK.',
        'KhhhhllllllllK',
        'KlbbbbbbbbbbsK',
        'KlbbbbbbbbbbsK',
        'KlbbbbbbbbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbYYYYYYYYYsK',
        'KlbYYYYYYYYYsK',
        'KlbYYYYYYYYYsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        'KlbbbbYYYbbbsK',
        '.KbbbbYYYbbsK.',
        '..KbbbYYYbsK..',
        '...KlbbbbsK...',
        '...KlbbbbsK...',
        '....KbbbsK....',
        '.....KbsK.....',
        '......KK......'
      ],
      2,
      31
    )
  },
  {
    name: 'helm',
    grid: place(
      [
        '.......KKKKKKK......',
        '.....KKhhhllllKK....',
        '....KhhlbbbbbbllK...',
        '...KhlbbbbbbbbbbbK..',
        '..KhlbbbbbbbbbbbbbK.',
        '.KhlbbbbbbbbbbbbbbbK',
        '.KlbbbbbbbbbbbbbbbsK',
        '.KlbbbbbbbbbbbbbbbsK',
        '.KlbbbbbbbbbbbbbbbsK',
        'KhlbbbbbbbbbbbbbbbsK',
        'KlbbsKKKKKKKKKKKsbsK',
        'KlbsKhhhhhhhhhhhKlsK',
        'KlbsKlllllllllllKlsK',
        'KlbsK...........KlsK',
        'KlbsK...........KlsK',
        'KlssK...........KlsK',
        '.KKK............KKK.'
      ],
      14,
      5
    )
  },
  {
    name: 'plume',
    grid: place(
      [
        '......KKKRK..',
        '...KKKRRRRRK.',
        '.KKRRRPRRRRRK',
        'KRRRRRRRPRRK.',
        'KRRRRRRRRRK..',
        '.KRRYRRRRPK..',
        '.KRRRRRRKK...',
        '..KRRRRK.....',
        '..KRRRRK.....',
        '...KKKK......'
      ],
      20,
      0
    )
  },
  {
    name: 'halo',
    grid: blank()
  }
]
