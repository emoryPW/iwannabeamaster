// Gallery: every celebration kind and the 19 camp setup frames (dev and capture only).
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { SkinProvider } from '../../SkinProvider'
import type { CelebrationArtProps } from '../../types'
import { Stage } from './Stage'

const base: CelebrationArtProps = {
  kind: 'rankUp',
  tier: 3,
  label: 'Gallery',
  reduceMotion: false,
  quiet: false
}

const KINDS: readonly CelebrationArtProps[] = [
  { ...base, kind: 'rankUp', rankIndex: 3, outfitTier: 1, regionIndex: 3, outfitChanged: true },
  { ...base, kind: 'rankUp', rankIndex: 7, outfitTier: 2, regionIndex: 7 },
  { ...base, kind: 'master', tier: 4, rankIndex: 11 },
  { ...base, kind: 'levelUp', level: 20, rankIndex: 4 },
  { ...base, kind: 'achievement', tier: 2, glyph: 'star' },
  { ...base, kind: 'streak', tier: 3, days: 25 },
  { ...base, kind: 'streak', tier: 3, days: 9 },
  { ...base, kind: 'streak', tier: 4, days: 24 }
]

export function CelebrationGallery(): React.JSX.Element {
  return (
    <I18nextProvider i18n={createI18n('en')}>
      <SkinProvider skin="pixel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 16 }}>
          {KINDS.map((k, i) => (
            <Stage key={i} {...k} />
          ))}
          {Array.from({ length: 19 }, (_, s) => (
            <Stage key={`p${s}`} {...base} kind="planted" progress={s / 18} label={`Camp ${s}`} />
          ))}
        </div>
      </SkinProvider>
    </I18nextProvider>
  )
}
