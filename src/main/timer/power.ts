// Electron adapter of PowerPort. The electron objects are injected so this file never imports `electron`.
import type { PowerPort } from './ports'

export interface ElectronPowerLike {
  powerMonitor: {
    on(event: 'suspend' | 'resume', cb: () => void): unknown
    removeListener(event: 'suspend' | 'resume', cb: () => void): unknown
  }
  powerSaveBlocker: {
    start(type: 'prevent-app-suspension' | 'prevent-display-sleep'): number
    stop(id: number): void
  }
}

export function createElectronPowerPort(e: ElectronPowerLike): PowerPort {
  const sub = (event: 'suspend' | 'resume', cb: () => void): (() => void) => {
    e.powerMonitor.on(event, cb)
    return () => {
      e.powerMonitor.removeListener(event, cb)
    }
  }
  return {
    onSuspend: (cb) => sub('suspend', cb),
    onResume: (cb) => sub('resume', cb),
    preventSuspension() {
      const id = e.powerSaveBlocker.start('prevent-app-suspension')
      return () => e.powerSaveBlocker.stop(id)
    }
  }
}
