// Danqing MasteryPortrait: the scholar. hud and token are the bust in a round moon gate, hero the full figure, sheet the
// character sheet print. The effective cosmetic look recolours face, hair and crown; the outfit tier changes the robe.
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { useSkin } from '../../context'
import type { MasteryPortraitProps } from '../../types'
import { scholarLook } from '../model'
import { ScholarBust, ScholarFigure, ScholarPrint } from '../scene/Scholar'

function MasteryPortrait({
  hero,
  size,
  label,
  cosmetics,
  preview = false
}: MasteryPortraitProps): React.JSX.Element {
  const ctxLook = useSkin().cosmetics ?? undefined
  // The look is used for a real hero or an explicit preview; a missing hero stays a flat silhouette otherwise.
  const pure = hero === null && preview
  const drawn = hero !== null || pure
  const look = scholarLook(cosmetics ?? ctxLook ?? (pure ? DEFAULT_COSMETICS : undefined))
  const tier = hero?.outfit.tier ?? 1
  const archived = hero?.archived === true
  const attrs = {
    'data-size': size,
    'data-tier': tier,
    'data-silhouette': drawn ? undefined : '',
    'data-archived': archived ? '' : undefined
  }
  const art =
    size === 'sheet' ? (
      <ScholarPrint look={look} tier={tier} />
    ) : size === 'hero' ? (
      <ScholarFigure look={look} tier={tier} />
    ) : (
      <ScholarBust look={look} tier={tier} />
    )
  if (size === 'sheet')
    return (
      <div
        className="dq-portrait"
        {...attrs}
        {...(label ? { role: 'group', 'aria-label': label } : {})}
      >
        {art}
      </div>
    )
  // The other sizes are decorative: a label never turns them into images.
  return (
    <span className="dq-portrait" {...attrs} aria-hidden="true">
      {art}
    </span>
  )
}

export const part = { name: 'MasteryPortrait', component: MasteryPortrait }
