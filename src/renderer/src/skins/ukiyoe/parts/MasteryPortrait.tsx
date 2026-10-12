// Ukiyo-e MasteryPortrait: the traveller. hud and token are the framed bust print, hero the full figure, sheet the
// character sheet print. The effective cosmetic look recolours face, hair and hat; the outfit tier recolours the robe.
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { useSkin } from '../../context'
import type { MasteryPortraitProps } from '../../types'
import { travellerLook } from '../model'
import { TravellerBust, TravellerPrint } from '../scene/Prints'
import { TravellerFigure } from '../scene/Traveller'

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
  const look = travellerLook(cosmetics ?? ctxLook ?? (pure ? DEFAULT_COSMETICS : undefined))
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
      <TravellerPrint look={look} tier={tier} />
    ) : size === 'hero' ? (
      <TravellerFigure look={look} tier={tier} />
    ) : (
      <TravellerBust look={look} tier={tier} />
    )
  if (size === 'sheet')
    return (
      <div
        className="uk-portrait"
        {...attrs}
        {...(label ? { role: 'group', 'aria-label': label } : {})}
      >
        {art}
      </div>
    )
  // The other sizes are decorative: a label never turns them into images.
  return (
    <span className="uk-portrait" {...attrs} aria-hidden="true">
      {art}
    </span>
  )
}

export const part = { name: 'MasteryPortrait', component: MasteryPortrait }
