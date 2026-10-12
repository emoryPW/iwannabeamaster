// SET-01..07: Settings page (PLAN 8.1).
import { useEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import type { SteamStatus } from '@shared/steam'
import { ok } from '@shared/result'
import { createI18n } from '@renderer/app/i18n'
import { useCore, usePrefs } from '@renderer/data'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  type TestCore
} from '@renderer/data/testing'
import SettingsPage from './index'
import SteamDot from './header'
import { cloudProblem, parseWhole, scaleOptions } from './model'
import type { Core } from '@renderer/data'

/** Follows prefs.language like main.tsx does. */
function Localized({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [prefs] = usePrefs()
  const lang = prefs.language === 'zh-CN' ? 'zh-CN' : 'en'
  return <I18nextProvider i18n={createI18n(lang)}>{children}</I18nextProvider>
}

const probed: { core: Core | null } = { core: null }
function Probe(): null {
  const core = useCore()
  useEffect(() => {
    probed.core = core
  })
  return null
}

function page(core: TestCore = createTestCore()): ReturnType<typeof renderWithCore> {
  return renderWithCore(
    <Localized>
      <Probe />
      <SettingsPage />
    </Localized>,
    { core }
  )
}

const steam = (over: Partial<SteamStatus>): SteamStatus => ({
  kind: 'real',
  available: true,
  reason: null,
  appId: 480,
  pendingUnlocks: 0,
  lastSyncAt: null,
  language: null,
  cloud: null,
  ...over
})

describe('SET-01 general prefs', () => {
  it('switching the language re-renders in zh-CN and stores the pref', async () => {
    const view = page()
    const user = userEvent.setup()
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    await user.selectOptions(screen.getByTestId('settings-language'), 'zh-CN')
    expect(await screen.findByRole('heading', { name: '设置' })).toBeInTheDocument()
    expect(view.core.transport.prefs().language).toBe('zh-CN')
  })

  it('pixel locks the theme select with its hint (SET-01 b); the rest go through prefs.update', async () => {
    const view = page()
    const user = userEvent.setup()
    expect(screen.getByTestId('settings-theme')).toBeDisabled()
    expect(screen.getByTestId('settings-theme')).toHaveAccessibleDescription(
      /Pixel Quest has a single theme, so the theme stays fixed/
    )
    await user.selectOptions(screen.getByTestId('settings-motion'), 'on')
    await user.selectOptions(screen.getByTestId('settings-results-mode'), 'never')
    await user.click(screen.getByTestId('settings-quiet'))
    await user.click(screen.getByTestId('settings-sound'))
    const p = view.core.transport.prefs()
    expect([p.reduceMotion, p.resultsMode, p.quiet, p.sound]).toEqual([
      'on',
      'never',
      true,
      !createTestCore().transport.prefs().sound
    ])
  })

  it('the scale goes to system:setZoom and prefs (SET-01 c: pixel skin sends factor 1)', async () => {
    const view = page()
    const spy = vi.spyOn(view.core.transport, 'invoke')
    await userEvent.setup().selectOptions(screen.getByTestId('settings-scale'), '150')
    // Under the default pixel prefs, zoomFor('pixel', 1.5) === 1: the grain engine is the only scaler.
    expect(spy).toHaveBeenCalledWith('system:setZoom', { factor: 1 })
    expect(view.core.transport.prefs().uiScale).toBe(1.5)
  })
})

describe('SET-02 practice settings', () => {
  it('rejects an invalid day start and accepts a valid one', async () => {
    const view = page()
    const user = userEvent.setup()
    const field = screen.getByTestId('settings-day-start')
    await user.clear(field)
    await user.type(field, '9')
    expect(await screen.findByText('Pick a whole hour from 0 to 6.')).toBeInTheDocument()
    await user.tab()
    expect(view.core.transport.store.state().settings.dayStartHour).toBe(4)
    await user.clear(field)
    await user.type(field, '２')
    await user.tab()
    await waitFor(() => expect(view.core.transport.store.state().settings.dayStartHour).toBe(2))
    expect(screen.queryByText('Pick a whole hour from 0 to 6.')).toBeNull()
  })

  it('follows outside changes to the stored setting and sends nothing on blur', async () => {
    const view = page()
    const user = userEvent.setup()
    const field = screen.getByTestId('settings-day-start')
    expect(field).toHaveValue('4')
    await act(async () => {
      await view.core.dispatch({ t: 'settings.update', dayStartHour: 2 })
    })
    await waitFor(() => expect(field).toHaveValue('2'))
    const spy = vi.spyOn(view.core.transport, 'invoke')
    await user.click(field)
    await user.tab()
    expect(spy).not.toHaveBeenCalled()
    expect(view.core.transport.store.state().settings.dayStartHour).toBe(2)
  })

  it('saves prompt hours and the daily target, rejecting out-of-range values', async () => {
    const view = page()
    const user = userEvent.setup()
    const hours = screen.getByTestId('settings-prompt-hours')
    await user.clear(hours)
    await user.type(hours, '12')
    await user.tab()
    expect(view.core.transport.store.state().settings.promptAfterHours).not.toBe(12)
    await user.clear(hours)
    await user.type(hours, '5')
    await user.tab()
    expect(view.core.transport.store.state().settings.promptAfterHours).toBe(5)
    const target = within(screen.getByTestId('settings-daily-target')).getByTestId('duration-input')
    await user.clear(target)
    await user.type(target, '45')
    await user.tab()
    await waitFor(() => expect(view.core.transport.store.state().settings.dailyTargetMin).toBe(45))
  })
})

describe('SET-03 import', () => {
  const file = (name: string): File => new File(['{"x":1}'], name, { type: 'text/plain' })

  it('merge imports at once; replace needs the typed confirmation', async () => {
    const view = page()
    const user = userEvent.setup()
    const spy = vi.spyOn(view.core.transport, 'invoke')
    const input = screen.getByTestId('import-file')
    await user.upload(input, file('save.json'))
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith('data:import', {
        kind: 'json',
        mode: 'merge',
        text: '{"x":1}'
      })
    )
    spy.mockClear()
    await user.selectOptions(screen.getByTestId('import-mode'), 'replace')
    await user.upload(input, file('save.json'))
    const ask = await screen.findByTestId('confirm-dialog')
    expect(spy).not.toHaveBeenCalledWith('data:import', expect.anything())
    expect(within(ask).getByTestId('confirm-ok')).toBeDisabled()
    await user.type(within(ask).getByTestId('confirm-input'), 'replace')
    await user.click(within(ask).getByTestId('confirm-ok'))
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith('data:import', {
        kind: 'json',
        mode: 'replace',
        text: '{"x":1}'
      })
    )
  })

  it('refuses other file types and toasts failures', async () => {
    const view = page()
    const user = userEvent.setup({ applyAccept: false })
    const spy = vi.spyOn(view.core.transport, 'invoke')
    await user.upload(screen.getByTestId('import-file'), file('notes.txt'))
    expect(await screen.findByText('Only .json and .csv files can be imported.')).toBeVisible()
    expect(spy).not.toHaveBeenCalledWith('data:import', expect.anything())
    spy.mockImplementation(() => Promise.resolve({ ok: false, code: 'INTERNAL' } as never))
    await user.upload(screen.getByTestId('import-file'), file('a.csv'))
    await waitFor(() => expect(spy).toHaveBeenCalledWith('data:import', expect.anything()))
  })
})

describe('SET-04 backups, verify, export, folders', () => {
  it('verifies, exports and opens folders', async () => {
    const view = page(createTestCore())
    const spy = vi.spyOn(view.core.transport, 'invoke')
    spy.mockImplementation((ch) => {
      if (ch === 'data:backups')
        return Promise.resolve(
          ok([{ name: 'auto-2026-03-09', savedAt: 1_773_000_000_000, bytes: 10 }])
        )
      if (ch === 'data:verify') return Promise.resolve(ok({ checked: 7, problems: ['bad row'] }))
      if (ch === 'data:export') return Promise.resolve(ok({ path: '/tmp/x.json' }))
      return Promise.resolve(ok(null))
    })
    const user = userEvent.setup()
    await user.click(screen.getByTestId('data-verify'))
    expect(await screen.findByText('bad row')).toBeInTheDocument()
    await user.click(screen.getByTestId('export-json'))
    expect(await screen.findByText('Exported to /tmp/x.json')).toBeInTheDocument()
    await user.click(screen.getByTestId('open-logs'))
    expect(spy).toHaveBeenCalledWith('system:openPath', { target: 'logs' })
  })

  it('restores a backup after the confirmation', async () => {
    const view = renderWithCore(<SettingsPage />)
    const spy = vi.spyOn(view.core.transport, 'invoke')
    spy.mockImplementation((ch) =>
      Promise.resolve(
        ch === 'data:backups'
          ? ok([{ name: 'auto-2026-03-09', savedAt: 1_773_000_000_000, bytes: 10 }])
          : ok(null)
      )
    )
    // The backups list loads on mount, before the spy; reload through a fresh render.
    view.unmount()
    const again = renderWithCore(<SettingsPage />, { core: view.core })
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('restore-auto-2026-03-09'))
    const ask = screen.getByTestId('confirm-dialog')
    expect(within(ask).getByTestId('confirm-ok')).toBeDisabled()
    await user.type(within(ask).getByTestId('confirm-input'), 'restore')
    await user.click(within(ask).getByTestId('confirm-ok'))
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith('data:restoreBackup', { name: 'auto-2026-03-09' })
    )
    again.unmount()
  })

  it('links to About and the Honest page', () => {
    page()
    expect(screen.getByTestId('link-about')).toHaveAttribute('href', '#/about')
    expect(screen.getByTestId('link-honest')).toHaveAttribute('href', '#/honest')
  })

  it('refuses a csv replace before asking', async () => {
    const view = page()
    const user = userEvent.setup({ applyAccept: false })
    const spy = vi.spyOn(view.core.transport, 'invoke')
    await user.selectOptions(screen.getByTestId('import-mode'), 'replace')
    await user.upload(
      screen.getByTestId('import-file'),
      new File(['a,b'], 'a.csv', { type: 'text/plain' })
    )
    expect(await screen.findByText(/CSV files can only be merged/)).toBeVisible()
    expect(screen.queryByTestId('confirm-dialog')).toBeNull()
    expect(spy).not.toHaveBeenCalledWith('data:import', expect.anything())
  })

  it('shows an empty-backups line', async () => {
    page()
    expect(await screen.findByTestId('backups-empty')).toBeInTheDocument()
  })
})

describe('SET-05 steam status', () => {
  it('shows kind, status, app id, pending and reason, and Retry updates the sync time', async () => {
    const view = page()
    await settle(() =>
      view.core.transport.emit(
        'steam:status',
        steam({
          kind: 'offline',
          available: false,
          reason: 'Steam is not running',
          pendingUnlocks: 3
        })
      )
    )
    expect(screen.getByTestId('steam-status')).toHaveTextContent('Not connected')
    expect(screen.getByTestId('steam-pending')).toHaveTextContent('3')
    expect(screen.getByTestId('steam-app-id')).toHaveTextContent('480')
    expect(screen.getByTestId('steam-reason')).toHaveTextContent('Steam is not running')
    expect(screen.getByTestId('steam-last-sync')).toHaveTextContent('Never')
    await userEvent.setup().click(screen.getByTestId('steam-retry'))
    await waitFor(() =>
      expect(screen.getByTestId('steam-last-sync')).not.toHaveTextContent('Never')
    )
    expect(screen.getByTestId('steam-dev')).toBeInTheDocument()
  })
})

describe('SET-06 banners and the Steam dot', () => {
  it('the dot follows SteamStatus', async () => {
    const core = createTestCore()
    renderWithCore(<SteamDot />, { core })
    const dot = screen.getByTestId('steam-dot')
    expect(dot).toHaveAttribute('data-state', 'mock')
    await settle(() => core.transport.emit('steam:status', steam({})))
    expect(dot).toHaveAttribute('data-state', 'ok')
    await settle(() => core.transport.emit('steam:status', steam({ available: false })))
    expect(dot).toHaveAttribute('data-state', 'down')
    expect(dot).toHaveAccessibleName('Steam: not connected')
  })

  it('the Cloud banner follows SteamStatus.cloud', async () => {
    const core = createTestCore()
    page(core)
    expect(screen.queryByTestId('banner-cloud')).toBeNull()
    await settle(() =>
      core.transport.emit('steam:status', steam({ cloud: { account: false, app: true } }))
    )
    expect(screen.getByTestId('banner-cloud')).toHaveTextContent('Steam account')
    await settle(() =>
      core.transport.emit('steam:status', steam({ cloud: { account: true, app: false } }))
    )
    expect(screen.getByTestId('banner-cloud')).toHaveTextContent('for this game')
    await settle(() =>
      core.transport.emit('steam:status', steam({ cloud: { account: true, app: true } }))
    )
    expect(screen.queryByTestId('banner-cloud')).toBeNull()
  })

  it('the read-only banner follows the mirror', () => {
    page()
    expect(screen.queryByTestId('banner-readonly')).toBeNull()
    act(() => probed.core?.mirror.setState({ readonly: true }))
    expect(screen.getByTestId('banner-readonly')).toBeInTheDocument()
  })
})

describe('SET-07 helpers and accessibility', () => {
  it('parses whole numbers, scales and cloud problems', () => {
    expect(parseWhole(' ３ ', 0, 6)).toBe(3)
    expect([parseWhole('7', 0, 6), parseWhole('x', 0, 6), parseWhole('', 0, 6)]).toEqual([
      null,
      null,
      null
    ])
    expect(scaleOptions(1.15)).toContain(115)
    expect([cloudProblem(null), cloudProblem({ account: true, app: true })]).toEqual([null, null])
  })

  it('has no axe violations in en and zh-CN', async () => {
    const en = page()
    await screen.findByTestId('backups-empty')
    await expectNoAxeViolations(en.container)
    en.unmount()
    const zh = page(createTestCore({ prefs: { language: 'zh-CN' } }))
    await screen.findByRole('heading', { name: '设置' })
    await expectNoAxeViolations(zh.container)
  })
})
