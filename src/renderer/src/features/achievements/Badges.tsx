// Practice badges (L3; scr/achievements): six badges, each with its material art, count and progress to the next
// material; a collapsible ladder of the 11 materials and a table alternative. Copy is all from `materials`.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { IconName } from '@shared/iconNames'
import { MATERIAL_IDS, MATERIAL_THRESHOLDS, type MaterialId } from '@shared/materials'
import type { BadgesView, BadgeView } from '@shared/questViews'
import { useReducedMotion } from '@renderer/feel'
import { usePrefs } from '@renderer/data'
import { Panel } from '@renderer/skins'
import { MaterialBadge } from '@renderer/skins/parts'
import { Button } from '@renderer/ui/Button'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { remainingText, type TFn } from './badgeText'

/** Material names never break across lines ("Grand Master"): spaces become no-break spaces in the card text. */
const nbsp = (s: string): string => s.replace(/ /g, '\u00A0')
import { BadgesTable } from './BadgesTable'
import { BadgeLadder } from './BadgeLadder'

type T = TFn

/** Which icon marks which badge (no two alike, so badges of one material still tell apart). */
export const BADGE_EMBLEM: Record<BadgeView['id'], IconName> = {
  'practice-day': 'glyph.calendar',
  'long-day': 'glyph.sun',
  focus: 'glyph.hourglass',
  'plan-day': 'ui.check',
  benchmark: 'nav.benchmarks',
  cleared: 'nav.achievements'
}

export function Badges({ view }: { view: BadgesView }): React.JSX.Element {
  const { t } = useTranslation('materials')
  const [prefs] = usePrefs()
  const system = useReducedMotion(prefs.reduceMotion === 'on')
  const reduceMotion = prefs.reduceMotion === 'off' ? false : system
  const [focus, setFocus] = useState<BadgeView['id']>(view.badges[0]?.id ?? 'practice-day')
  const [ladder, setLadder] = useState(false)
  const [table, setTable] = useState(false)
  const tt = t as unknown as T
  // The card's "N more for <Material>" keeps a material name on one line.
  const cardT: TFn = (key, opts) =>
    key.startsWith('material.') ? nbsp(tt(key, opts)) : tt(key, opts)
  const focused = view.badges.find((b) => b.id === focus) ?? view.badges[0]
  const rungs: { id: MaterialId; at: number }[] = MATERIAL_IDS.map((id, i) => ({
    id,
    at: MATERIAL_THRESHOLDS[i] ?? 0
  }))

  return (
    <Panel level={2} title={t('title')} testId="badges" win="badges" className="pq-bdg">
      <p className="pq-bdg-lead">{t('section')}</p>
      <ul className="pq-bdg-grid">
        {view.badges.map((b) => {
          const name = t(`badge.${b.id}.name`)
          const matName = b.material ? t(`material.${b.material}`) : t('none')
          return (
            <li key={b.id} className="pq-bdg-cell">
              <div
                data-testid={`badge-${b.id}`}
                className="pq-bdg-card"
                data-focus={focus === b.id ? '' : undefined}
                onClick={() => setFocus(b.id)}
              >
                <MaterialBadge
                  art={b.material}
                  mode={b.material ? 'idle' : 'static'}
                  size="card"
                  label={`${name}: ${matName}`}
                  emblem={BADGE_EMBLEM[b.id]}
                  reduceMotion={reduceMotion}
                  quiet={prefs.quiet}
                />
                <button
                  type="button"
                  className="pq-bdg-name pq-head"
                  aria-pressed={focus === b.id}
                  onClick={() => setFocus(b.id)}
                >
                  {name}
                </button>
                <span className="pq-bdg-rule">{t(`badge.${b.id}.rule`)}</span>
                <span className="pq-bdg-count" data-testid={`badge-count-${b.id}`}>
                  {b.count > 0 ? t('count', { count: b.count }) : t('none')}
                </span>
                {b.material && <span className="pq-bdg-mat">{matName}</span>}
                <span className="pq-bdg-next">{remainingText(cardT, b)}</span>
                <ProgressBar
                  value={b.progress}
                  max={1}
                  label={t('progress', { badge: name })}
                  variant="blocks"
                  segments={10}
                  size="S"
                />
              </div>
            </li>
          )
        })}
      </ul>
      <div className="pq-bdg-tools">
        <Button
          variant="ghost"
          data-testid="badge-ladder-toggle"
          aria-expanded={ladder}
          aria-controls="badge-ladder"
          onClick={() => setLadder((v) => !v)}
        >
          {t(ladder ? 'ladder.hide' : 'ladder.show')}
        </Button>
        <Button
          variant="ghost"
          data-testid="badges-table-toggle"
          aria-expanded={table}
          aria-controls="badges-table"
          onClick={() => setTable((v) => !v)}
        >
          {t(table ? 'table.hide' : 'table.show')}
        </Button>
      </div>
      {ladder && focused && <BadgeLadder rungs={rungs} badge={focused} />}
      {table && <BadgesTable view={view} tt={tt} />}
    </Panel>
  )
}
