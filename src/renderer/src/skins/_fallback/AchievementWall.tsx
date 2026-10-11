// Fallback AchievementWall: the whole wall contract as text, tabs and a table (SK 4.3, scr/achievements 8).
// Ids: `achievement-<KEY>` for every slot of the active set, `inv-tabs`, `inv-detail`, `inv-next`,
// `inv-table` behind the Grid/List toggle. Every item has its own select button, so all of them are
// reachable by keyboard.
import { useState } from 'react'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { Tabs } from '@renderer/ui/Tabs'
import {
  AchievementItemCard,
  Badges,
  progressParts,
  stateLabel,
  thresholdText,
  useInvLang,
  useInvT
} from './AchievementItem'
import type { AchievementItemView, AchievementSetView } from '@shared/questViews'
import type { AchievementWallProps } from '../types'

const Item = AchievementItemCard
const SET_IDS = ['hours', 'water', 'flame', 'days'] as const
const VIEW_KEY = 'iwbam.inv.view'

type View = 'grid' | 'list'

function readView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

function writeView(v: View): void {
  try {
    localStorage.setItem(VIEW_KEY, v)
  } catch {
    // storage unavailable: the choice is not remembered
  }
}

function defaultSelection(set: AchievementSetView | undefined): AchievementItemView | null {
  if (!set) return null
  const earned = set.items.filter((i) => i.state === 'earned')
  return earned.at(-1) ?? set.items.find((i) => i.state === 'next') ?? set.items[0] ?? null
}

function AchievementWall(props: AchievementWallProps): React.JSX.Element {
  const { sets, activeSet, selectedKey, summary, next, recent, detailFooter } = props
  const onSelect = (key: string): void => props.onSelect(key)
  const onSetChange = (id: AchievementSetView['id']): void => props.onSetChange(id)
  const t = useInvT()
  const lang = useInvLang()
  const [view, setViewState] = useState<View>(readView)
  const setView = (v: View): void => {
    setViewState(v)
    writeView(v)
  }
  const active = sets.find((s) => s.id === activeSet) ?? sets[0]
  const setName = (id: AchievementSetView['id']): string => t(`achievements.inv.set.${id}`, {})
  const all = sets.flatMap((s) => s.items)
  const selected =
    all.find((i) => i.key === selectedKey && active?.items.includes(i)) ?? defaultSelection(active)
  const pick = (item: AchievementItemView): void => {
    const owner = sets.find((s) => s.items.some((i) => i.key === item.key))
    if (owner && owner.id !== activeSet) onSetChange(owner.id)
    onSelect(item.key)
  }
  const cellLabel = (item: AchievementItemView, set: AchievementSetView): string =>
    item.state === 'hidden'
      ? t('achievements.inv.cellHidden', {
          set: setName(set.id)
        })
      : t('achievements.inv.cell', {
          name: item.name,
          set: setName(set.id),
          tier: t('achievements.inv.tier', { tier: item.tier }),
          state: stateLabel(item.state, t)
        })

  const tabs = sets.map((s) => ({
    id: s.id,
    label: `${setName(s.id)} ${t('achievements.inv.set.count', { earned: s.earned, total: s.total })}`,
    content: s.id === active?.id ? panel(s) : null
  }))

  function panel(s: AchievementSetView): React.JSX.Element {
    const steam = s.total - s.inGameOnly
    return (
      <div>
        <p className="text-sm text-ink-soft">
          {t('achievements.inv.setCount', {
            earned: s.earned,
            total: s.total
          })}
          {s.inGameOnly > 0 &&
            ` ${t('achievements.inv.setSteam', {
              steam,
              game: s.inGameOnly
            })}`}
        </p>
        {view === 'grid' ? (
          <ul
            data-testid="inv-grid"
            aria-label={t('achievements.inv.grid.label', {
              set: setName(s.id),
              page: 1,
              pages: 1
            })}
            className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {s.items.map((item) => (
              <li key={item.key} className="space-y-1">
                <Item
                  item={item}
                  size="slot"
                  selected={item.key === selected?.key}
                  testId={`achievement-${item.key}`}
                />
                <button
                  type="button"
                  className="text-xs underline text-ink-soft"
                  aria-label={cellLabel(item, s)}
                  aria-pressed={item.key === selected?.key}
                  onClick={() => pick(item)}
                >
                  {item.state === 'hidden' ? '???' : item.name}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div data-testid="inv-table" className="mt-2">
            {listTable(s)}
          </div>
        )}
      </div>
    )
  }

  function listTable(s: AchievementSetView): React.JSX.Element {
    const th = (key: string): string => t(`achievements.inv.table.${key}`)
    return (
      <table>
        <caption className="sr-only">
          {t('achievements.inv.table.caption', {
            set: setName(s.id)
          })}
        </caption>
        <thead>
          <tr>
            {(['item', 'set', 'tier', 'status', 'progress', 'earned', 'steam'] as const).map(
              (k) => (
                <th key={k} scope="col">
                  {th(k)}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {s.items.map((item) => {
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
                      aria-label={cellLabel(item, s)}
                      onClick={() => pick(item)}
                    >
                      {hidden ? '???' : item.name}
                    </button>
                  </h4>
                </td>
                <td>{setName(s.id)}</td>
                <td>{hidden ? '' : item.tier}</td>
                <td>{stateLabel(item.state, t)}</td>
                <td>
                  {hidden
                    ? '???'
                    : item.state === 'next' && p
                      ? `${p.value} / ${p.target}`
                      : (thresholdText(item, t, lang) ?? '')}
                </td>
                <td>
                  {item.state === 'earned' && item.earnedOn ? (
                    <span data-testid="earned-date">{item.earnedOn}</span>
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
    )
  }

  const toGo = next
    ? next.remainingSec !== null
      ? next.remainingSec >= 3600
        ? t('achievements.inv.toGo.hours', {
            value: Math.ceil(next.remainingSec / 3600)
          })
        : t('achievements.inv.toGo.minutes', {
            value: Math.ceil(next.remainingSec / 60)
          })
      : next.remainingDays !== null
        ? t('achievements.inv.toGo.days', {
            count: next.remainingDays
          })
        : null
    : null
  const nextP = next ? progressParts(next.item) : null
  const hiddenLeft = sets.flatMap((s) => s.items).filter((i) => i.state === 'hidden').length

  return (
    <div data-testid="inv-wall" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p>
          {t('achievements.summary', {
            earned: summary.earned,
            total: summary.total
          })}
        </p>
        <div data-testid="inv-meter" className="w-48">
          <ProgressBar
            value={summary.earned}
            max={summary.total}
            label={t('achievements.inv.meter', {})}
          />
        </div>
        <div role="group" aria-label={t('achievements.inv.view.label', {})}>
          {(['grid', 'list'] as const).map((v) => (
            <button
              key={v}
              type="button"
              data-testid={`inv-view-${v}`}
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className="px-2 underline"
            >
              {t(`achievements.inv.view.${v}`, {})}
            </button>
          ))}
        </div>
      </div>
      {summary.earned === 0 && <p>{t('achievements.noneYet', {})}</p>}
      <div data-testid="inv-tabs">
        <Tabs
          tabs={tabs}
          value={active?.id ?? SET_IDS[0]}
          onChange={(id) => onSetChange(id as AchievementSetView['id'])}
          label={t('achievements.inv.tabs.label', {})}
        />
      </div>
      {hiddenLeft > 0 && (
        <p className="text-sm text-ink-soft">
          {t('achievements.inv.hiddenLeft', {
            count: hiddenLeft
          })}
        </p>
      )}
      <aside data-testid="inv-detail" aria-label={t('achievements.inv.detail.title', {})}>
        <h3 className="font-semibold">{t('achievements.inv.detail.title', {})}</h3>
        {selected && <Item item={selected} size="detail" />}
        {detailFooter}
      </aside>
      <aside data-testid="inv-next" aria-label={t('achievements.inv.next.title', {})}>
        <h3 className="font-semibold">{t('achievements.inv.next.title', {})}</h3>
        {next ? (
          <div className="space-y-1">
            <Item item={next.item} size="mini" />
            {nextP && (
              <ProgressBar
                value={nextP.value}
                max={nextP.target}
                label={t('achievements.progress.label', {
                  name: next.item.name
                })}
                height={6}
              />
            )}
            {toGo && <p>{toGo}</p>}
            <button type="button" className="text-xs underline" onClick={() => pick(next.item)}>
              {next.item.name}
            </button>
          </div>
        ) : null}
      </aside>
      <section data-testid="inv-recent" aria-label={t('achievements.inv.recent.title', {})}>
        <h3 className="font-semibold">{t('achievements.inv.recent.title', {})}</h3>
        {recent.length === 0 ? (
          <p>{t('achievements.inv.recent.none', {})}</p>
        ) : (
          <ul>
            {recent.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  data-testid={`inv-recent-${item.key}`}
                  className="underline"
                  onClick={() => pick(item)}
                >
                  {item.name}
                  {item.isNew ? ` (${t('achievements.inv.new', {})})` : ''}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export const part = { name: 'AchievementWall', component: AchievementWall }
