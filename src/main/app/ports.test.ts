import { describe, expect, it } from 'vitest'
import { MemFs } from '../platform/memFs'
import { createMainI18n } from './i18n'
import { createDialogPort, createShellPort, createStagePort, type DialogLike } from './ports'

function dialogs(over: Partial<DialogLike> = {}) {
  const shown: unknown[] = []
  const d: DialogLike = {
    showSaveDialog: (o) => (
      shown.push(o),
      Promise.resolve({ canceled: false, filePath: '/x/out.json' })
    ),
    showOpenDialog: (o) => (
      shown.push(o),
      Promise.resolve({ canceled: false, filePaths: ['/x/dir'] })
    ),
    showMessageBox: (o) => (shown.push(o), Promise.resolve({ response: 0 })),
    ...over
  }
  let refreshed = 0
  const port = createDialogPort(d, createMainI18n('en'), () => void refreshed++)
  return { port, shown, refreshed: () => refreshed }
}

describe('dialog port', () => {
  it('picks a JSON file and a CSV folder, null when cancelled', async () => {
    const r = dialogs()
    expect(await r.port.pickExportTarget('json', 'backup.json')).toBe('/x/out.json')
    expect(await r.port.pickExportTarget('csv', 'csv')).toBe('/x/dir')
    expect(r.refreshed()).toBe(2)
    const c = dialogs({
      showSaveDialog: () => Promise.resolve({ canceled: true }),
      showOpenDialog: () => Promise.resolve({ canceled: false, filePaths: [] })
    })
    expect(await c.port.pickExportTarget('json', 'a.json')).toBeNull()
    expect(await c.port.pickExportTarget('csv', 'a')).toBeNull()
  })
  it('asks before a destructive action with Cancel as the default and confirms on button 0', async () => {
    const r = dialogs()
    expect(await r.port.confirmDestructive('restoreBackup', 'auto-2026.json')).toBe(true)
    expect(r.shown[0]).toMatchObject({
      defaultId: 1,
      cancelId: 1,
      buttons: ['Restore', 'Cancel']
    })
    expect((r.shown[0] as { message: string }).message).toContain('auto-2026.json')
    const no = dialogs({ showMessageBox: () => Promise.resolve({ response: 1 }) })
    expect(await no.port.confirmDestructive('replaceImport')).toBe(false)
  })
})

describe('shell and stage ports', () => {
  it('shell forwards both calls', async () => {
    const calls: string[] = []
    const p = createShellPort({
      openPath: (x) => (calls.push(`p:${x}`), Promise.resolve('')),
      openExternal: (x) => (calls.push(`u:${x}`), Promise.resolve())
    })
    expect(await p.openPath('/a')).toBe('')
    await p.openExternal('https://store.steampowered.com/')
    expect(calls).toEqual(['p:/a', 'u:https://store.steampowered.com/'])
  })
  it('stage writes and removes an import file', async () => {
    const fs = new MemFs()
    const stage = createStagePort(fs, '/ud/tmp', () => 'abc')
    const path = await stage.write('{"a":1}')
    expect(path).toBe('/ud/tmp/import-abc.json')
    expect(new TextDecoder().decode(await fs.readFile(path))).toBe('{"a":1}')
    await stage.remove(path)
    await expect(fs.readFile(path)).rejects.toThrow()
  })
})
