// Masteries roster (scr/masteries): live and archived windows, new mastery, archive, delete with the typed title.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { roots } from '@core/tree'
import { masteryCard } from '@core/views'
import type { MasteryCardView } from '@shared/views'
import { emitIntent, useDerived, useDispatch } from '@renderer/data'
import { Icon, Panel } from '@renderer/skins/parts'
import { Button } from '@renderer/ui/Button'
import { ConfirmDialog } from '@renderer/ui/ConfirmDialog'
import { EmptyState } from '@renderer/ui/EmptyState'
import { useAnnounce } from '@renderer/ui/LiveAnnouncer'
import { MasteryCard } from './MasteryCard'

export default function MasteriesPage(): React.JSX.Element {
  const { t } = useTranslation('masteries')
  const dispatch = useDispatch()
  const announce = useAnnounce()
  const cards = useDerived('masteryCards', ({ state, ctx }) =>
    roots(state).flatMap((r) => masteryCard(state, ctx, r.id) ?? [])
  )
  const [deleting, setDeleting] = useState<MasteryCardView | null>(null)
  const [focusTarget, setFocusTarget] = useState<string | null>(null)
  const root = useRef<HTMLElement>(null)
  const live = cards.filter((c) => !c.archived)
  const archived = cards.filter((c) => c.archived)

  // Focus follows the card's toggle (or the next card after a delete) once the DOM has moved.
  useEffect(() => {
    if (!focusTarget) return
    const el = root.current?.querySelector<HTMLElement>(`[data-testid="${focusTarget}"]`)
    if (el) {
      el.focus()
      setFocusTarget(null)
    }
  }, [focusTarget, cards])

  const archive = (c: MasteryCardView): void => {
    void dispatch({ t: 'node.archive', id: c.id, archived: !c.archived }, { noUndo: true })
    announce(t(c.archived ? 'announce.unarchived' : 'announce.archived', { title: c.title }))
    setFocusTarget(`mastery-archive-${c.id}`)
  }
  const remove = (c: MasteryCardView): void => {
    const i = cards.findIndex((x) => x.id === c.id)
    const next = cards[i + 1] ?? cards[i - 1]
    setFocusTarget(next ? `mastery-open-${next.id}` : 'mastery-new')
    setDeleting(null)
    void dispatch(
      { t: 'node.delete', id: c.id, mode: 'cascade', confirmTitle: c.title },
      { undoMessage: t('delete.done', { title: c.title }) }
    )
  }
  const grid = (list: MasteryCardView[]): React.JSX.Element => (
    <div className="pq-mgrid">
      {list.map((c) => (
        <MasteryCard
          key={c.id}
          card={c}
          index={cards.indexOf(c)}
          onArchive={archive}
          onDelete={setDeleting}
        />
      ))}
    </div>
  )

  return (
    <section
      ref={root}
      data-testid="page-masteries"
      data-slot="masteries-page"
      className="flex flex-col gap-4"
    >
      <Panel level={2} title={t('title')} testId="masteries-live" win="masteries">
        <div className="pq-mtool" data-slot="masteries-toolbar">
          {cards.length > 0 ? (
            <p className="pq-mtool-summary pq-figs" data-testid="masteries-summary">
              {archived.length > 0
                ? t('summary', { live: live.length, archived: archived.length })
                : t('summaryOnly', { count: live.length })}
            </p>
          ) : (
            <span />
          )}
          <Button
            variant="primary"
            data-testid="mastery-new"
            onClick={() => emitIntent('newMastery')}
          >
            <Icon name="ui.plus" size={8} />
            {t('new')}
          </Button>
        </div>
        {live.length === 0 ? (
          <EmptyState
            testId="masteries-empty"
            icon="empty.tent"
            title={t('empty.title')}
            body={t('empty.body')}
          />
        ) : (
          grid(live)
        )}
      </Panel>
      {archived.length > 0 ? (
        <Panel level={3} title={t('archivedTitle')} testId="masteries-archived" win="archived">
          {grid(archived)}
        </Panel>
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
          onConfirm={() => remove(deleting)}
        />
      ) : null}
    </section>
  )
}
