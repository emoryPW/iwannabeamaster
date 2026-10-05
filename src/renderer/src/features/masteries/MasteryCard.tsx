import { useTranslation } from 'react-i18next'
import type { MasteryCardView } from '@shared/views'
import { MASTERY_HOURS } from '@shared/constants'
import { Button } from '@renderer/ui/Button'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { Bonsai } from '@renderer/visuals'
import { useFmt } from '@renderer/features/mastery/format'

export interface MasteryCardProps {
  card: MasteryCardView
  onArchive: (card: MasteryCardView) => void
  onDelete: (card: MasteryCardView) => void
}

export function MasteryCard({ card, onArchive, onDelete }: MasteryCardProps): React.JSX.Element {
  const { t } = useTranslation('masteries')
  const fmt = useFmt()
  return (
    <article
      data-testid={`mastery-card-${card.id}`}
      aria-label={card.title}
      className={`flex flex-col gap-3 rounded-xl border border-line bg-paper-raised p-4 ${card.archived ? 'opacity-70' : ''}`}
    >
      <div className="flex items-center gap-4">
        <Bonsai seed={card.id} hours={card.rolledSec / 3600} size={72} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="truncate text-lg font-semibold">
            <a href={`#/mastery/${card.id}`} data-testid={`mastery-open-${card.id}`}>
              {card.title}
            </a>
          </h3>
          <p className="text-sm text-ink-soft">
            {card.rank.name[fmt.lang]}
            {card.archived ? ` · ${t('card.archived')}` : ''}
          </p>
          <p className="text-sm">
            {t('card.hours', {
              done: fmt.hours(card.rolledSec),
              target: fmt.number(MASTERY_HOURS)
            })}
          </p>
        </div>
      </div>
      <ProgressBar
        value={card.rolledSec}
        max={card.targetSec}
        label={t('card.progress', { title: card.title })}
      />
      <div className="flex gap-2">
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
    </article>
  )
}
