// The routing table of PLAN 4.4: which service executes which Command. T15a dispatches by it; the Store tests pin it.
import type { Command, StoreCommand } from '@shared/contract'

export type Route = 'store' | 'timer' | 'steam' | 'repository'

export const ROUTES: { readonly [K in Command['t']]: Route } = {
  'mastery.create': 'store',
  'node.create': 'store',
  'node.update': 'store',
  'node.move': 'store',
  'node.reorder': 'store',
  'node.archive': 'store',
  'node.setDone': 'store',
  'node.delete': 'store',
  'node.restore': 'store',
  'session.addManual': 'store',
  'session.addBaseline': 'store',
  'session.update': 'store',
  'session.delete': 'store',
  'session.restore': 'store',
  'benchmark.create': 'store',
  'benchmark.update': 'store',
  'benchmark.delete': 'store',
  'benchmark.restore': 'store',
  'plan.create': 'store',
  'plan.update': 'store',
  'plan.delete': 'store',
  'plan.restore': 'store',
  'plan.createRepeated': 'store',
  'plan.deleteBatch': 'store',
  'settings.update': 'store',
  'meta.mark': 'store',
  'timer.start': 'timer',
  'timer.pause': 'timer',
  'timer.resume': 'timer',
  'timer.stop': 'timer',
  'timer.answerPrompt': 'timer',
  'steam.retry': 'steam',
  'prefs.update': 'repository'
}

export const routeOf = (cmd: Pick<Command, 't'>): Route => ROUTES[cmd.t]

/** True for the commands `Store.execute` handles. */
export const isStoreCommand = (cmd: Command): cmd is StoreCommand => ROUTES[cmd.t] === 'store'

export const STORE_COMMAND_TAGS = (Object.keys(ROUTES) as Command['t'][]).filter(
  (t) => ROUTES[t] === 'store'
) as StoreCommand['t'][]
