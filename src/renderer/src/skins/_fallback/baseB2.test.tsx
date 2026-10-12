// SKN-07b (achievements): base parts B2 render their fixtures and pass axe.
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations } from '@renderer/data/testing'
import zhAchievements from '@shared/locales/zh-CN/achievements.json'
import { part as itemPart } from './AchievementItem'
import { part as wallPart } from './AchievementWall'
import { baseParts } from './index'
import { makeWallSets, runWallContract } from './wallContract'

const Item = itemPart.component

describe('SKN-07b base parts B2', () => {
  it('registers both parts under their names', () => {
    expect(baseParts.AchievementItem).toBe(itemPart.component)
    expect(baseParts.AchievementWall).toBe(wallPart.component)
  })

  it('AchievementItem renders each state and size and passes axe', async () => {
    const items = makeWallSets().flatMap((s) => s.items)
    const pick = (state: string) => items.find((i) => i.state === state)!
    const { container } = render(
      <I18nextProvider i18n={createI18n('en')}>
        <Item item={pick('earned')} size="slot" testId="achievement-E" />
        <Item item={pick('next')} size="slot" testId="achievement-N" />
        <Item item={pick('locked')} size="mini" testId="achievement-L" />
        <Item item={pick('hidden')} size="detail" testId="achievement-H" selected />
      </I18nextProvider>
    )
    expect(screen.getByTestId('achievement-E').querySelector('h4')?.textContent).toBe(
      'hours item 1'
    )
    expect(screen.getByTestId('earned-date').textContent).toBe('10/5/2026')
    expect(screen.getByTestId('achievement-N').textContent).toContain('234 / 300 h')
    expect(screen.getByTestId('achievement-H').querySelector('h4')?.textContent).toBe('???')
    expect(screen.getByTestId('achievement-H').textContent).not.toContain('Description')
    await expectNoAxeViolations(container)
  })
})

describe('SKN-07b seeded copy', () => {
  it('resolves hiddenLeft plurals from the seeded en copy, not from a defaultValue', () => {
    const t = createI18n('en').getFixedT('en', 'achievements')
    expect(t('achievements.inv.hiddenLeft', { count: 1 })).toBe('1 hidden one still to find')
    expect(t('achievements.inv.hiddenLeft', { count: 3 })).toBe('3 hidden ones still to find')
  })
})

runWallContract(wallPart.component, {
  describe,
  it,
  expect,
  render,
  screen,
  within,
  userEvent,
  zhSeeded: 'inv' in zhAchievements.achievements,
  axe: expectNoAxeViolations,
  wrap: (node, lang) => <I18nextProvider i18n={createI18n(lang)}>{node}</I18nextProvider>
})
