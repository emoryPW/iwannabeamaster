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
    expect(screen.getByTestId('masteries-empty').querySelector('[data-empty-icon]')).not.toBeNull()
  })
})

describe('MST-09b archive announcement and focus', () => {
  it('speaks, moves the card to Archived and keeps focus on its toggle', async () => {
    const user = userEvent.setup()
    const s = await setup()
    await user.click(screen.getByTestId(`mastery-archive-${s.piano}`))
    await settle()
    expect(screen.getByTestId('live-polite')).toHaveTextContent('Archived Piano.')
    expect(screen.getByTestId(`mastery-archive-${s.piano}`)).toHaveFocus()
    expect(screen.getByTestId('masteries-archived')).toContainElement(
      screen.getByTestId(`mastery-card-${s.piano}`)
    )
    await expectNoAxeViolations(s.container)
    await user.click(screen.getByTestId(`mastery-archive-${s.piano}`))
    await settle()
    expect(screen.getByTestId('live-polite')).toHaveTextContent('Restored Piano.')
    expect(screen.getByTestId(`mastery-archive-${s.piano}`)).toHaveFocus()
  })

  it('has no accessibility violations with the delete dialog open', async () => {
    const user = userEvent.setup()
    const s = await setup()
    await user.click(screen.getByTestId(`mastery-delete-${s.piano}`))
    await expectNoAxeViolations(document.body)
  })
})

describe('MST-09c summary text', () => {
  it('counts active and archived masteries and card figures', async () => {
    const user = userEvent.setup()
    const s = await setup()
    expect(screen.getByTestId('masteries-summary')).toHaveTextContent('2 masteries')
    expect(screen.getByTestId(`mastery-level-${s.ai}`)).toHaveTextContent('Lv 0')
    expect(screen.getByTestId(`mastery-card-${s.ai}`)).toHaveTextContent('0.0 h of 10,000 h')
    await user.click(screen.getByTestId(`mastery-archive-${s.piano}`))
    await settle()
    expect(screen.getByTestId('masteries-summary')).toHaveTextContent('1 active, 1 archived')
  })
})
