// Neutral frame layout bridge between skin shell frames and features (TimerBar, Shell, header slots).
// Skin internals import this file directly (`../../FrameLayout` / `../FrameLayout`) to avoid cycles
// through `skins/index.ts`; external features import via `@renderer/skins`.

import { createContext, useContext, type ReactNode } from 'react'

export type FrameTier = 'full' | 'medium' | 'compact' | 'tight'

export interface FrameLayoutValue {
  tier: FrameTier | null
  short: boolean
  goals: ReactNode
  railStatusTarget: HTMLElement | null
  setRailStatusTarget: (target: HTMLElement | null) => void
}

const noop = (): void => {}

const defaultFrameLayoutValue: FrameLayoutValue = {
  tier: null,
  short: false,
  goals: null,
  railStatusTarget: null,
  setRailStatusTarget: noop
}

export const FrameLayoutContext = createContext<FrameLayoutValue>(defaultFrameLayoutValue)
FrameLayoutContext.displayName = 'FrameLayoutContext'

export const useFrameLayout = (): FrameLayoutValue => useContext(FrameLayoutContext)
