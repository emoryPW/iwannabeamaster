// R2x3: the fallback achievement parts read the seeded `achievements.inv.*` keys (no defaultValue).
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { part as wallPart } from './AchievementWall'
import { baseParts } from './index'
import { WallHarness } from './wallContract'

const Wall = wallPart.component

function mountWall(lang: 'en' | 'zh-CN'): HTMLElement {
  localStorage.removeItem('iwbam.inv.view')
  return render(
    <I18nextProvider i18n={createI18n(lang)}>
      <WallHarness Wall={Wall} />
    </I18nextProvider>
  ).container
}

describe('R2x3 achievement parts use seeded keys', () => {
  it('no defaultValue is left in the part sources', () => {
    const src = import.meta.glob<string>(['./AchievementWall.tsx', './AchievementItem.tsx'], {
      eager: true,
      query: '?raw',
      import: 'default'
    })
    expect(Object.keys(src)).toHaveLength(2)
    for (const text of Object.values(src)) expect(text).not.toContain('defaultValue')
  })

  it('the wall contract helper is not registered as a part', () => {
    expect(baseParts.AchievementWall).toBe(Wall)
    const idx = import.meta.glob<string>('./index.ts', {
      eager: true,
      query: '?raw',
      import: 'default'
    })
    expect(Object.values(idx)[0]).toContain("'!./wallContract.tsx'")
  })

  it('renders Chinese threshold, tier, new and set count, with no English fallback', () => {
    const c = mountWall('zh-CN')
    const text = c.textContent ?? ''
    expect(text).toMatch(/已获得 3 \/ \d+/)
    expect(text).toContain('第 3 档')
    expect(text).toContain('小时')
    expect(screen.getByTestId('inv-recent').textContent).toContain('(新)')
    expect(text).not.toMatch(/achievements\./)
    expect(c.querySelector('[aria-label*="achievements."]')).toBeNull()
    expect(text).not.toMatch(/\b(earned|Tier|New|to go|not yet|Hidden|h)\b/)
  })

  it('renders the English strings in en', () => {
    const c = mountWall('en')
    expect(c.textContent).toMatch(/3 of \d+ earned/)
    expect(c.textContent).toContain('Tier 3, Gold')
    expect(c.textContent).not.toMatch(/achievements\./)
    expect(c.querySelector('[aria-label*="achievements."]')).toBeNull()
  })
})
