export { createClock, parseScale, type CreateClockOpts } from './clock'
export { TIMER_MESSAGE_KEYS, TIMER_MESSAGE_KEY_LIST, type TimerMessageName } from './keys'
export { createElectronPowerPort, type ElectronPowerLike } from './power'
export type * from './ports'
export {
  DEFAULT_PROMPT_AFTER_SEC,
  TimerService,
  realScheduler,
  type HandleValue,
  type TimerServiceDeps
} from './service'
