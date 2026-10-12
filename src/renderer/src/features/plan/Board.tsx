// The Quest board window (scr/plan 1.1, 2, 4): the week at a glance as seven pins in a toolbar.
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Lang } from '@shared/types'
import { Button } from '@renderer/ui'
import { Icon, Panel } from '@renderer/skins'
import { dayLabel } from './model'
import type { WeekPin } from './week'

export interface BoardProps {
  pins: WeekPin[]
  weeks: number
  readonly: boolean
  onPrev: () => void
  onToday: () => void
  onNext: () => void
  /** Scroll the day window to the top and focus its heading. */
  onPin: (day: string) => void
}

export function Board({
  pins,
  weeks,
  readonly,
  onPrev,
  onToday,
  onNext,
  onPin
}: BoardProps): React.JSX.Element {
  const { t, i18n } = useTranslation('plan')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const count = pins.reduce((n, p) => n + p.shapes.length, 0)
  const done = pins.reduce((n, p) => n + p.shapes.filter((s) => s.status === 'done').length, 0)
  const focusPin = (i: number): void => {
    const next = (i + pins.length) % pins.length
    setActive(next)
    refs.current[next]?.focus()
  }
  const onKeyDown = (e: React.KeyboardEvent, i: number): void => {
    const to =
      e.key === 'ArrowRight'
        ? i + 1
        : e.key === 'ArrowLeft'
          ? i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? pins.length - 1
              : null
    if (to === null) return
    e.preventDefault()
    focusPin(to)
  }
  return (
    <Panel
      testId="plan-board"
      win="plan-board"
      level={3}
      title={t('board.title')}
      actions={
        <>
          <span data-testid="plan-week-summary" className="pq-plan-summary">
            {t('board.summary', { done, count })}
          </span>
          <nav aria-label={t('nav.label')} className="pq-plan-nav">
            <Button size="sm" data-testid="plan-prev" onClick={onPrev}>
              <Icon name="ui.chevronL" size={12} />
              {t('nav.previous')}
            </Button>
            <Button size="sm" data-testid="plan-today" disabled={weeks === 0} onClick={onToday}>
              {t('nav.today')}
            </Button>
            <Button size="sm" data-testid="plan-next" onClick={onNext}>
              {t('nav.next')}
              <Icon name="ui.chevronR" size={12} />
            </Button>
          </nav>
        </>
      }
    >
      <div
        role="toolbar"
        aria-label={t('board.week')}
        data-testid="plan-week"
        className="pq-plan-pins"
      >
        {pins.map((p, i) => {
          const date = dayLabel(lang, p.day)
          const doneN = p.shapes.filter((s) => s.status === 'done').length
          const label =
            p.shapes.length === 0
              ? t('board.pinEmpty', { date })
              : t('board.pin', { date, count: p.shapes.length, done: doneN })
          return (
            <button
              key={p.day}
              type="button"
              ref={(el) => {
                refs.current[i] = el
              }}
              data-testid={`plan-pin-${p.day}`}
              data-today={p.isToday ? 'true' : undefined}
              aria-current={p.isToday ? 'date' : undefined}
              aria-label={label}
              tabIndex={i === active ? 0 : -1}
              className="pq-plan-pin"
              onFocus={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onClick={() => onPin(p.day)}
            >
              <span aria-hidden="true" className="pq-plan-pin-wd">
                {t(`weekday.${p.weekday}`)}
              </span>
              <span aria-hidden="true" className="pq-plan-pin-dom pq-figs">
                {p.dom}
              </span>
              <span aria-hidden="true" className="pq-plan-shapes">
                {p.shapes.slice(0, 8).map((s) => (
                  <span key={s.id} className="pq-plan-shape" data-status={s.status} />
                ))}
                {p.shapes.length > 8 ? <span>+{p.shapes.length - 8}</span> : null}
              </span>
            </button>
          )
        })}
      </div>
      {count === 0 ? (
        <p data-testid="plan-board-empty" className="pq-plan-note">
          {t('board.empty')}
        </p>
      ) : null}
      {readonly ? <p className="pq-plan-note">{t('readonly')}</p> : null}
    </Panel>
  )
}
