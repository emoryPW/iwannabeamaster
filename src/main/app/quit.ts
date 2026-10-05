// Quit with a running timer asks "Save and quit / Keep practicing" (PLAN 2.3, 4.1).
import type { TimerView } from '@shared/contract'
import type { Result } from '@shared/result'
import type { Logger } from '@shared/result'
import type { MainI18n } from './i18n'

export interface QuitDeps {
  i18n: MainI18n
  timerView(): TimerView
  /** Stops the timer; the commit reaches the disk before it resolves. */
  stopTimer(): Promise<Result<unknown>>
  /** Flushes the save and the logs; runs on every quit. */
  flushAll(): Promise<void>
  /** 0 = first button (Save and quit), 1 = Keep practicing. */
  ask(o: { title: string; message: string; detail: string; buttons: string[] }): Promise<number>
  /** Really leave (app.exit; the guard is not consulted again). */
  exit(): void
  logger: Logger
  /** Re-reads the language pref so the strings match the current setting. */
  refresh?(): void
}

export interface QuitGuard {
  /** Call from `before-quit`: pass the event's `preventDefault`. Returns true when the quit goes on. */
  beforeQuit(preventDefault: () => void): boolean
}

export function createQuitGuard(d: QuitDeps): QuitGuard {
  let finishing = false
  let asking = false
  const finish = async (stop: boolean): Promise<void> => {
    try {
      if (stop) {
        const r = await d.stopTimer()
        if (!r.ok) d.logger.error('stopping the timer at quit failed', r.code)
      }
      await d.flushAll()
    } catch (e) {
      d.logger.error('shutdown failed', e)
    }
    d.exit()
  }
  return {
    beforeQuit(preventDefault) {
      if (finishing) return true
      preventDefault()
      if (asking) return false
      if (d.timerView().kind === 'idle') {
        finishing = true
        void finish(false)
        return false
      }
      asking = true
      d.refresh?.()
      void d
        .ask({
          title: d.i18n.t('quit.title'),
          message: d.i18n.t('quit.message'),
          detail: d.i18n.t('quit.detail'),
          buttons: [d.i18n.t('quit.save'), d.i18n.t('quit.keep')]
        })
        .then((choice) => {
          asking = false
          if (choice !== 0) return undefined
          finishing = true
          return finish(true)
        })
        .catch(() => {
          asking = false
        })
      return false
    }
  }
}
