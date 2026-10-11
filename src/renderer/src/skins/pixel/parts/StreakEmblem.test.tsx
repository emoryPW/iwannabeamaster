import { describe, expect, it } from 'vitest'
import { hudFlame } from './StreakEmblem'

describe('StreakEmblem hud flame', () => {
  it('is 24 art px tall and differs by level', () => {
    const g = [1, 2, 3, 4].map((l) => hudFlame(l, false))
    expect(g[0]).toHaveLength(12)
    expect(new Set(g.map((x) => x.join('|'))).size).toBe(4)
  })
  it('days 0 draws a slate flame', () => {
    const dim = hudFlame(2, true).join('')
    expect(dim).not.toMatch(/[OYRW]/)
    expect(dim).toMatch(/Z/)
  })
})

describe('StreakEmblem test ids', () => {
  it('puts streak-days on the days text alone', async () => {
    const { render, screen } = await import('@testing-library/react')
    const { part } = await import('./StreakEmblem')
    const C = part.component
    render(
      <C
        days={7}
        best={24}
        flameLevel={2}
        size="hud"
        labels={{ days: '7 days', best: 'best 24', flame: 'f' }}
      />
    )
    expect(screen.getByTestId('streak-days').textContent).toBe('7 days')
    expect(screen.getByTestId('streak-best').textContent).toBe('best 24')
  })
})
