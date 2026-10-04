import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('iwbam', {
  ping: (): Promise<string> => ipcRenderer.invoke('app:ping') as Promise<string>
})
