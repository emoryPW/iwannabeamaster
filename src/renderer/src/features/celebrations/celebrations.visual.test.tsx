// A rank-up ceremony keeps its sigil label, heading and Skip after moving to the skin art facade.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { createTestCore, renderWithCore, settle } from '@renderer/data/testing'
import { SkinProvider } from '@renderer/skins'
import { CelebrationHost } from './CelebrationHost'
import { setResultsSession } from './session'
import { emitChange, resetEmitter } from './testkit'

afterEach(cleanup)

describe('rank-up art', () => {
  it('keeps the sigil label, heading and Skip for an actual rank-up', async () => {
    resetEmitter()
    setResultsSession(null)
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await settle(() => emitChange(core, [{ t: 'RankUp', masteryId: 'm', from: 2, to: 3 }]))
    const dialog = screen.getByTestId('rank-up-dialog')
    expect(dialog).toHaveTextContent('You reached Apprentice')
    expect(within(dialog).getByRole('img', { name: /Rank sigil/ })).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('celebration-skip'))
    expect(screen.queryByTestId('rank-up-dialog')).toBeNull()
  })

  async function master(prefs: Record<string, unknown>) {
    resetEmitter()
    setResultsSession(null)
    const core = createTestCore({ prefs })
    renderWithCore(
      <SkinProvider skin="pixel">
        <CelebrationHost />
      </SkinProvider>,
      { core }
    )
    await settle(() => emitChange(core, [{ t: 'RankUp', masteryId: 'm', from: 10, to: 11 }]))
    return screen.queryByTestId('rank-up-dialog')
  }

  it('routes the actual Master rank-up to the master stage with the strongest burst', async () => {
    const dialog = await master({ reduceMotion: 'off' })
    expect(dialog).not.toBeNull()
    const stage = await within(dialog as HTMLElement).findByTestId('celebration-stage')
    expect(stage).toHaveAttribute('data-kind', 'master')
    expect(stage).toHaveAttribute('data-motion', 'on')
    expect(within(stage).getByTestId('celebration-burst')).toHaveAttribute('data-level', '3')
    expect(within(dialog as HTMLElement).getByTestId('celebration-skip')).toBeInTheDocument()
  })

  it('Reduce Motion keeps the master stage static with no burst', async () => {
    const dialog = await master({ reduceMotion: 'on' })
    const stage = await within(dialog as HTMLElement).findByTestId('celebration-stage')
    expect(stage).toHaveAttribute('data-kind', 'master')
    expect(stage).toHaveAttribute('data-motion', 'off')
    expect(within(stage).queryByTestId('celebration-burst')).toBeNull()
  })

  it('Quiet shows no pictorial overlay', async () => {
    const dialog = await master({ quiet: true })
    expect(screen.queryByTestId('celebration-stage')).toBeNull()
    if (dialog) expect(dialog.querySelector('svg[role="img"], [role="img"]')).toBeNull()
  })
})
