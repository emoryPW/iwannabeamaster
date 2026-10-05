import type { Page } from '@playwright/test'
import type { ChannelName, ChannelReq, ChannelRes, IwbamApi } from '../../src/shared/ipc'

/** Calls a typed IPC channel through the real preload bridge (`window.iwbam`). */
export function invoke<K extends ChannelName>(
  page: Page,
  channel: K,
  req: ChannelReq<K>
): Promise<ChannelRes<K>> {
  return page.evaluate(
    ([ch, payload]) => (window as unknown as { iwbam: IwbamApi }).iwbam.invoke(ch, payload),
    [channel, req] as [K, ChannelReq<K>]
  )
}
