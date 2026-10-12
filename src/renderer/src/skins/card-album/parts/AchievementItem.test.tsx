// ITM-01, ITM-02: the card-album AchievementItem part (slot, detail, mini), through the facade.
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations } from '@renderer/data/testing'
import type { AchievementItemView } from '@shared/questViews'
import { AchievementItem } from '../../parts'
import { makeWallSets } from '../../_fallback/wallContract'
import { wrapCardAlbum } from '../wall/testing'

const base = makeWallSets()[0].items[0]
const states = ['earned', 'next', 'locked', 'hidden'] as const
const SHAPE = { 1: 'bronze', 2: 'silver', 3: 'gold', 4: 'redgold' } as const

describe('ITM-01 every state x tier', () => {
  for (const state of states) {
    for (const tier of [1, 2, 3, 4] as const) {
      it(`renders ${state} tier ${tier} at all sizes`, () => {
        const item: AchievementItemView = {
          ...base,
          state,
          tier,
          earnedOn: state === 'earned' ? '10/5/2026' : null,
          name: state === 'hidden' ? '???' : base.name
        }
        for (const size of ['slot', 'detail', 'mini'] as const) {
          const { container, unmount } = render(
            wrapCardAlbum(<AchievementItem item={item} size={size} testId="x" />)
          )
          const root = screen.getByTestId('x')
          expect(root.getAttribute('data-state')).toBe(state)
          expect(root.getAttribute('data-size')).toBe(size)
          const seal = container.querySelector('svg.ca-medal')
          expect(seal?.getAttribute('aria-hidden')).toBe('true')
          expect(seal?.getAttribute('data-grade')).toBe(state === 'hidden' ? 'bronze' : SHAPE[tier])
          unmount()
        }
      })
    }
  }

  it('an earned medal is foil-coloured, a locked one is a card back', () => {
    const earned = render(
      wrapCardAlbum(<AchievementItem item={{ ...base, state: 'earned' }} size="slot" />)
    )
    expect(earned.container.querySelector('.ca-medal-body')).toBeTruthy()
    expect(earned.container.querySelector('.ca-back-body')).toBeNull()
    earned.unmount()
    const locked = render(
      wrapCardAlbum(<AchievementItem item={{ ...base, state: 'locked' }} size="slot" />)
    )
    expect(locked.container.querySelector('.ca-back-body')).toBeTruthy()
    expect(locked.container.querySelector('.ca-medal-body')).toBeNull()
  })

  it('a hidden item leaks neither its tier nor its name', () => {
    const item: AchievementItemView = {
      ...base,
      state: 'hidden',
      tier: 4,
      name: 'Secret Name',
      description: 'Secret text',
      earnedOn: null
    }
    for (const size of ['slot', 'detail', 'mini'] as const) {
      const { container, unmount } = render(
        wrapCardAlbum(<AchievementItem item={item} size={size} testId="h" />)
      )
      const root = screen.getByTestId('h')
      expect(root.hasAttribute('data-tier')).toBe(false)
      expect(container.textContent).not.toContain('Secret')
      expect(root.getAttribute('aria-label') ?? root.querySelector('h4')?.textContent).toBe('???')
      expect(container.querySelector('svg.ca-medal')?.getAttribute('data-grade')).toBe('bronze')
      unmount()
    }
  })
})

describe('ITM-02 text and badges', () => {
  it('the slot shows the date of an earned item and the progress of the next one', () => {
    const earned = render(
      wrapCardAlbum(
        <AchievementItem item={{ ...base, state: 'earned', earnedOn: '10/5/2026' }} size="slot" />
      )
    )
    expect(screen.getByTestId('earned-date').textContent).toBe('10/5/2026')
    earned.unmount()
    render(wrapCardAlbum(<AchievementItem item={{ ...base, state: 'next' }} size="slot" />))
    expect(screen.getByRole('progressbar')).toBeTruthy()
  })

  it('the detail shows the description, the tier line and the badges', () => {
    render(
      wrapCardAlbum(
        <AchievementItem
          item={{
            ...base,
            state: 'earned',
            earnedOn: '10/5/2026',
            edited: true,
            inGameOnly: true,
            sync: 'sent'
          }}
          size="detail"
        />
      )
    )
    expect(screen.getByText(base.description)).toBeTruthy()
    expect(screen.getByTestId('inv-detail-date')).toBeTruthy()
    expect(screen.getByTestId('edited')).toBeTruthy()
    expect(screen.getByTestId('in-game-only')).toBeTruthy()
    expect(screen.getByTestId('sync-sent')).toBeTruthy()
  })

  it('has no axe violations at any size', async () => {
    const { container } = render(
      wrapCardAlbum(
        <>
          {(['slot', 'detail', 'mini'] as const).map((size) => (
            <AchievementItem
              key={size}
              item={{ ...base, state: 'earned', earnedOn: '10/5/2026' }}
              size={size}
            />
          ))}
        </>
      )
    )
    await expectNoAxeViolations(container)
  })
})
