// Masteries list (PLAN 8.1): a card per mastery, new mastery (intent), archive, delete with the typed title.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { roots } from '@core/tree'
import { masteryCard } from '@core/views'
import type { MasteryCardView } from '@shared/views'
import { emitIntent, useDerived, useDispatch } from '@renderer/data'
import { Button } from '@renderer/ui/Button'
import { ConfirmDialog } from '@renderer/ui/ConfirmDialog'
import { EmptyState } from '@renderer/ui/EmptyState'
import { MasteryCard } from './MasteryCard'

export default function MasteriesPage(): React.JSX.Element {
  const { t } = useTranslation('masteries')
  const dispatch = useDispatch()
  const cards = useDerived('masteryCards', ({ state, ctx }) =>
    roots(state).flatMap((r) => masteryCard(state, ctx, r.id) ?? [])
  )
  const [deleting, setDeleting] = useState<MasteryCardView | null>(null)
  const live = cards.filter((c) => !c.archived)
  const archived = cards.filter((c) => c.archived)

  const archive = (c: MasteryCardView): void => {
    void dispatch({ t: 'node.archive', id: c.id, archived: !c.archived }, { noUndo: true })
  }
  const grid = (list: MasteryCardView[]): React.JSX.Element => (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {list.map((c) => (
        <MasteryCard key={c.id} card={c} onArchive={archive} onDelete={setDeleting} />
      ))}
    </div>
  )

  return (
    <section data-testid="page-masteries" className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">{t('title')}</h2>
        <Button
          variant="primary"
          data-testid="mastery-new"
          onClick={() => emitIntent('newMastery')}
        >
          {t('new')}
        </Button>
      </div>
      {cards.length === 0 ? (
        <EmptyState testId="masteries-empty" title={t('empty.title')} body={t('empty.body')} />
      ) : (
        grid(live)
      )}
      {archived.length > 0 ? (
        <section aria-labelledby="archived-h" className="flex flex-col gap-3">
          <h3 id="archived-h" className="font-semibold">
            {t('archivedTitle')}
          </h3>
          {grid(archived)}
        </section>
      ) : null}
      {deleting ? (
        <ConfirmDialog
          open
          danger
          title={t('delete.title', { title: deleting.title })}
          message={t('delete.message')}
          confirmWord={deleting.title}
          confirmLabel={t('delete.confirm')}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            const c = deleting
            setDeleting(null)
            void dispatch(
              { t: 'node.delete', id: c.id, mode: 'cascade', confirmTitle: c.title },
              { undoMessage: t('delete.done', { title: c.title }) }
            )
          }}
        />
      ) : null}
    </section>
  )
}
