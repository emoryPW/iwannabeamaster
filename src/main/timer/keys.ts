// Message keys of timer notifications; T15b `main.json` must contain every key listed here.
export const TIMER_MESSAGE_KEYS = {
  prompt: { titleKey: 'timer.prompt.title', bodyKey: 'timer.prompt.body' },
  chime: { titleKey: 'timer.chime.title', bodyKey: 'timer.chime.body' },
  slept: { titleKey: 'timer.slept.title', bodyKey: 'timer.slept.body' },
  missingTime: { titleKey: 'timer.missingTime.title', bodyKey: 'timer.missingTime.body' },
  recovered: { titleKey: 'timer.recovered.title', bodyKey: 'timer.recovered.body' },
  clockSkew: { titleKey: 'timer.clockSkew.title', bodyKey: 'timer.clockSkew.body' }
} as const

export type TimerMessageName = keyof typeof TIMER_MESSAGE_KEYS

/** Flat list of every key, for the main.json coverage test. */
export const TIMER_MESSAGE_KEY_LIST: readonly string[] = Object.values(TIMER_MESSAGE_KEYS).flatMap(
  (k) => [k.titleKey, k.bodyKey]
)
