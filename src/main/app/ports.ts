// Adapters from the IPC ports (T15a) to native dialogs, the shell and a staging directory.
// Electron objects are injected structurally so the adapters run on fakes in tests.
import type { DialogPort, ShellPort, StagePort } from '../ipc'
import { joinPath } from '../platform/atomic'
import type { FsPort } from '../platform/fsPort'
import type { MainI18n } from './i18n'

export interface DialogLike {
  showSaveDialog(opts: {
    title: string
    defaultPath: string
    filters: { name: string; extensions: string[] }[]
  }): Promise<{ canceled: boolean; filePath?: string | undefined }>
  showOpenDialog(opts: {
    title: string
    properties: ('openDirectory' | 'createDirectory')[]
  }): Promise<{ canceled: boolean; filePaths: string[] }>
  showMessageBox(opts: {
    type: 'warning' | 'question'
    title: string
    message: string
    detail: string
    buttons: string[]
    defaultId: number
    cancelId: number
    noLink: boolean
  }): Promise<{ response: number }>
}

export interface ShellLike {
  openPath(path: string): Promise<string>
  openExternal(url: string): Promise<void>
}

export function createDialogPort(
  dialog: DialogLike,
  i18n: MainI18n,
  refresh: () => void
): DialogPort {
  return {
    async pickExportTarget(format, suggestedName) {
      refresh()
      if (format === 'json') {
        const r = await dialog.showSaveDialog({
          title: i18n.t('export.jsonTitle'),
          defaultPath: suggestedName,
          filters: [{ name: i18n.t('export.jsonFilter'), extensions: ['json'] }]
        })
        return r.canceled || !r.filePath ? null : r.filePath
      }
      const r = await dialog.showOpenDialog({
        title: i18n.t('export.csvTitle'),
        properties: ['openDirectory', 'createDirectory']
      })
      return r.canceled || r.filePaths.length === 0 ? null : (r.filePaths[0] ?? null)
    },
    async confirmDestructive(kind, detail) {
      refresh()
      const ns = `dialog.${kind}`
      const r = await dialog.showMessageBox({
        type: 'warning',
        title: i18n.t(`${ns}.title`),
        message: i18n.t(`${ns}.message`, { name: detail ?? '' }),
        detail: i18n.t(`${ns}.detail`),
        buttons: [i18n.t(`${ns}.confirm`), i18n.t('dialog.cancel')],
        defaultId: 1,
        cancelId: 1,
        noLink: true
      })
      return r.response === 0
    }
  }
}

export function createShellPort(shell: ShellLike): ShellPort {
  return { openPath: (p) => shell.openPath(p), openExternal: (u) => shell.openExternal(u) }
}

/** Import text is written under `<userData>/tmp` and removed right after the Repository read it. */
export function createStagePort(fs: FsPort, dir: string, newId: () => string): StagePort {
  return {
    async write(text) {
      await fs.mkdir(dir)
      const path = joinPath(dir, `import-${newId()}.json`)
      await fs.writeFile(path, new TextEncoder().encode(text))
      return path
    },
    async remove(path) {
      await fs.unlink(path)
    }
  }
}
