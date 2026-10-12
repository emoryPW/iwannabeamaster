// The Items window: title bar (summary, 10-block meter, Grid/List toggle), four tabs with counts,
// the 12-slot grid with its pager or the list table, the 111-slot collection map and the legend
// (scr/achievements 1.1 and 1.2). Pure view: all state it owns is page, cursor and view mode.
import { useState } from 'react'
import { Tabs } from '@renderer/ui/Tabs'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { Button } from '@renderer/ui/Button'
import { formatPercentSpaced } from '@shared/i18n/format'
import { AchievementItem, Panel } from '../../parts'
import { progressParts, stateLabel, useInvLang, useInvT } from '../../_fallback/AchievementItem'
import type { AchievementItemView, AchievementSetView } from '@shared/questViews'
import { SetPane } from './SetPane'
import type { View } from './view'
import { CollectionMap } from './Map'
import { MAP_COLS, mapCells, type WallMetrics } from './keys'

const VIEW_KEY = 'iwbam.inv.view'

/** The stored choice, or null when nothing is stored (the width then picks the default). */
function readView(): View | null {
  try {
    const v = localStorage.getItem(VIEW_KEY)
    return v === 'list' || v === 'grid' ? v : null
  } catch {
    return null
  }
}

function writeView(v: View): void {
  try {
    localStorage.setItem(VIEW_KEY, v)
  } catch {
    // storage unavailable: the choice is not remembered
  }
}

export interface ItemsWindowProps {
  sets: readonly AchievementSetView[]
  active: AchievementSetView
  /** The effective selection (the default when the parent passes none). */
  selected: AchievementItemView | null
  selectedKey: string | null
  summary: { earned: number; total: number }
  metrics: WallMetrics
  onSetChange: (id: AchievementSetView['id']) => void
  onSelect: (key: string) => void
  /** Select a key of any set: switches the tab and the page. */
  onPick: (key: string) => void
}

export function ItemsWindow(props: ItemsWindowProps): React.JSX.Element {
  const { sets, active, selected, selectedKey, summary, metrics } = props
  const t = useInvT()
  const lang = useInvLang()
  const [choice, setChoice] = useState<View | null>(readView)
  const view: View = choice ?? metrics.defaultView
  const setView = (v: View): void => {
    setChoice(v)
    writeView(v)
  }
  const setName = (id: AchievementSetView['id']): string => t(`achievements.inv.set.${id}`, {})
  const cells = mapCells(sets)
  const byKey = new Map(sets.flatMap((s) => s.items.map((i) => [i.key, { i, s }] as const)))
  const mapLabel = (key: string): string => {
    const hit = byKey.get(key)
    if (!hit) return key
    return hit.i.state === 'hidden'
      ? t('achievements.inv.cellHidden', { set: setName(hit.s.id) })
      : t('achievements.inv.cell', {
          name: hit.i.name,
          set: setName(hit.s.id),
          tier: t('achievements.inv.tier', { tier: hit.i.tier }),
          state: stateLabel(hit.i.state, t)
        })
  }
  const hiddenLeft = sets.flatMap((s) => s.items).filter((i) => i.state === 'hidden').length
  const tabs = sets.map((s) => ({
    id: s.id,
    testId: `inv-tab-${s.id}`,
    label: `${setName(s.id)} ${t('achievements.inv.set.count', { earned: s.earned, total: s.total })}`,
    content:
      s.id === active.id ? (
        <SetPane
          key={s.id}
          set={s}
          selected={selected}
          selectedKey={selectedKey}
          view={view}
          cols={metrics.cols}
          onSelect={props.onSelect}
          onPick={props.onPick}
        />
      ) : null
  }))

  return (
    <Panel
      level="none"
      win="items"
      testId="inv-wall"
      title={t('achievements.summary', { earned: summary.earned, total: summary.total })}
      actions={
        <div className="ca-wall-bar">
          <div data-testid="inv-meter" className="ca-wall-meter">
            <ProgressBar
              variant="blocks"
              segments={10}
              size="M"
              value={summary.earned}
              max={summary.total}
              label={t('achievements.inv.meter', {})}
            />
          </div>
          <span className="ca-figs">
            {formatPercentSpaced(lang, summary.total > 0 ? summary.earned / summary.total : 0, 1)}
          </span>
          <div
            role="group"
            aria-label={t('achievements.inv.view.label', {})}
            className="ca-wall-view"
          >
            {metrics.tier === 'tight' ? (
              <Button
                size="sm"
                data-testid="inv-view-toggle"
                onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
              >
                {t(`achievements.inv.view.${view}`, {})}
              </Button>
            ) : (
              (['grid', 'list'] as const).map((v) => (
                <Button
                  key={v}
                  size="sm"
                  data-testid={`inv-view-${v}`}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                >
                  {t(`achievements.inv.view.${v}`, {})}
                </Button>
              ))
            )}
          </div>
        </div>
      }
    >
      {summary.earned === 0 && <p>{t('achievements.noneYet', {})}</p>}
      <div data-testid="inv-tabs">
        <Tabs
          tabs={tabs}
          value={active.id}
          onChange={(id) => props.onSetChange(id as AchievementSetView['id'])}
          label={t('achievements.inv.tabs.label', {})}
        />
      </div>
      {metrics.tier !== 'full' && selected && (
        <div data-testid="inv-selected" aria-hidden="true" className="ca-wall-strip">
          <AchievementItem item={selected} size="mini" />
        </div>
      )}
      <div className="ca-wall-mapwrap">
        <CollectionMap
          sets={sets}
          cells={cells}
          selectedKey={selected?.key ?? null}
          label={t('achievements.inv.map.label', { total: cells.length })}
          cellLabel={mapLabel}
          onActivate={props.onPick}
        />
        <ul className="ca-wall-setlabels">
          {sets.map((s) => {
            const nextItem = s.id === 'flame' ? s.items.find((i) => i.state === 'next') : undefined
            const fp = nextItem ? progressParts(nextItem) : null
            return (
              <li
                key={s.id}
                style={{ '--rows': Math.ceil(s.items.length / MAP_COLS) } as React.CSSProperties}
              >
                <span>{setName(s.id)}</span>{' '}
                <span className="ca-figs">
                  {t('achievements.inv.set.count', { earned: s.earned, total: s.total })}
                </span>
                {fp && (
                  <span className="ca-figs ca-wall-note">
                    {' '}
                    {t('achievements.inv.flameNote', { best: fp.value, next: fp.target })}
                  </span>
                )}
                {s.id === 'days' && hiddenLeft > 0 && (
                  <span className="ca-wall-hidden">
                    {' '}
                    {t('achievements.inv.hiddenLeft', { count: hiddenLeft })}
                  </span>
                )}
                <ProgressBar
                  variant="blocks"
                  segments={10}
                  size="S"
                  value={s.earned}
                  max={s.total}
                  label={setName(s.id)}
                />
              </li>
            )
          })}
        </ul>
      </div>
      <ul className="ca-wall-legend">
        {([1, 2, 3, 4] as const).map((n) => (
          <li key={n}>
            <span className="ca-wall-pip" data-state="earned" data-tier={n} aria-hidden="true" />
            {t(`achievements.inv.metal.${n}`, {})} {n}
          </li>
        ))}
        {(['locked', 'hidden'] as const).map((s) => (
          <li key={s}>
            <span className="ca-wall-pip" data-state={s} aria-hidden="true" />
            {t(
              s === 'locked' ? 'achievements.inv.legend.notYet' : 'achievements.inv.legend.hidden',
              {}
            )}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
