// Fallback CelebrationArt: the classic Bonsai, RankSigil, Flame and Medal by kind (SK 4.3).
// Quiet text mode shows no picture; the art never uses a canvas.
// Direct paths, not the visuals barrel: the barrel re-exports TreeGraph, which imports skin parts (import cycle).
import { Bonsai, Flame, Medal, RankSigil } from '@renderer/visuals/Svgs'
import type { CelebrationArtProps } from '../types'

function CelebrationArt({
  kind,
  tier,
  label,
  rankIndex,
  days,
  glyph,
  progress,
  quiet
}: CelebrationArtProps): React.JSX.Element | null {
  if (quiet) return null
  switch (kind) {
    case 'light':
      return null
    case 'rankUp':
      return <RankSigil rank={rankIndex ?? 0} size={120} label={label} />
    case 'streak':
      return <Flame days={days ?? 1} size={120} label={label} />
    case 'master':
      return <Bonsai seed="grand" hours={10000} size={160} label={label} />
    case 'planted':
      return (
        <Bonsai seed="planted" hours={Math.round((progress ?? 0) * 450)} size={160} label={label} />
      )
    case 'levelUp':
      return <Medal tier={tier} glyph="star" label={label} size={120} />
    case 'achievement':
      if (rankIndex !== undefined) return <RankSigil rank={rankIndex} size={120} label={label} />
      return <Medal tier={tier} glyph={glyph ?? 'star'} size={120} label={label} />
  }
}

export const part = { name: 'CelebrationArt', component: CelebrationArt }
