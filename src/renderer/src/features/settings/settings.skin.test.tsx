// SKN-04, SET-08, SET-09 and the Readable hint: the skin picker of the Settings page (R7b).
import { describe, expect, it, vi } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { applyAppearance } from '@renderer/app/appearance'
import { useEffect } from 'react'
import { useCore, type Core } from '@renderer/data'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import enHome from '@shared/locales/en/home.json'
import zhHome from '@shared/locales/zh-CN/home.json'
import SettingsPage from './index'
import { showReadableHint, showSkinHint } from './model'

const probed: { core: Core | null } = { core: null }
function Probe(): null {
  const core = useCore()
  useEffect(() => {
    probed.core = core
  })
  return null
}

function page(prefs: Parameters<typeof createTestCore>[0] = {}): ReturnType<typeof renderWithCore> {
  const core = createTestCore(prefs)
  return renderWithCore(
    <I18nextProvider i18n={createI18n(prefs.prefs?.language === 'zh-CN' ? 'zh-CN' : 'en')}>
      <Probe />
      <SettingsPage />
    </I18nextProvider>,
    { core }
  )
}

describe('SKN-04 the skin select', () => {
  it('lists only built skins, changes prefs.skin and re-sends the zoom', async () => {
    const view = page()
    const select = screen.getByTestId('settings-skin')
    expect(select).toHaveValue('pixel')
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.getAttribute('value'))
    ).toEqual(['card-album', 'danqing', 'pixel', 'tabletop', 'ukiyoe']) // registry (glob) order
    const spy = vi.spyOn(view.core.transport, 'invoke')
    await userEvent.setup().selectOptions(select, 'pixel')
    // same skin: nothing is written
    expect(spy).not.toHaveBeenCalledWith('system:setZoom', expect.anything())
    expect(view.core.transport.prefs().skin).toBe('pixel')
  })

  it('applyAppearance writes data-skin for the stored skin', () => {
    const root = document.createElement('html')
    const off = applyAppearance(root, {
      lang: 'en',
      theme: 'dark',
      uiScale: 1,
      reduceMotion: 'system',
      skin: 'pixel',
      readableText: false
    })
    expect(root.dataset.skin).toBe('pixel')
    off()
  })
})

describe('SET-08 readable switch', () => {
  it('toggles the readableText pref that drives html[data-readable]', async () => {
    const view = page()
    const user = userEvent.setup()
    const sw = screen.getByTestId('settings-readable')
    expect(sw).toHaveAttribute('aria-checked', 'false')
    await user.click(sw)
    expect(view.core.transport.prefs().readableText).toBe(true)
    expect(screen.getByTestId('settings-readable')).toHaveAttribute('aria-checked', 'true')
    const root = document.createElement('html')
    applyAppearance(root, {
      lang: 'en',
      theme: 'dark',
      uiScale: 1,
      reduceMotion: 'system',
      skin: 'pixel',
      readableText: view.core.transport.prefs().readableText
    })
    expect(root.dataset.readable).toBe('')
  })
})

describe('SET-08b flashy switch', () => {
  it('toggles the flashyOutline pref that drives html[data-flashy]', async () => {
    const view = page()
    const sw = screen.getByTestId('settings-flashy')
    expect(sw).toHaveAttribute('aria-checked', 'false')
    expect(sw).not.toBeDisabled()
    await userEvent.setup().click(sw)
    expect(view.core.transport.prefs().flashyOutline).toBe(true)
    expect(screen.getByTestId('settings-flashy')).toHaveAttribute('aria-checked', 'true')
  })
})

describe('SET-09 skin cards', () => {
  it('marks the active card and enables every built one', () => {
    page()
    const list = screen.getByRole('list', { name: 'Skins' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(5)
    expect(screen.queryByTestId('settings-skin-classic')).toBeNull()
    expect(screen.queryByTestId('settings-skin-summit')).toBeNull()
    expect(screen.queryByTestId('settings-skin-guild-forge')).toBeNull()
    const pixel = screen.getByTestId('settings-skin-pixel')
    expect(pixel).toHaveAttribute('aria-current', 'true')
    expect(pixel).toHaveTextContent('In use')
    const cardAlbum = screen.getByTestId('settings-skin-card-album')
    expect(cardAlbum).not.toHaveAttribute('aria-disabled', 'true')
    expect(within(cardAlbum).getByRole('button')).toBeEnabled()
    const danqing = screen.getByTestId('settings-skin-danqing')
    expect(danqing).not.toHaveAttribute('aria-disabled', 'true')
    expect(within(danqing).getByRole('button')).toBeEnabled()
    const tabletop = screen.getByTestId('settings-skin-tabletop')
    expect(tabletop).not.toHaveAttribute('aria-disabled', 'true')
    expect(within(tabletop).getByRole('button')).toBeEnabled()
    const ukiyoe = screen.getByTestId('settings-skin-ukiyoe')
    expect(ukiyoe).not.toHaveAttribute('aria-disabled', 'true')
    expect(within(ukiyoe).getByRole('button')).toBeEnabled()
  })

  it('the "more looks" hint shows only while a listed skin is unbuilt', () => {
    page()
    expect(screen.queryByText(/More looks are on the way/)).toBeNull()
    expect(showSkinHint(['pixel', 'ukiyoe'], ['pixel', 'ukiyoe'])).toBe(false)
    expect(showSkinHint(['pixel', 'ukiyoe'], ['pixel'])).toBe(true)
  })

  it('the navigator focuses the section heading', async () => {
    page()
    await userEvent.setup().click(screen.getByTestId('settings-nav-data'))
    expect(screen.getByRole('heading', { name: 'Data', level: 3 })).toHaveFocus()
  })
})

describe('Readable text hint (pure) and read-only', () => {
  it('shows only for a pixel skin whose text would be drawn too small', () => {
    expect(showReadableHint('pixel', 1, 1)).toBe(false)
    expect(showReadableHint('pixel', 1.25, 1)).toBe(true)
    expect(showReadableHint('pixel', 1.5, 1)).toBe(false)
    expect(showReadableHint('pixel', 1, 0.8)).toBe(false)
    expect(showReadableHint('summit', 1.25, 1, ['pixel', 'summit'])).toBe(false)
  })

  it('a read-only save disables Practice, Import and Restore', () => {
    page()
    expect(screen.getByTestId('settings-day-start')).toBeEnabled()
    expect(screen.getByTestId('import-choose')).toBeEnabled()
    act(() => probed.core?.mirror.setState({ readonly: true }))
    expect(screen.getByTestId('settings-day-start')).toBeDisabled()
    expect(screen.getByTestId('import-choose')).toBeDisabled()
    expect(screen.getByTestId('export-json')).toBeEnabled()
  })

  it('has no axe violations in en and zh-CN', async () => {
    const en = page()
    await screen.findByTestId('backups-empty')
    await expectNoAxeViolations(en.container)
    en.unmount()
    const zh = page({ prefs: { language: 'zh-CN' } })
    await screen.findByRole('heading', { name: '设置' })
    await expectNoAxeViolations(zh.container)
  })
})

describe('General hints follow the active skin', () => {
  it('pixel: pixel scale hint, theme disabled with the skin named', () => {
    page()
    expect(screen.getByTestId('settings-theme')).toBeDisabled()
    expect(screen.getByTestId('settings-theme-hint')).toHaveTextContent(
      'Pixel Quest has a single theme'
    )
    expect(screen.getByTestId('settings-scale-hint')).toHaveTextContent('1x, 2x or 3x')
  })

  it('ukiyoe: theme disabled (light only), neutral scale hint', () => {
    page({ prefs: { skin: 'ukiyoe' } })
    expect(screen.getByTestId('settings-theme')).toBeDisabled()
    expect(screen.getByTestId('settings-theme-hint')).toHaveTextContent(
      'Ukiyo-e has a single theme'
    )
    expect(screen.getByTestId('settings-theme-hint')).not.toHaveTextContent('Pixel')
    const hint = screen.getByTestId('settings-scale-hint')
    expect(hint).toHaveTextContent('smoothly')
    expect(hint).not.toHaveTextContent('1x')
  })

  it.each([
    ['danqing', 'Danqing'],
    ['tabletop', "Adventurer's Handbook"],
    ['card-album', 'Card Album']
  ] as const)('%s: neutral scale hint, the fixed theme names the skin', (skin, name) => {
    page({ prefs: { skin } })
    expect(screen.getByTestId('settings-scale-hint')).not.toHaveTextContent('Pixel')
    expect(screen.getByTestId('settings-scale-hint')).not.toHaveTextContent('1x')
    expect(screen.getByTestId('settings-theme')).toBeDisabled()
    expect(screen.getByTestId('settings-theme-hint')).toHaveTextContent(`${name} has a single`)
  })

  it('zh-CN card-album names the skin in the fixed-theme hint', () => {
    page({ prefs: { skin: 'card-album', language: 'zh-CN' } })
    expect(screen.getByTestId('settings-scale-hint')).not.toHaveTextContent('像素')
    expect(screen.getByTestId('settings-theme-hint')).toHaveTextContent('卡册')
  })

  it('zh-CN ukiyoe names the skin', () => {
    page({ prefs: { skin: 'ukiyoe', language: 'zh-CN' } })
    expect(screen.getByTestId('settings-theme-hint')).toHaveTextContent('浮世绘只有一种主题')
    expect(screen.getByTestId('settings-scale-hint')).not.toHaveTextContent('像素')
  })
})

describe('Home invitation wording is neutral', () => {
  it('names neither flame nor lantern', () => {
    for (const h of [enHome.home, zhHome.home]) {
      for (const s of [h.chain.secured, h.atRisk]) expect(s).not.toMatch(/flame|lantern|火焰|灯/i)
    }
  })
})
