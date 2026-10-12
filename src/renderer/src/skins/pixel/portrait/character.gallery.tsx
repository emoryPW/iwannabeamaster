// Gallery: the character look art (six faces, eight accessories, full figures). Dev and capture only.
// Pure pixel grids from the production sprites; nothing here reads or claims real progress data.
import {
  ACCESSORY_IDS,
  DEFAULT_COSMETICS,
  FACE_IDS,
  type AccessoryId,
  type CosmeticsSelection,
  type FaceId
} from '@shared/cosmetics'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { RampId } from '../../_kit/palette'
import { gridWidth, type Grid } from '../../_kit/sprite'
import { cosmeticVars } from '../sprites/cosmetics'
import { compose, type HeroTier } from '../sprites/hero'
import { portraitFor, tokenFor, type BustTier } from '../sprites/bust'

const RAMPS: readonly RampId[] = ['t1', 't2', 't3', 't4']
const FACE_ZH: Readonly<Record<FaceId, string>> = {
  soft: '柔和',
  bright: '明亮',
  calm: '平静',
  focused: '专注',
  playful: '俏皮',
  masked: '蒙面'
}
const ACCESSORY_ZH: Readonly<Record<AccessoryId, string>> = {
  none: '无',
  'cloth-knot': '布结',
  'leaf-pin': '叶针',
  'bell-tassel': '铃穗',
  'sky-tassel': '天穗',
  'silver-moon': '银月',
  'crystal-star': '晶星',
  'amethyst-orbit': '紫晶环'
}

const times = (g: Grid, k: number): React.CSSProperties => ({
  width: `calc(${gridWidth(g) * k} * var(--px))`,
  height: `calc(${g.length * k} * var(--px))`
})
const frame: React.CSSProperties = {
  background: 'var(--pq-navy)',
  padding: 16,
  display: 'grid',
  gap: 16,
  maxWidth: 1280,
  boxSizing: 'border-box'
}
const row: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 16,
  alignItems: 'flex-end'
}
const card: React.CSSProperties = { display: 'grid', gap: 6, justifyItems: 'center', maxWidth: 140 }
const caption: React.CSSProperties = {
  color: 'var(--ink)',
  font: '14px/1.3 system-ui, sans-serif',
  textAlign: 'center',
  margin: 0
}
const title: React.CSSProperties = { ...caption, textAlign: 'left', fontWeight: 700 }

const look = (o: Partial<CosmeticsSelection>): CosmeticsSelection => ({
  ...DEFAULT_COSMETICS,
  ...o
})

function Cap({ zh, id }: { zh: string; id: string }): React.JSX.Element {
  return (
    <p style={caption}>
      {zh}
      <br />
      <code>{id}</code>
    </p>
  )
}

/** The six faces on the default hair and skin with no accessory: portrait, token and open/closed eyes. */
export function FaceGallery({ tier = 1 }: { tier?: BustTier }): React.JSX.Element {
  return (
    <div style={frame}>
      <p style={title}>六种表情 six faces (soft hair, warm skin, no accessory)</p>
      <div style={row}>
        {FACE_IDS.map((face) => {
          const l = look({ face })
          return (
            <div key={face} style={{ ...card, ...cosmeticVars(l) }}>
              <PixelSprite
                grid={portraitFor(tier, null, l)}
                ramp={RAMPS[tier]}
                style={times(portraitFor(tier, null, l), 3)}
              />
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <PixelSprite
                  grid={portraitFor(tier, null, l, 'closed')}
                  ramp={RAMPS[tier]}
                  style={times(portraitFor(tier, null, l, 'closed'), 1)}
                />
                <PixelSprite
                  grid={tokenFor(tier, null, l)}
                  ramp={RAMPS[tier]}
                  style={times(tokenFor(tier, null, l), 2)}
                />
              </div>
              <Cap zh={FACE_ZH[face]} id={face} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** The eight accessories on the bust and the hero chest, lowest to highest. */
export function AccessoryGallery({ tier = 2 }: { tier?: HeroTier }): React.JSX.Element {
  return (
    <div style={frame}>
      <p style={title}>八件饰品 eight accessories (hero chest and bust)</p>
      <div style={row}>
        {ACCESSORY_IDS.map((accessory) => {
          const l = look({ accessory })
          const chest = compose(tier, 1, null, l)
            .slice(26, 44)
            .map((r) => r.slice(8, 40))
          return (
            <div key={accessory} style={{ ...card, ...cosmeticVars(l) }}>
              <PixelSprite
                grid={portraitFor(tier, null, l)}
                ramp={RAMPS[tier]}
                style={times(portraitFor(tier, null, l), 3)}
              />
              <PixelSprite grid={chest} ramp={RAMPS[tier]} style={times(chest, 2)} />
              <Cap zh={ACCESSORY_ZH[accessory]} id={accessory} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

const FIGURES: readonly {
  zh: string
  tier: HeroTier
  rank: number | null
  l: CosmeticsSelection
}[] = [
  { zh: '低阶 默认', tier: 0, rank: null, l: look({}) },
  {
    zh: '低阶 俏皮 卷发',
    tier: 0,
    rank: null,
    l: look({ face: 'playful', hair: 'curly', skin: 'deep', accessory: 'leaf-pin' })
  },
  { zh: '宗师 默认', tier: 3, rank: 11, l: look({}) },
  {
    zh: '宗师 蒙面 束发',
    tier: 3,
    rank: 11,
    l: look({ face: 'masked', hair: 'tied', skin: 'light', accessory: 'amethyst-orbit' })
  }
]

/** Representative full figures at the lowest outfit and at the master regalia. */
export function FigureGallery(): React.JSX.Element {
  return (
    <div style={frame}>
      <p style={title}>全身 full figures (low rank and master)</p>
      <div style={row}>
        {FIGURES.map(({ zh, tier, rank, l }) => {
          const g = compose(tier, 1, rank, l)
          return (
            <div key={zh} style={{ ...card, maxWidth: 220, ...cosmeticVars(l) }}>
              <PixelSprite grid={g} ramp={RAMPS[tier]} style={times(g, 2)} />
              <Cap zh={zh} id={`${l.face} / ${l.hair} / ${l.skin} / ${l.accessory}`} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function CharacterGallery(): React.JSX.Element {
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 1280 }}>
      <FaceGallery />
      <AccessoryGallery />
      <FigureGallery />
    </div>
  )
}
