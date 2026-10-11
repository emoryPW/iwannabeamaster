// AchievementItem size `detail` (scr/achievements 1.1, 3): a 48 art px sprite beside (Medium) or
// above (Full) a text column: name, date, tier line with pips, description, progress, badges.
import { Chip } from '@renderer/ui/Chip'
import { PixelSprite } from '../../_kit/PixelSprite'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { progressParts, progressText, useInvLang, useInvT } from '../../_fallback/AchievementItem'
import { formatNumber } from '@shared/i18n/format'
import { PIP } from '../sprites/pips'
import { ItemArt } from './Slot'
import type { AchievementItemView } from '@shared/questViews'
import type { AchievementItemProps } from '../../types'

type T = ReturnType<typeof useInvT>

/** PQ Text for short descriptions, the reading sans from 80 characters (DS 3.3). */
export const READ_AT = 80
export const descriptionClass = (text: string): string =>
  text.length < READ_AT ? 'pq-text' : 'pq-read'

function Pips({ n }: { n: number }): React.JSX.Element {
  return (
    <span className="pq-item-pips" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <PixelSprite key={i} grid={PIP} />
      ))}
    </span>
  )
}

function Badges({ item, t }: { item: AchievementItemView; t: T }): React.JSX.Element | null {
  if (!item.edited && !item.inGameOnly && !item.sync) return null
  return (
    <ul className="pq-item-badges">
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

export function Detail({ item, selected, testId }: AchievementItemProps): React.JSX.Element {
  const t = useInvT()
  const lang = useInvLang()
  const hidden = item.state === 'hidden'
  const earned = item.state === 'earned'
  const p = progressParts(item)
  return (
    <article
      className="pq-item"
      data-size="detail"
      data-testid={testId}
      data-state={item.state}
      data-tier={hidden ? undefined : item.tier}
      data-sync={item.sync ?? undefined}
      data-edited={item.edited ? '' : undefined}
      data-in-game-only={item.inGameOnly ? '' : undefined}
      aria-current={selected ? 'true' : undefined}
    >
      <ItemArt item={item} size={48} />
      <div className="pq-item-text">
        <h4 className="pq-item-title pq-head">{hidden ? '???' : item.name}</h4>
        {hidden ? (
          <p className="pq-item-body">{t('achievements.inv.hidden.body', {})}</p>
        ) : (
          <>
            <p className={`pq-item-body ${descriptionClass(item.description)}`}>
              {item.description}
            </p>
            <p className="pq-item-tier">
              <Pips n={item.tier} />
              {t('achievements.inv.tierLine', {
                tier: t('achievements.inv.tier', { tier: item.tier }),
                metal: t(`achievements.inv.metal.${item.tier}`)
              })}
            </p>
            {earned && item.earnedOn && (
              <p className="pq-item-body pq-figs" data-testid="inv-detail-date">
                {t('achievements.earnedOn', { date: item.earnedOn })}
              </p>
            )}
            {!earned && p && (
              <>
                <p className="pq-item-line pq-figs" data-testid="inv-detail-progress">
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
              <p className="pq-item-body">{t('achievements.inGameOnlyNote', {})}</p>
            )}
          </>
        )}
      </div>
    </article>
  )
}
