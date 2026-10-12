// Hero outfit 0: sparse layers in stack order (cloak is drawn behind the body by compose).
// Letters: h l b s = ramp tones of the tier, K outline, other letters fixed colours.
import type { Grid } from '../../../_kit/sprite'
import { blank, place } from './base'

export const layers: { name: string; grid: Grid }[] = [
  {
    name: 'cloak',
    grid: blank()
  },
  {
    name: 'armour',
    grid: place(
      [
        '.....KKKKKK....KKKKKK.....',
        '.KKKKhhllllK..KhhllllKKKK.',
        'KhhhhlbbbbbbKKhlbbbbbllllK',
        'KlbbbbbbbbbblllbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbbbbbbbbbbsK',
        'KlsssbbbbbbbbbbbbbbbbssssK',
        '.KKKKlbbbbbbbbbbbbbbsKKKK.',
        '....KlbbbbbbbbbbbbbbsK....',
        '....KlbbbbbbbbbbbbbbsK....',
        '....KlbbbbbbbbbbbbbbsK....',
        '....KlbbbbbbbbbbbbbbsK....',
        '....KlbbbbbbbbbbbbbbsK....',
        '....KlbbbbbbbbbbbbbbsK....',
        '....KlbbbbbbbbbbbbbbsK....',
        '....KlbbbbbbbbbbbbbbsK....',
        '...KhlbbbbbbbbbbbbbbbbK...',
        '..KllbsbbsbbsbbsbbsbbsbK..',
        '...KbsKbsKbsKbsKbsKbsKbK..',
        '....KK.KK.KK.KK.KK.KK.K...'
      ],
      11,
      28
    )
  },
  {
    name: 'belt',
    grid: place(['IIIIIIIIIISSIIIIIIII', 'IIIIIIIIIISSIIIIIIII'], 16, 45)
  },
  {
    name: 'shield',
    grid: place(
      [
        '.KK....',
        'KhlK...',
        'KhhK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsYYYO',
        'KlsYYYO',
        'KlsYYYO',
        'KlsYYYO',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        'KlsK...',
        '.KK....'
      ],
      9,
      21
    )
  },
  {
    name: 'helm',
    grid: place(
      [
        '...........K..........',
        '..........KlK.........',
        '........KKhsKKK.......',
        '.....KKKhhlblllKKK....',
        '....KhhhlbbbbbblllK...',
        '...KhlbbbbbbbbbbbbbK..',
        '..KhlbbbbbbbbbbbbbbbK.',
        '.KhlbbbbbbbbbbbbbbbbbK',
        'KhlbbbbbbbbbbbbbbbbbsK',
        'KlbbbbbbbbbbbbbbbbbbsK',
        'KlsssssssssssssssssssK',
        '.KKKKKKKKKKKKKKKKKKKK.'
      ],
      13,
      4
    )
  },
  {
    name: 'plume',
    grid: blank()
  },
  {
    name: 'halo',
    grid: blank()
  }
]
