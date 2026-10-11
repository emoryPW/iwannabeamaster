// R9 LEAD 9: the light beats of the pixel skin carry a 16 (toast) or 24 (banner) art px item-frame icon.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import { createTestCore, renderWithCore, settle } from '@renderer/data/testing'
import { SkinProvider } from '@renderer/skins'
import { CelebrationHost } from './CelebrationHost'
import { setResultsSession } from './session'
import { emitChange, resetEmitter } from './testkit'

afterEach(cleanup)

async function show() {
  resetEmitter()
  setResultsSession(null)
  const core = createTestCore({ prefs: { reduceMotion: 'on' } })
  renderWithCore(
    <SkinProvider skin="pixel">
      <CelebrationHost />
    </SkinProvider>,
    { core }
  )
  await settle(() => emitChange(core, [{ t: 'DailyTargetMet', day: '2001-02-03' }]))
}

describe('light beat icon', () => {
  it('draws the kind icon in the pixel skin', async () => {
    await show()
    const beat = await screen.findByTestId('celebration-toast')
    const icon = beat.querySelector('[data-testid="celebration-icon"]')
    expect(icon).not.toBeNull()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(['16', '24']).toContain(icon?.getAttribute('data-size'))
    // The frame is a pixel sprite (round at tier 1, hexagon at tier 2) holding the day ring sprite.
    expect(icon?.querySelector('.pq-cel-frame')).toHaveAttribute(
      'data-shape',
      icon?.getAttribute('data-tier') === '1' ? 'round' : 'hexagon'
    )
    expect(icon?.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2)
  })
})
