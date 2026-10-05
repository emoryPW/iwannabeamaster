// Shared setup of the mastery tests: the AI template in a test core, rendered as the workspace.
import { screen } from '@testing-library/react'
import type { GoalNode, Id } from '@shared/types'
import {
  createTestCore,
  renderWithCore,
  settle,
  type RenderedWithCore,
  type TestCore
} from '@renderer/data/testing'
import { MasteryWorkspace } from './Workspace'

export interface Harness extends RenderedWithCore {
  rootId: Id
  /** Live node by title (first match). */
  node: (title: string) => GoalNode
  nodes: () => GoalNode[]
  row: (title: string) => HTMLElement
}

export async function createAi(core: TestCore, title = 'AI'): Promise<Id> {
  const r = await core.dispatch({ t: 'mastery.create', title, templateId: 'ai', lang: 'en' })
  if (!r.ok) throw new Error(r.code)
  const root = r.value.applied?.patch.nodes?.find((n) => n.parentId === null)
  if (!root) throw new Error('no root')
  return root.id
}

export async function setupWorkspace(
  render: (core: TestCore, rootId: Id) => React.ReactElement = (_c, id) => (
    <MasteryWorkspace id={id} />
  )
): Promise<Harness> {
  const core = createTestCore()
  const rootId = await createAi(core)
  const ui = renderWithCore(render(core, rootId), { core })
  await settle()
  const nodes = (): GoalNode[] => core.store.toSaveData().nodes.filter((n) => n.deletedAt === null)
  const node = (title: string): GoalNode => {
    const n = nodes().find((x) => x.title === title)
    if (!n) throw new Error(`no node ${title}`)
    return n
  }
  const row = (title: string): HTMLElement => screen.getByTestId(`node-row-${node(title).id}`)
  return Object.assign(ui, { rootId, node, nodes, row })
}
