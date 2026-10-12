// Fallback DayRing: the existing Ring with the label (SK 4.3).
import { Ring } from '@renderer/ui/Ring'
import type { DayRingProps } from '../types'

function DayRing({ sec, targetSec, label }: DayRingProps): React.JSX.Element {
  return <Ring value={sec} max={targetSec} label={label} />
}

export const part = { name: 'DayRing', component: DayRing }
