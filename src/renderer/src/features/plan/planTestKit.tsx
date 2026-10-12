// Shared helpers of the Plan page tests (plan.test.tsx, plan.pins.test.tsx).
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Id, PlanBlock } from '@shared/types'
import { emitIntent } from '@renderer/data'
import { createTestCore, renderWithCore, settle, type TestCore } from '@renderer/data/testing'
import PlanHost from './host'
import PlanPage from './index'

export const MIN = 60_000
export const TODAY = '2026-03-10'
export const YESTERDAY = '2026-03-09' // a Monday

export async function world(
  lang: 'en' | 'zh-CN' = 'en'
): Promise<{ core: TestCore; a: Id; b: Id }> {
  const core = createTestCore({ lang })
  await core.dispatch({ t: 'mastery.create', title: 'AI', lang, templateId: 'ai' })
  await core.dispatch({ t: 'meta.mark', key: 'firstRunDone' })
  const leaves = [...core.store.state().nodes.values()].filter(
    (n) => n.parentId !== null && n.deletedAt === null
  )
  return { core, a: leaves[0]?.id ?? '', b: leaves[1]?.id ?? '' }
}

export const mount = (core: TestCore) =>
  renderWithCore(
    <main>
      <PlanPage />
      <PlanHost />
    </main>,
    { core }
  )

export const blocks = (core: TestCore): PlanBlock[] =>
  [...core.store.state().planBlocks.values()].filter((b) => b.deletedAt === null)

export async function addBlock(
  core: TestCore,
  nodeId: Id,
  day: string,
  plannedMin: number,
  startMin: number | null = null
) {
  const r = await core.dispatch({ t: 'plan.create', nodeId, day, startMin, plannedMin })
  if (!r.ok) throw new Error(`plan.create ${r.code}`)
  const id = r.value.applied?.patch.planBlocks?.[0]?.id
  if (!id) throw new Error('no block id')
  return id
}

/** Minute by minute, as the timer bar tests do (a big jump reads as sleep). */
export async function run(core: TestCore, minutes: number): Promise<void> {
  for (let i = 0; i < minutes; i++) {
    core.clock.advance(MIN)
    await settle(() => core.transport.tick())
  }
}

export async function openEditor(nodeId: Id, day?: string): Promise<void> {
  await settle(() => emitIntent('planEditor', { nodeId, ...(day ? { day } : {}) }))
}
export const setDate = (day: string): void => {
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: day } })
}
export const save = async (): Promise<void> => {
  await userEvent.setup().click(screen.getByTestId('plan-editor-save'))
  await settle()
}
export const chip = (n: number) => screen.getByTestId(`plan-weekday-${n}`)
