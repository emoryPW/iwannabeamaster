// Mastery workspace (PLAN 8.1): header, tabs Outline | Graph | Mosaic, and the side panel of the selected node.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { masteryView, treeView } from '@core/views'
import type { Id } from '@shared/types'
import { useDerived, useDispatch } from '@renderer/data'
import { EmptyState } from '@renderer/ui/EmptyState'
import { Tabs } from '@renderer/ui/Tabs'
import { DeleteNodeDialog } from './DeleteNodeDialog'
import { GraphTab } from './GraphTab'
import { MasteryHeader } from './MasteryHeader'
import { MosaicTab } from './MosaicTab'
import { NodePanel } from './NodePanel'
import { Outline } from './Outline'

export function MasteryWorkspace({ id }: { id: Id }): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const dispatch = useDispatch()
  const view = useDerived('masteryView', ({ state, ctx }) => masteryView(state, ctx, id), {
    deps: [id]
  })
  const tree = useDerived('treeView', ({ state }) => treeView(state, id), { deps: [id] })
  const [tab, setTab] = useState('outline')
  const [selected, setSelected] = useState<Id | null>(null)
  const [open, setOpen] = useState<Record<Id, boolean>>({})
  const [deleting, setDeleting] = useState<Id | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const pendingTitle = useRef<Id | null>(null)

  const rows = tree?.rows ?? []
  const selectedRow = rows.find((r) => r.id === selected) ?? rows[0]
  const selectedId = selectedRow?.id ?? id

  // A node that was just created gets its title selected for typing once it shows up.
  useEffect(() => {
    const want = pendingTitle.current
    if (want && selectedRow?.id === want && titleRef.current) {
      pendingTitle.current = null
      titleRef.current.focus()
      titleRef.current.select()
    }
  })

  const created = (newId: Id, parentId: Id): void => {
    setOpen((o) => ({ ...o, [parentId]: true }))
    pendingTitle.current = newId
    setSelected(newId)
  }
  const addChild = async (): Promise<void> => {
    const parentId = selectedRow?.id ?? id
    const reply = await dispatch({
      t: 'node.create',
      parentId,
      title: t('node.newTitle')
    })
    const newId = reply.ok ? reply.value.applied?.patch.nodes?.[0]?.id : undefined
    if (newId) created(newId, parentId)
  }
  // Cmd/Ctrl+N adds a child under the selected node (PLAN 8.1).
  const addRef = useRef<() => void>(() => undefined)
  useEffect(() => {
    addRef.current = () => void addChild()
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key.toLowerCase() !== 'n' || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return
      if (e.defaultPrevented || e.isComposing) return
      if (document.querySelector('[aria-modal="true"]')) return
      e.preventDefault()
      addRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!view || !tree) {
    return (
      <section data-testid="page-mastery">
        <EmptyState
          title={t('notFound.title')}
          body={t('notFound.body')}
          action={<a href="#/masteries">{t('notFound.back')}</a>}
        />
      </section>
    )
  }

  const focusRow = (rowId: Id): void => {
    document.querySelector<HTMLElement>(`[data-testid="node-row-${rowId}"]`)?.focus()
  }
  const reorder = (nodeId: Id, dir: -1 | 1): void => {
    const row = rows.find((r) => r.id === nodeId)
    if (!row || row.parentId === null) return
    const sibs = rows.filter((r) => r.parentId === row.parentId)
    const i = sibs.findIndex((r) => r.id === nodeId)
    if (dir === -1 && i > 0) {
      void dispatch(
        { t: 'node.reorder', id: nodeId, afterId: sibs[i - 2]?.id ?? null },
        { noUndo: true }
      )
    } else if (dir === 1 && i >= 0 && i < sibs.length - 1) {
      void dispatch(
        { t: 'node.reorder', id: nodeId, afterId: sibs[i + 1]?.id ?? null },
        { noUndo: true }
      )
    }
  }
  const deleteRow = rows.find((r) => r.id === deleting)

  return (
    <section data-testid="page-mastery" className="flex flex-col gap-4">
      <MasteryHeader view={view} tree={tree} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Tabs
          label={t('tabs.label')}
          value={tab}
          onChange={setTab}
          tabs={[
            {
              id: 'outline',
              label: t('tabs.outline'),
              content: (
                <Outline
                  rows={rows}
                  selectedId={selectedId}
                  open={open}
                  onSelect={setSelected}
                  onToggle={(rowId, value) => setOpen((o) => ({ ...o, [rowId]: value }))}
                  onEditTitle={(rowId) => {
                    setSelected(rowId)
                    titleRef.current?.focus()
                    titleRef.current?.select()
                  }}
                  onDelete={setDeleting}
                  onReorder={reorder}
                  onAdd={() => void addChild()}
                />
              )
            },
            {
              id: 'graph',
              label: t('tabs.graph'),
              content: <GraphTab tree={tree} focusId={selectedId} onFocusNode={setSelected} />
            },
            { id: 'mosaic', label: t('tabs.mosaic'), content: <MosaicTab masteryId={id} /> }
          ]}
        />
        {selectedRow ? (
          <NodePanel
            key={selectedRow.id}
            row={selectedRow}
            rows={rows}
            titleRef={titleRef}
            onLeaveTitle={() => focusRow(selectedRow.id)}
            onDelete={setDeleting}
            onCreated={created}
          />
        ) : null}
      </div>
      {deleteRow ? (
        <DeleteNodeDialog
          row={deleteRow}
          parentTitle={rows.find((r) => r.id === deleteRow.parentId)?.title ?? null}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null)
            setSelected(deleteRow.parentId)
          }}
        />
      ) : null}
    </section>
  )
}
