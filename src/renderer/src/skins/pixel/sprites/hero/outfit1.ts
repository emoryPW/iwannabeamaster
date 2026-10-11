// Hero outfit 1: sparse layers in stack order (cloak is drawn behind the body by compose).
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
        'KhhhhlbsbsbsKKhlbsbsbllllK',
        'KlsbsbsbsbsblllbsbsbsbsbsK',
        'KlbsbsbsbsbsbsbsbsbsbsbssK',
        'KlsbsbsbsbsbsbsbsbsbsbsbsK',
        'KlbsbsbsbsbsbsbsbsbsbsbssK',
        'KlsbsbsbsbsbsbsbsbsbsbsbsK',
        'KlbsbsbsbsbsbsbsbsbsbsbssK',
        'KlsbsbsbsbsbsbsbsbsbsbsbsK',
        'KlbsbsbsbsbsbsbsbsbsbsbssK',
        'KlsbsbsbsbsbsbsbsbsbsbsbsK',
        'KlbsbsbsbsbsbsbsbsbsbsbssK',
        'KlsbsbsbsbsbsbsbsbsbsbsbsK',
        'KlbsbsbsbsbsbsbsbsbsbsbssK',
        'KlsssbsbsbsbsbsbsbsbsssssK',
        '.KKKKlbsbsbsbsbsbsbssKKKK.',
        '....KlsbsbsbsbsbsbsbsK....',
        '....KlbsbsbsbsbsbsbssK....',
        '....KlsbsbsbsbsbsbsbsK....',
        '...KhlbsbsbsbsbsbsbsbsK...',
        '...KlbsbsbsbsbsbsbsbssK...',
        '..KhlsbsbsbsbsbsbsbsbsbK..',
        '..KlsbsbsbsbsbsbsbsbsbsK..',
        '..KlbsbsbsbsbsbsbsbsbssK..',
        '...KbKbKbKbKbKbKbKbKbKbK..',
        '....K.K.K.K.K.K.K.K.K.K...'
      ],
      11,
      28
    )
  },
  {
    name: 'belt',
    grid: place(['llllllhhhhllllll', 'llllllhhhhllllll', 'sssssshhhhssssss'], 16, 45)
  },
  {
    name: 'shield',
    grid: place(
      [
        '.....KKKKK.....',
        '....KhhlllK....',
        '...KhlbbbbbK...',
        '..KhlbbbbbbbK..',
        '.KhlbbbbbbbbbK.',
        '.KlbbbbbbbbbsK.',
        'KhlbbbbRbbbbbbK',
        'KlbbbbRRRbbbbsK',
        'KlbbbbRRRbbbbsK',
        'KlbbbbRRRbbbbsK',
        'KlbbbbbRbbbbbsK',
        '.KlbbbbbbbbbsK.',
        '.KlbbbbbbbbbsK.',
        '..KbbbbbbbbsK..',
        '...KbbbbbbsK...',
        '....KbssssK....',
        '.....KKKKK.....'
      ],
      2,
      35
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
        'KhhhhhhhhhhhhhhhhhhK',
        'KlsKKKKKKlsKKKKKKlsK',
        'KlsK....KlsK....KlsK',
        'KlsK....KlsK....KlsK',
        '.KK.....KKKK.....KK.',
        '....................',
        '....................',
        '....................'
      ],
      14,
      5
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
