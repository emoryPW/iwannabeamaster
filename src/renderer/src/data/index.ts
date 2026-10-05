// Renderer data layer (T14b). Test helpers live in ./testing and are imported from there, never from here.
export { CoreContext, useCore } from './context'
export { createCore, type ChangeBatch, type Core, type CoreOptions } from './core'
export {
  useDerived,
  useDispatch,
  useDoc,
  useDomainEvents,
  useEdition,
  useMirror,
  useNotices,
  usePrefs,
  useReadonly,
  useSteamStatus,
  useTimerView,
  useToday,
  type Dispatch,
  type DispatchOptions,
  type DerivedInput,
  type DerivedOptions
} from './hooks'
export { emitIntent, useIntent, type IntentMap, type IntentName } from './intents'
export { applyChange, applyPatchToDoc, createMirror, type Mirror, type MirrorState } from './mirror'
export { startDayRollover, type Rollover } from './rollover'
export { electronTransport, hasBridge } from './transport'
