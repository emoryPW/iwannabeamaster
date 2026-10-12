// Danqing material art (task S4): the 11 materials of the badge ladder as Eastern objects in their finish: a silver
// ingot, gold bars, a diamond-cut crystal, an obsidian lacquer slab with red cracks, a purple crystal cluster, a star
// map, a cinnabar-and-gold seal (master), a gilt jade medallion (grand master), a phoenix (legend), a jade dragon
// (myth) and a prismatic armillary sphere (eternal). Every colour is a per-material token `--mat-<id>-<n>`
// (materials.css) used through `stop-color`, `fill` and `stroke`, so the finishes follow the tokens.
// Note: materials.css names the cinnabar finish `grandmaster` and the jade finish `master` (the mockup's ladder);
// the seal of the master badge therefore reads the cinnabar tokens of `--mat-grandmaster-*` and the grand master
// medallion the jade tokens of `--mat-master-*`. Decorative: the badge names itself (aria-label).
import { useId } from 'react'
import type { MaterialArtId } from '../../types'
import { Gradient, type Finish } from './material-kit'
import { FINISH_A } from './material-a'
import { FINISH_B } from './material-b'
import { BadgeSubject } from './badgeSubjects'

const FINISH = { ...FINISH_A, ...FINISH_B } as Record<MaterialArtId, Finish>

/** One material as an object; the viewBox is 100 x 100 and every object is centred in it. */
export function MaterialArt({
  art,
  emblem
}: {
  art: MaterialArtId
  emblem?: string | undefined
}): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const f = FINISH[art]
  const id = (n: string): string => `dq-face-${n}${uid}`
  return (
    <svg
      className="dq-mat-art"
      data-material={art}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      {f.grads.length > 0 && (
        <defs>
          {f.grads.map((gr) => (
            <Gradient key={gr.name} id={id(gr.name)} grad={gr} />
          ))}
        </defs>
      )}
      {f.draw((n) => `url(#${id(n)})`)}
      <BadgeSubject emblem={emblem} />
    </svg>
  )
}

/** The empty socket: an unlit lacquer outline of a round plate with a dotted rim, no colour. */
export function MaterialSocket(): React.JSX.Element {
  return (
    <svg className="dq-mat-socket" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle className="dq-mat-lit" cx="48.6" cy="48.6" r="40" />
      <circle className="dq-mat-shade" cx="51.4" cy="51.4" r="40" />
      <circle className="dq-mat-blind" cx="50" cy="50" r="40" />
    </svg>
  )
}
