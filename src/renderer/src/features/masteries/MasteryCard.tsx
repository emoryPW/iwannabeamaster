// One mastery as a status card (scr/masteries 1.1): portrait, name, Lv, rank and region, 10-block bar.
import { useTranslation } from 'react-i18next'
import { levelProgress } from '@core/progress/levels'
import { MASTERY_HOURS } from '@shared/constants'
import { formatHoursCeil, formatHoursFixed } from '@shared/i18n/format'
import { outfitTier, REGIONS, type Region } from '@shared/regions'
import type { HeroView, LevelProgress } from '@shared/questViews'
import type { MasteryCardView } from '@shared/views'
import { BranchMark, MasteryPortrait } from '@renderer/skins/parts'
import { Button } from '@renderer/ui/Button'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { useFmt } from '@renderer/features/mastery/format'

export interface MasteryCardProps {
  card: MasteryCardView
  index: number
  onArchive: (card: MasteryCardView) => void
  onDelete: (card: MasteryCardView) => void
}

interface CardQuest {
  level: LevelProgress
  region: Region
  hero: HeroView
}

/** Level, region and portrait source of a card (same facts as the HUD). */
function cardQuest(card: MasteryCardView): CardQuest {
  const idx = card.rank.index
  const level = levelProgress(card.rolledSec)
  const hero: HeroView = {
    masteryId: card.id,
    title: card.title,
    color: card.color,
    archived: card.archived,
    rankIndex: idx,
    rankName: card.rank.name,
    nextRankName: card.rank.nextName,
    rankFraction: card.rank.fraction,
    rankIntoSec: 0,
    rankSpanSec: 0,
    remainingToRankSec: card.rank.remainingSec,
    level,
    outfit: { tier: outfitTier(idx), nextTier: null, nextAtHours: null },
    position: idx + card.rank.fraction,
    rolledSec: card.rolledSec,
    creditedSec: 0,
    masteryPct: card.pct
  }
  return { level, region: REGIONS[idx] ?? REGIONS[0], hero }
}

export function MasteryCard({
  card,
  index,
  onArchive,
  onDelete
}: MasteryCardProps): React.JSX.Element {
  const { t } = useTranslation(['masteries', 'common', 'hud', 'home'])
  const fmt = useFmt()
  const { level, region, hero } = cardQuest(card)
  const toRank = card.rank.nextName
    ? t('hud:others.toRank', {
        time: formatHoursCeil(fmt.lang, card.rank.remainingSec, fmt.units),
        rank: card.rank.nextName[fmt.lang]
      })
    : t('home:home.masteries.top')
  return (
    <article
      data-testid={`mastery-card-${card.id}`}
      aria-label={card.title}
      data-archived={card.archived ? '' : undefined}
      className="pq-mcard"
    >
      <div className="pq-mcard-portrait" aria-hidden="true">
        <MasteryPortrait hero={hero} size="hud" />
      </div>
      <div className="pq-mcard-lines">
        <div className="pq-mcard-l1">
          <BranchMark branch={{ index, title: card.title, color: card.color }} size="chip" />
          <h3 className="pq-mcard-name" title={card.title}>
            <a href={`#/mastery/${card.id}`} data-testid={`mastery-open-${card.id}`}>
              {card.title}
            </a>
          </h3>
          <span className="pq-mcard-lv pq-figs" data-testid={`mastery-level-${card.id}`}>
            {t('common:level.short', { level: level.level })}
          </span>
        </div>
        <p className="pq-mcard-l2">
          <span className="pq-mcard-rank">{card.rank.name[fmt.lang]}</span>{' '}
          <span className="pq-mcard-region" data-testid={`mastery-region-${card.id}`}>
            {region.regionName[fmt.lang]}
          </span>
          {card.archived ? <span className="pq-mcard-tag">{t('card.archived')}</span> : null}
        </p>
        <div className="pq-mcard-l3">
          <ProgressBar
            variant="blocks"
            segments={10}
            size="S"
            value={card.rolledSec}
            max={card.targetSec}
            label={t('card.progress', { title: card.title })}
          />
          <span className="pq-figs">
            {t('card.hours', {
              done: formatHoursFixed(fmt.lang, card.rolledSec, fmt.units),
              target: fmt.number(MASTERY_HOURS)
            })}
          </span>
        </div>
        <p className="pq-mcard-l4">{toRank}</p>
        <div className="pq-mcard-actions">
          <Button
            size="sm"
            data-testid={`mastery-archive-${card.id}`}
            onClick={() => onArchive(card)}
          >
            {card.archived ? t('card.unarchive') : t('card.archive')}
          </Button>
          <Button
            size="sm"
            variant="danger"
            data-testid={`mastery-delete-${card.id}`}
            onClick={() => onDelete(card)}
          >
            {t('card.delete')}
          </Button>
        </div>
      </div>
    </article>
  )
}
