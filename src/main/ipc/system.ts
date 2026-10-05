// system:* channels (PLAN 4.4, 8): folders, allow-listed external links, zoom.
import { UI_SCALE_MAX, UI_SCALE_MIN } from '@shared/constants'
import type { ChannelRes } from '@shared/ipc'
import { err, ok } from '@shared/result'
import { z } from 'zod'
import type { Hub } from './types'

export const EXTERNAL_HOSTS: readonly string[] = ['store.steampowered.com', 'steamcommunity.com']

const PathReq = z.strictObject({ target: z.enum(['data', 'logs', 'backups']) })
const UrlReq = z.strictObject({ url: z.string().max(2048) })
const ZoomReq = z.strictObject({ factor: z.number().min(UI_SCALE_MIN).max(UI_SCALE_MAX) })

export async function openPath(hub: Hub, raw: unknown): Promise<ChannelRes<'system:openPath'>> {
  const p = PathReq.safeParse(raw)
  if (!p.success) return err('INVALID_INPUT')
  const msg = await hub.deps.shell.openPath(hub.deps.paths[p.data.target])
  if (msg !== '') {
    hub.deps.logger.warn('openPath failed', msg)
    return err('INTERNAL')
  }
  return ok(null)
}

export function isAllowedExternal(url: string): URL | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  const okUrl =
    u.protocol === 'https:' &&
    u.username === '' &&
    u.password === '' &&
    u.port === '' &&
    EXTERNAL_HOSTS.includes(u.hostname)
  return okUrl ? u : null
}

export async function openExternal(
  hub: Hub,
  raw: unknown
): Promise<ChannelRes<'system:openExternal'>> {
  const p = UrlReq.safeParse(raw)
  if (!p.success) return err('INVALID_INPUT')
  const u = isAllowedExternal(p.data.url)
  if (u === null) return err('INVALID_INPUT', { reason: 'host' })
  await hub.deps.shell.openExternal(u.href)
  return ok(null)
}

export function setZoom(hub: Hub, raw: unknown): ChannelRes<'system:setZoom'> {
  const p = ZoomReq.safeParse(raw)
  if (!p.success) return err('INVALID_INPUT')
  hub.deps.window.setZoom(p.data.factor)
  return ok(null)
}
