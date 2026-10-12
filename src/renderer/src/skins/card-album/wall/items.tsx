// AchievementItem (card-album): the three sizes of one item as a collectible card (scr/achievements 1.1, 3).
// slot = a collector card: foil frame by grade (a frame colour only), name bar, illustration window, description strip,
// then the catalog number and a date or progress line; detail = the same card art with the full text column;
// mini = the seal alone. Same props, test ids and text as the pixel item; the art and the number are decorative
// (aria-hidden), the text names the item.
import { Chip } from '@renderer/ui/Chip'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { formatNumber } from '@shared/i18n/format'
import type { IconName } from '@shared/iconNames'
import type { AchievementItemView } from '@shared/questViews'
import type { AchievementItemProps } from '../../types'
import {
  progressParts,
  progressText,
  thresholdText,
  useInvLang,
  useInvT
} from '../../_fallback/AchievementItem'
import { CardWindow, Seal, type SealTier } from './art'
import { entryLabel, entryNo } from './entryNo'

type T = ReturnType<typeof useInvT>

const sealTier = (item: AchievementItemView): SealTier => (item.state === 'hidden' ? 0 : item.tier)

export function ItemSeal({
  item,
  size
}: {
  item: AchievementItemView
  size: number
}): React.JSX.Element {
  return (
    <Seal
      tier={sealTier(item)}
      state={item.state}
      glyph={`glyph.${item.glyph}` as IconName}
      subject={item.key}
      size={size}
    />
  )
}

/** The data attributes every size shares (tests and CSS read them). */
function dataOf(
  item: AchievementItemView,
  selected: boolean | undefined
): Record<string, string | undefined> {
  const hidden = item.state === 'hidden'
  return {
    'data-state': item.state,
    'data-tier': hidden ? undefined : String(item.tier),
    'data-sync': item.sync ?? undefined,
    'data-edited': item.edited ? '' : undefined,
    'data-in-game-only': item.inGameOnly ? '' : undefined,
    'aria-current': selected ? 'true' : undefined
  }
}

/** The stable collector number of an item (its place in the catalog, never its place on the page). */
function EntryNo({ item }: { item: AchievementItemView }): React.JSX.Element | null {
  const n = entryNo(item.key)
  if (n === null) return null
  return (
    <span className="ca-card-no ca-figs" aria-hidden="true">
      {entryLabel(n)}
    </span>
  )
}

function ItemMeter({ item }: { item: AchievementItemView }): React.JSX.Element | null {
  const t = useInvT()
  const p = progressParts(item)
  if (!p) return null
  return (
    <span className="ca-ach-meter">
      <ProgressBar
        value={p.value}
        max={p.target}
        variant="blocks"
        segments={10}
        size="S"
        label={t('achievements.progress.label', { name: item.name })}
      />
    </span>
  )
}

export function Slot({ item, selected, testId }: AchievementItemProps): React.JSX.Element {
  const t = useInvT()
  const lang = useInvLang()
  const hidden = item.state === 'hidden'
  const line = hidden
    ? '???'
    : item.state === 'next'
      ? progressText(item, t, lang)
      : item.state === 'locked'
        ? thresholdText(item, t, lang)
        : null
  const meter = item.state === 'next' && progressParts(item) !== null
  return (
    <article className="ca-ach" data-size="slot" data-testid={testId} {...dataOf(item, selected)}>
      <div className="ca-ach-face">
        <h4 className="ca-ach-name ca-card-name">{hidden ? '???' : item.name}</h4>
        <CardWindow state={item.state} subject={item.key} />
        {hidden ? null : <p className="ca-card-desc">{item.description}</p>}
        <div className="ca-card-foot">
          <EntryNo item={item} />
          <div className="ca-card-info">
            <p className="ca-ach-line ca-figs">
              {item.state === 'earned' && item.earnedOn ? (
                <span data-testid="earned-date">{item.earnedOn}</span>
              ) : (
                line
              )}
            </p>
            {meter ? <ItemMeter item={item} /> : null}
          </div>
        </div>
      </div>
    </article>
  )
}

export function Mini({ item, selected, testId }: AchievementItemProps): React.JSX.Element {
  const hidden = item.state === 'hidden'
  return (
    <span
      className="ca-ach"
      data-size="mini"
      data-testid={testId}
      {...dataOf(item, selected)}
      role="img"
      aria-label={hidden ? '???' : item.name}
    >
      <ItemSeal item={item} size={36} />
    </span>
  )
}

function Badges({ item, t }: { item: AchievementItemView; t: T }): React.JSX.Element | null {
  if (!item.edited && !item.inGameOnly && !item.sync) return null
  return (
    <ul className="ca-ach-badges">
      {item.edited && (
        <li>
          <Chip tone="silver" testId="edited">
            {t('achievements.edited', {})}
          </Chip>
        </li>
      )}
      {item.inGameOnly && (
        <li>
          <Chip tone="cyan" testId="in-game-only">
            {t('achievements.inGameOnly', {})}
          </Chip>
        </li>
      )}
      {item.sync && (
        <li>
          <Chip tone={item.sync === 'waiting' ? 'silver' : 'lime'} testId={`sync-${item.sync}`}>
            {t(`achievements.sync.${item.sync}`, {})}
          </Chip>
        </li>
      )}
    </ul>
  )
}

/** Small medal-shaped pips, one per tier step. */
function Pips({ n }: { n: number }): React.JSX.Element {
  return (
    <span className="ca-ach-pips" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  )
}

export function Detail({ item, selected, testId }: AchievementItemProps): React.JSX.Element {
  const t = useInvT()
  const lang = useInvLang()
  const hidden = item.state === 'hidden'
  const earned = item.state === 'earned'
  const p = progressParts(item)
  return (
    <article className="ca-ach" data-size="detail" data-testid={testId} {...dataOf(item, selected)}>
      <span key={item.key} className="ca-ach-art">
        <CardWindow state={item.state} subject={item.key} />
        <EntryNo item={item} />
      </span>
      <div key={`${item.key}-text`} className="ca-ach-text">
        <h4 className="ca-ach-title">{hidden ? '???' : item.name}</h4>
        {hidden ? (
          <p className="ca-ach-body">{t('achievements.inv.hidden.body', {})}</p>
        ) : (
          <>
            <p className="ca-ach-body">{item.description}</p>
            <p className="ca-ach-tier">
              <Pips n={item.tier} />
              {t('achievements.inv.tierLine', {
                tier: t('achievements.inv.tier', { tier: item.tier }),
                metal: t(`achievements.inv.metal.${item.tier}`)
              })}
            </p>
            {earned && item.earnedOn && (
              <p className="ca-ach-body ca-figs" data-testid="inv-detail-date">
                {t('achievements.earnedOn', { date: item.earnedOn })}
              </p>
            )}
            {!earned && p && (
              <>
                <p className="ca-ach-line ca-figs" data-testid="inv-detail-progress">
                  {item.family === 'HOURS' || item.family === 'TOTAL_HOURS'
                    ? t('achievements.progress.hours', {
                        value: formatNumber(lang, p.value),
                        target: formatNumber(lang, p.target)
                      })
                    : progressText(item, t, lang)}
                </p>
                <ProgressBar
                  value={p.value}
                  max={p.target}
                  variant="blocks"
                  segments={10}
                  size="S"
                  label={t('achievements.progress.label', { name: item.name })}
                />
              </>
            )}
            <Badges item={item} t={t} />
            {item.inGameOnly && (
              <p className="ca-ach-body">{t('achievements.inGameOnlyNote', {})}</p>
            )}
          </>
        )}
      </div>
    </article>
  )
}
