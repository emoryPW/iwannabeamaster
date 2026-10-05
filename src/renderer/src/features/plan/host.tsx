// Dialog host (mounted by the shell): opens the plan block editor for the `planEditor` intent.
import { useState } from 'react'
import { useIntent, type IntentMap } from '@renderer/data'
import { PlanEditor } from './editor'

export default function PlanHost(): React.JSX.Element | null {
  const [open, setOpen] = useState<{ payload: IntentMap['planEditor']; n: number } | null>(null)
  useIntent('planEditor', (payload) => setOpen((o) => ({ payload, n: (o?.n ?? 0) + 1 })))
  if (!open) return null
  const { blockId, nodeId, day } = open.payload
  return (
    <PlanEditor
      key={open.n}
      {...(blockId ? { blockId } : {})}
      {...(nodeId ? { nodeId } : {})}
      {...(day ? { day } : {})}
      onClose={() => setOpen(null)}
    />
  )
}
