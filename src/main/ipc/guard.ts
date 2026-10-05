// Sender validation and error wrapping shared by every handler (PLAN 4.4, 8).
import { err, type Result } from '@shared/result'
import type { IpcDeps, IpcEventLike } from './types'

export const senderOk = (e: IpcEventLike | null | undefined, deps: IpcDeps): boolean => {
  const frame = e?.senderFrame
  if (!frame) return false
  try {
    return deps.isAppUrl(frame.url)
  } catch {
    return false
  }
}

/** The packaged app loads `file:` pages of the renderer folder; the dev server is one http origin. */
export function appUrlMatcher(opts: { devUrl?: string; fileUrlPrefix: string }) {
  const dev = opts.devUrl ? new URL(opts.devUrl).origin : null
  return (url: string): boolean => {
    let u: URL
    try {
      u = new URL(url)
    } catch {
      return false
    }
    if (dev !== null && u.origin === dev) return true
    return u.protocol === 'file:' && u.href.startsWith(opts.fileUrlPrefix)
  }
}

export const badSender = <T>(): Result<T> => err('INVALID_INPUT', { reason: 'sender' })

/** Runs a handler; an unexpected throw becomes INTERNAL, never an unhandled rejection. */
export async function safely<T>(
  deps: IpcDeps,
  name: string,
  fn: () => Promise<Result<T>> | Result<T>
): Promise<Result<T>> {
  try {
    return await fn()
  } catch (e) {
    deps.logger.error(`ipc ${name} failed`, e)
    return err('INTERNAL')
  }
}
