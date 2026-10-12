// ABT-01..02, ABT-04: About (PLAN 8.1).
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getAppVersion } from '@shared/buildInfo'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import en from '@shared/locales/en/about.json'
import zh from '@shared/locales/zh-CN/about.json'
import AboutPage from './index'
import { CREDITS } from './credits'

describe('ABT-01 about page', () => {
  it('shows the version, opens the logs and lists every credit', async () => {
    const core = createTestCore()
    const spy = vi.spyOn(core.transport, 'invoke')
    const view = renderWithCore(<AboutPage />, { core })
    expect(screen.getByTestId('about-version')).toHaveTextContent(`Version ${getAppVersion()}`)
    expect(screen.getByTestId('about-credits').children).toHaveLength(CREDITS.length)
    await userEvent.setup().click(screen.getByTestId('about-logs'))
    expect(spy).toHaveBeenCalledWith('system:openPath', { target: 'logs' })
    await expectNoAxeViolations(view.container)
  })

  it('renders in zh-CN', () => {
    renderWithCore(<AboutPage />, { lang: 'zh-CN' })
    expect(screen.getByRole('heading', { name: '致谢' })).toBeInTheDocument()
  })
})

describe('ABT-02 credits data', () => {
  it('names the notices PLAN 8.3 promises', () => {
    const names = CREDITS.map((c) => c.name)
    expect(names).toEqual(
      expect.arrayContaining(['Inter', 'Noto Sans SC', 'JetBrains Mono', 'Lucide'])
    )
    expect(CREDITS.every((c) => c.url.startsWith('https://'))).toBe(true)
  })
})

describe('ABT-04 credit notes and art credit', () => {
  it('shows the Fusion Pixel note, the CC BY line and no urls', () => {
    const { container } = renderWithCore(<AboutPage />)
    const fusion = CREDITS.find((c) => c.name === 'Fusion Pixel Font')
    expect(fusion?.note).toBeTruthy()
    expect(screen.getByTestId('about-credits')).toHaveTextContent(fusion?.note ?? '')
    expect(screen.getByTestId('about-art-credit')).toHaveTextContent('CC BY 3.0')
    expect(screen.getByTestId('about-camp')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('[data-testid="about-credits"] a')).toBeNull()
  })
})

describe('ABT-04b the art credit is skin neutral', () => {
  it('does not claim pixel art in either language', () => {
    for (const j of [en.about, zh.about]) {
      expect(j.artCredit).not.toMatch(/pixel|像素/i)
      expect(j.creditsIntro).not.toMatch(/pixel|像素/i)
    }
    const icons = CREDITS.find((c) => c.role === 'icons')
    expect(icons?.note ?? '').not.toMatch(/pixel/i)
  })
})
