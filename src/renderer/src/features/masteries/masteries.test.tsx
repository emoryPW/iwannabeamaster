import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { useIntent } from '@renderer/data'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle
} from '@renderer/data/testing'
import { createAi } from '@renderer/features/mastery/testkit'
import MasteriesPage from './index'

async function setup() {
  const core = createTestCore()
  const ai = await createAi(core, 'AI')
  const piano = await createAi(core, 'Piano')
  const got = vi.fn()
  function Probe(): null {
    useIntent('newMastery', got)
    return null
  }
  const ui = renderWithCore(
    <>
      <Probe />
      <MasteriesPage />
    </>,
    { core }
  )
  await settle()
  return { ...ui, ai, piano, got }
}

const live = (core: ReturnType<typeof createTestCore>) =>
  core.store.toSaveData().nodes.filter((n) => n.deletedAt === null && n.parentId === null)

describe('MST-09 masteries list', () => {
  it('lists a card per mastery that links to its workspace, and emits newMastery', async () => {
    const user = userEvent.setup()
    const s = await setup()
    expect(screen.getByTestId(`mastery-card-${s.ai}`)).toHaveTextContent('AI')
    expect(screen.getByTestId(`mastery-open-${s.piano}`)).toHaveAttribute(
      'href',
      `#/mastery/${s.piano}`
    )
    await user.click(screen.getByTestId('mastery-new'))
    expect(s.got).toHaveBeenCalledTimes(1)
    await expectNoAxeViolations(s.container)
  })

  it('archives into its own section and unarchives', async () => {
    const user = userEvent.setup()
    const s = await setup()
    await user.click(screen.getByTestId(`mastery-archive-${s.piano}`))
    await settle()
    expect(live(s.core).find((n) => n.id === s.piano)?.archivedAt).not.toBeNull()
    expect(screen.getByRole('heading', { name: 'Archived' })).toBeInTheDocument()
    expect(screen.getByTestId(`mastery-archive-${s.piano}`)).toHaveTextContent('Unarchive')
    await user.click(screen.getByTestId(`mastery-archive-${s.piano}`))
    await settle()
    expect(screen.queryByRole('heading', { name: 'Archived' })).toBeNull()
  })

  it('deletes only with the typed title', async () => {
    const user = userEvent.setup()
    const s = await setup()
    await user.click(screen.getByTestId(`mastery-delete-${s.piano}`))
    expect(screen.getByTestId('confirm-ok')).toBeDisabled()
    await user.type(screen.getByTestId('confirm-input'), 'Piano')
    await user.click(screen.getByTestId('confirm-ok'))
    await settle()
    expect(live(s.core).map((n) => n.title)).toEqual(['AI'])
    expect(screen.queryByTestId(`mastery-card-${s.piano}`)).toBeNull()
    await user.click(screen.getByTestId('toast-undo'))
    await settle()
    expect(
      live(s.core)
        .map((n) => n.title)
        .sort()
    ).toEqual(['AI', 'Piano'])
  })

  it('shows an empty state without masteries', () => {
    renderWithCore(<MasteriesPage />)
    expect(screen.getByTestId('masteries-empty')).toHaveTextContent('Nothing here yet.')
  })
})
