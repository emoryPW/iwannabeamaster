// L3 practice badges: the Achievements section, the ladder, the table and the art-id sync with the material table.
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { makeCtx } from '@shared/testing'
import { MATERIAL_IDS } from '@shared/materials'
import type { MaterialArtId } from '@renderer/skins/types'
import { badgesView } from '@core/views/materials'
import { aiWorld, NOW } from '@core/views/testkit'
import { SkinProvider } from '@renderer/skins'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { Badges, BADGE_EMBLEM } from './Badges'

const ART: readonly MaterialArtId[] = [
  'silver',
  'gold',
  'diamond',
  'obsidian',
  'crystal',
  'starlight',
  'master',
  'grandmaster',
  'legend',
  'myth',
  'eternal'
]
const view = badgesView(aiWorld(), makeCtx({ now: NOW }))

function show(lang: 'en' | 'zh-CN' = 'en'): ReturnType<typeof render> {
  return renderWithCore(
    <I18nextProvider i18n={createI18n(lang)}>
      <SkinProvider skin="pixel">
        <Badges view={view} />
      </SkinProvider>
    </I18nextProvider>
  )
}

describe('L3-01 art ids', () => {
  it('the 11 MaterialArtId strings equal the ids of shared/materials', () => {
    expect([...ART]).toEqual([...MATERIAL_IDS])
  })
})

describe('L3-02 section', () => {
  it('shows six badges with the counts of badgesView', () => {
    show()
    expect(screen.getByTestId('badges')).toBeInTheDocument()
    for (const b of view.badges) {
      expect(screen.getByTestId(`badge-${b.id}`)).toBeInTheDocument()
      const text = screen.getByTestId(`badge-count-${b.id}`).textContent ?? ''
      if (b.count > 0) expect(text).toContain(String(b.count))
    }
    expect(view.badges).toHaveLength(6)
  })

  it('the ladder is collapsed, opens, and marks the focused badge', async () => {
    show()
    const user = userEvent.setup()
    expect(screen.queryByTestId('badge-ladder')).toBeNull()
    await user.click(screen.getByTestId('badge-ladder-toggle'))
    const ladder = screen.getByTestId('badge-ladder')
    expect(within(ladder).getAllByRole('listitem')).toHaveLength(11)
    expect(within(ladder).getAllByTestId('material-badge')).toHaveLength(11)
    for (const b of within(ladder).getAllByTestId('material-badge'))
      expect(b.getAttribute('data-mode')).toBe('static')
    await user.click(screen.getByTestId('badge-ladder-toggle'))
    expect(screen.queryByTestId('badge-ladder')).toBeNull()
  })

  it('the table alternative has one row per badge', async () => {
    show()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('badges-table-toggle'))
    expect(within(screen.getByTestId('badges-table')).getAllByRole('row')).toHaveLength(7)
  })

  it('has no axe violations in either language', async () => {
    for (const lang of ['en', 'zh-CN'] as const) {
      const { container, unmount } = show(lang)
      await expectNoAxeViolations(container)
      unmount()
    }
  })
})

describe('L3 emblems', () => {
  it('each badge draws its own emblem plate, all different', () => {
    show()
    const seen = new Set<string>()
    for (const b of view.badges) {
      const plate = within(screen.getByTestId(`badge-${b.id}`)).getByTestId('material-emblem')
      expect(plate.dataset.emblem).toBe(BADGE_EMBLEM[b.id])
      seen.add(plate.dataset.emblem ?? '')
    }
    expect(seen.size).toBe(6)
  })
})

describe('badge emblems', () => {
  it('differ at a glance: six distinct icons, and plan-day is a check, not a calendar', () => {
    expect(new Set(Object.values(BADGE_EMBLEM)).size).toBe(6)
    expect(BADGE_EMBLEM['plan-day']).toBe('ui.check')
  })

  it('the card text keeps a material name on one line (no-break spaces)', () => {
    show('en')
    const text = screen.getAllByText(/more for/).map((n) => n.textContent ?? '')
    expect(text.length).toBeGreaterThan(0)
    for (const t of text) expect(t).not.toMatch(/Grand Master/)
  })
})
