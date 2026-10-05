// ABT-01..02: About (PLAN 8.1).
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getAppVersion } from '@shared/buildInfo'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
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
