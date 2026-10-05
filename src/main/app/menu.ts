// Application menu: macOS gets the app menu and the edit roles (copy and paste need them there).
import type { MenuItemConstructorOptions } from 'electron'

export function buildMenuTemplate(
  platform: NodeJS.Platform,
  appName: string,
  opts: { devTools?: boolean } = {}
): MenuItemConstructorOptions[] {
  const mac = platform === 'darwin'
  const template: MenuItemConstructorOptions[] = []
  if (mac) {
    template.push({
      label: appName,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    })
  }
  template.push({ role: 'editMenu' })
  const view: MenuItemConstructorOptions[] = [{ role: 'togglefullscreen' }]
  if (opts.devTools) view.push({ type: 'separator' }, { role: 'toggleDevTools' })
  template.push({ label: 'View', submenu: view })
  template.push({ role: 'windowMenu' })
  if (!mac) {
    template.unshift({ label: 'File', submenu: [{ role: 'quit' }] })
  }
  return template
}
