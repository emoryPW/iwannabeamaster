// Skills window (scr/mastery 1.1): one row per top-level goal, a roving list that selects the node in the tree.
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Id } from '@shared/types'
import type { SkillsView } from '@shared/questViews'
import { BranchMark, Panel } from '@renderer/skins'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { useFmt } from './format'

export interface SkillsWindowProps {
  skills: SkillsView
  selectedId: Id
  /** Enter or click on a row: select the node, show the Outline and focus its row. */
  onSelect: (id: Id) => void
}

export function SkillsWindow({
  skills,
  selectedId,
  onSelect
}: SkillsWindowProps): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  const refs = useRef(new Map<Id, HTMLButtonElement>())
  const [current, setCurrent] = useState<Id | null>(null)
  const rows = skills.rows
  const active =
    rows.find((r) => r.id === current)?.id ??
    rows.find((r) => r.id === selectedId)?.id ??
    rows[0]?.id

  const move = (to: number): void => {
    const target = rows[Math.max(0, Math.min(rows.length - 1, to))]
    if (!target) return
    setCurrent(target.id)
    refs.current.get(target.id)?.focus()
  }
  const onKeyDown = (e: React.KeyboardEvent, index: number): void => {
    const to =
      e.key === 'ArrowDown'
        ? index + 1
        : e.key === 'ArrowUp'
          ? index - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? rows.length - 1
              : null
    if (to === null) return
    e.preventDefault()
    move(to)
  }

  return (
    <Panel
      level={3}
      title={t('skills.title')}
      actions={
        <span className="pq-skills-formula pq-text" title={t('skills.formula')}>
          {t('skills.formula')}
        </span>
      }
      testId="skills-window"
      className="pq-mastery-skills"
    >
      <div className="pq-skills-body">
        {rows.length === 0 && skills.unsortedSec <= 0 ? (
          <p className="pq-skills-empty pq-read" data-testid="skills-empty">
            {t('skills.empty')}
          </p>
        ) : (
          <ul className="pq-skills-list" aria-label={t('skills.label')}>
            {rows.map((r, i) => (
              <li key={r.id}>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) refs.current.set(r.id, el)
                    else refs.current.delete(r.id)
                  }}
                  className="pq-skill-row"
                  data-testid={`skill-row-${r.id}`}
                  data-selected={r.id === selectedId ? '' : undefined}
                  data-archived={r.archived ? '' : undefined}
                  tabIndex={r.id === active ? 0 : -1}
                  aria-label={t('skills.row', { title: r.title })}
                  onFocus={() => setCurrent(r.id)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  onClick={() => onSelect(r.id)}
                >
                  <BranchMark
                    branch={{ index: r.index, title: r.title, color: r.color }}
                    size="row"
                  />
                  <b className="pq-skill-name pq-text" title={r.title}>
                    {r.title}
                  </b>
                  <span className="pq-skill-lv pq-text pq-figs">
                    {t('common:level.short', { level: r.level.level })}
                  </span>
                  <span className="pq-skill-hours pq-text pq-figs">
                    {fmt.hoursFloor(r.rolledSec)}
                  </span>
                  <span className="pq-skill-bar">
                    <ProgressBar
                      value={r.level.intoSec}
                      max={r.level.spanSec}
                      label={t('skills.bar', { title: r.title, next: r.level.level + 1 })}
                      variant="blocks"
                      segments={10}
                      size="S"
                    />
                    <span className="pq-skill-togo pq-text pq-sheet-soft">
                      {t('skills.toLevel', {
                        time: fmt.hoursCeil(r.level.remainingSec),
                        next: r.level.level + 1
                      })}
                    </span>
                  </span>
                  <span className="pq-skill-pct pq-text pq-figs">
                    {fmt.pctSpaced(r.level.fraction)}
                  </span>
                </button>
              </li>
            ))}
            {skills.unsortedSec > 0 ? (
              <li className="pq-skill-unsorted pq-text" data-testid="skills-unsorted">
                <span>{t('skills.unsorted')}</span>
                <span className="pq-figs">{fmt.hoursFloor(skills.unsortedSec)}</span>
              </li>
            ) : null}
          </ul>
        )}
        <p className="pq-skills-total" title={t('skills.totalHelp')}>
          <span className="pq-text">{t('skills.total')}</span>{' '}
          <span className="pq-head pq-figs" data-testid="skills-total">
            {skills.total}
          </span>
          <span className="pq-text pq-sheet-soft pq-skills-help">{t('skills.totalHelp')}</span>
        </p>
      </div>
    </Panel>
  )
}
