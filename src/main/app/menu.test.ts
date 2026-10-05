import { describe, expect, it } from 'vitest'
import { buildMenuTemplate } from './menu'

const roles = (t: ReturnType<typeof buildMenuTemplate>): string[] =>
  t.flatMap((m) => [
    m.role ?? '',
    ...(Array.isArray(m.submenu) ? m.submenu.map((s) => s.role ?? '') : [])
  ])

describe('application menu', () => {
  it('macOS has the app menu and the edit roles', () => {
    const t = buildMenuTemplate('darwin', 'I Wanna Be A Master')
    expect(t[0]?.label).toBe('I Wanna Be A Master')
    expect(roles(t)).toEqual(expect.arrayContaining(['quit', 'editMenu', 'windowMenu']))
  })
  it('Windows has a File menu with quit and the edit menu', () => {
    const t = buildMenuTemplate('win32', 'x')
    expect(t[0]?.label).toBe('File')
    expect(roles(t)).toEqual(expect.arrayContaining(['quit', 'editMenu']))
    expect(roles(t)).not.toContain('about')
  })
  it('dev tools only when asked', () => {
    expect(roles(buildMenuTemplate('linux', 'x'))).not.toContain('toggleDevTools')
    expect(roles(buildMenuTemplate('linux', 'x', { devTools: true }))).toContain('toggleDevTools')
  })
})
