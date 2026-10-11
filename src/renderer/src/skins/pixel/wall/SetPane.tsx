// One tab of the Items window: the 12-slot grid with its pager, or the list table, and the set line.
// Owns page and cursor state (scr/achievements 1.1).
import { useState } from 'react'
import {
  Badges,
  progressParts,
  stateLabel,
  thresholdText,
  useInvLang,
  useInvT
} from '../../_fallback/AchievementItem'
import type { AchievementItemView, AchievementSetView } from '@shared/questViews'
import { Grid, Pager } from './Grid'
import { PAGE } from './keys'
import type { View } from './view'

interface SetPaneProps {
  set: AchievementSetView
  selected: AchievementItemView | null
  selectedKey: string | null
  view: View
  cols: number
  onSelect: (key: string) => void
  onPick: (key: string) => void
}

export function SetPane({
  set,
  selected,
  selectedKey,
  view,
  cols,
  onSelect,
  onPick
}: SetPaneProps): React.JSX.Element {
  const t = useInvT()
  const lang = useInvLang()
  const setName = t(`achievements.inv.set.${set.id}`, {})
  const indexOf = (key: string | null): number =>
    key === null ? -1 : set.items.findIndex((i) => i.key === key)
  const opening =
    indexOf(selectedKey) >= 0
      ? indexOf(selectedKey)
      : set.items.findIndex((i) => i.state === 'next')
  const [page, setPage] = useState(Math.floor(Math.max(0, opening) / PAGE))
  // the tab stop opens on the first slot of the page: the WALL-F1 keyboard walk (R2e2 contract) relies on it
  const [cursor, setCursor] = useState(page * PAGE)
  const [seen, setSeen] = useState(selectedKey)
  if (seen !== selectedKey) {
    setSeen(selectedKey)
    const i = indexOf(selectedKey)
    if (i >= 0) {
      setPage(Math.floor(i / PAGE))
      setCursor(i)
    }
  }
  const pages = Math.max(1, Math.ceil(set.total / PAGE))
  const cellLabel = (item: AchievementItemView): string =>
    item.state === 'hidden'
      ? t('achievements.inv.cellHidden', { set: setName })
      : t('achievements.inv.cell', {
          name: item.name,
          set: setName,
          tier: t('achievements.inv.tier', { tier: item.tier }),
          state: stateLabel(item.state, t)
        })
  const go = (index: number): void => {
    const item = set.items[index]
    if (!item) return
    setPage(Math.floor(index / PAGE))
    setCursor(index)
    onSelect(item.key)
  }
  const shown = view === 'grid' ? set.items.slice(page * PAGE, page * PAGE + PAGE) : set.items
  const families = [...new Set(shown.map((i) => i.family))]
  const steam = set.total - set.inGameOnly

  return (
    <div className="pq-wall-pane">
      {view === 'grid' ? (
        <Grid
          set={set}
          page={page}
          cursor={cursor}
          selectedKey={selected?.key ?? null}
          cols={cols}
          label={t('achievements.inv.grid.label', { set: setName, page: page + 1, pages })}
          cellLabel={cellLabel}
          onGo={go}
        />
      ) : (
        <div data-testid="inv-table" className="pq-wall-table">
          <table>
            <caption className="sr-only">
              {t('achievements.inv.table.caption', { set: setName })}
            </caption>
            <thead>
              <tr>
                {(['item', 'set', 'tier', 'status', 'progress', 'earned', 'steam'] as const).map(
                  (k) => (
                    <th key={k} scope="col">
                      {t(`achievements.inv.table.${k}`)}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {set.items.map((item) => {
                const hidden = item.state === 'hidden'
                const p = progressParts(item)
                return (
                  <tr
                    key={item.key}
                    data-testid={`achievement-${item.key}`}
                    data-state={item.state}
                    data-tier={hidden ? undefined : item.tier}
                    data-sync={item.sync ?? undefined}
                    data-edited={item.edited ? '' : undefined}
                    data-in-game-only={item.inGameOnly ? '' : undefined}
                    aria-current={item.key === selected?.key ? 'true' : undefined}
                  >
                    <td>
                      <h4>
                        <button
                          type="button"
                          className="pq-wall-link"
                          aria-label={cellLabel(item)}
                          onClick={() => onPick(item.key)}
                        >
                          {hidden ? '???' : item.name}
                        </button>
                      </h4>
                    </td>
                    <td>{setName}</td>
                    <td>{hidden ? '' : item.tier}</td>
                    <td>{stateLabel(item.state, t)}</td>
                    <td className="pq-figs">
                      {hidden
                        ? '???'
                        : item.state === 'next' && p
                          ? `${p.value} / ${p.target}`
                          : (thresholdText(item, t, lang) ?? '')}
                    </td>
                    <td>
                      {item.state === 'earned' && item.earnedOn ? (
                        <span data-testid="earned-date" className="pq-figs">
                          {item.earnedOn}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <Badges item={item} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="pq-wall-setline">
        <p className="pq-wall-families">
          <span className="pq-wall-famlist">
            {families.map((f) => (
              <span key={f} className="pq-wall-family">
                {t(`achievements.family.${f}`, {})}
              </span>
            ))}
          </span>{' '}
          <span className="pq-figs">
            {t('achievements.inv.setCount', { earned: set.earned, total: set.total })}
            {set.inGameOnly > 0 &&
              ` ${t('achievements.inv.setSteam', { steam, game: set.inGameOnly })}`}
          </span>
        </p>
        {view === 'grid' && (
          <Pager
            page={page}
            total={set.total}
            onPage={(p) => {
              setPage(p)
              setCursor(p * PAGE)
            }}
          />
        )}
      </div>
    </div>
  )
}
