// Mastery workspace (scr/mastery 1): row 1 character sheet and skills, row 2 goal tree and the edit window.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { masteryView, treeView } from '@core/views'
import { heroView } from '@core/views/quest'
import { skillsView } from '@core/views/questLists'
import type { Id } from '@shared/types'
import { useDerived, useDispatch } from '@renderer/data'
import { Icon, Panel } from '@renderer/skins'
import { EmptyState } from '@renderer/ui/EmptyState'
import { Tabs } from '@renderer/ui/Tabs'
import { useWide } from '@renderer/ui/useWide'
import { CharacterSheet } from './CharacterSheet'
import { DeleteNodeDialog } from './DeleteNodeDialog'
import { GraphTab } from './GraphTab'
import { MosaicTab } from './MosaicTab'
import { NodePanel } from './NodePanel'
import { Outline } from './Outline'
import { SkillsWindow } from './SkillsWindow'

/** Content width, in art px, from which the goal tree is 400 wide (scr/mastery 1 Wide: content about 678). */
const WIDE_ART_PX = 678

export function MasteryWorkspace({ id }: { id: Id }): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const dispatch = useDispatch()
  const pageRef = useRef<HTMLElement | null>(null)
  const wide = useWide(pageRef, WIDE_ART_PX)
  const view = useDerived('masteryView', ({ state, ctx }) => masteryView(state, ctx, id), {
    deps: [id]
  })
  const hero = useDerived('heroView', ({ state, ctx }) => heroView(state, ctx, id), { deps: [id] })
  const tree = useDerived('treeView', ({ state }) => treeView(state, id), { deps: [id] })
  const [tab, setTab] = useState('outline')
  const [selected, setSelected] = useState<Id | null>(null)
  const [open, setOpen] = useState<Record<Id, boolean>>({})
  const [deleting, setDeleting] = useState<Id | null>(null)
  // Session-only: the sheet and Skills fold into one line so the goal tree gets the screen (G-19).
  const [folded, setFolded] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)
  const pendingTitle = useRef<Id | null>(null)
  const pendingRow = useRef<Id | null>(null)

  const rows = tree?.rows ?? []
  const skills = useMemo(() => (tree ? skillsView(tree) : null), [tree])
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

  // A skill row picked: its node is selected, the Outline shows and that row takes focus once it is drawn.
  useEffect(() => {
    const want = pendingRow.current
    if (!want || tab !== 'outline') return
    const el = document.querySelector<HTMLElement>(`[data-testid="node-row-${want}"]`)
    if (el) {
      pendingRow.current = null
      el.focus()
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
          icon="empty.signpost"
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
    <section
      ref={pageRef}
      data-testid="page-mastery"
      className="pq-mastery flex flex-col gap-4"
      data-wide={wide ? '' : undefined}
    >
      <div className="pq-mastery-top" data-slot="mastery-top" data-folded={folded ? '' : undefined}>
        <div data-slot="mastery-sheet" className="pq-mastery-slot">
          <CharacterSheet
            view={view}
            hero={hero}
            collapsed={folded}
            skillsTotal={skills?.total ?? 0}
            onToggle={() => setFolded((f) => !f)}
          />
        </div>
        <div data-slot="mastery-skills" className="pq-mastery-slot" hidden={folded}>
          {skills && !folded ? (
            <SkillsWindow
              skills={skills}
              selectedId={selectedId}
              onSelect={(rowId) => {
                setSelected(rowId)
                setTab('outline')
                pendingRow.current = rowId
              }}
            />
          ) : null}
        </div>
      </div>
      <div className="pq-mastery-work" data-slot="mastery-work">
        <div data-slot="mastery-tree" className="pq-mastery-slot">
          <Panel level={3} title={t('tabs.title')} testId="goal-tree" className="pq-mastery-tree">
            <Tabs
              label={t('tabs.label')}
              value={tab}
              onChange={setTab}
              tabs={[
                {
                  id: 'outline',
                  label: t('tabs.outline'),
                  icon: <Icon name="ui.dots" size={12} />,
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
                  icon: <Icon name="glyph.tree" size={16} />,
                  content: <GraphTab tree={tree} focusId={selectedId} onFocusNode={setSelected} />
                },
                {
                  id: 'mosaic',
                  label: t('tabs.mosaic'),
                  icon: <Icon name="glyph.sun" size={16} />,
                  content: <MosaicTab masteryId={id} />
                }
              ]}
            />
          </Panel>
        </div>
        <div data-slot="mastery-edit" className="pq-mastery-slot">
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
