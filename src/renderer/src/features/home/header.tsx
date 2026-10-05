// Header slot (PLAN 8.1): the chain flame with Rest Token pips.
import { headerView } from '@core/views'
import { useDerived } from '@renderer/data'
import { ChainBadge } from './ChainBadge'

export default function HomeHeaderSlot(): React.JSX.Element {
  const header = useDerived('header', ({ state, ctx }) => headerView(state, ctx))
  return <ChainBadge header={header} />
}
