// Dialog host (mounted by the shell): opens the benchmark editor for the `benchmarkEditor` intent.
import { useState } from 'react'
import { useIntent, type IntentMap } from '@renderer/data'
import { BenchmarkEditor } from './editor'

export default function BenchmarkHost(): React.JSX.Element | null {
  const [open, setOpen] = useState<{ payload: IntentMap['benchmarkEditor']; n: number } | null>(
    null
  )
  useIntent('benchmarkEditor', (payload) => setOpen((o) => ({ payload, n: (o?.n ?? 0) + 1 })))
  if (!open) return null
  const { nodeId, benchmarkId } = open.payload
  return (
    <BenchmarkEditor
      key={open.n}
      {...(nodeId ? { nodeId } : {})}
      {...(benchmarkId ? { benchmarkId } : {})}
      onClose={() => setOpen(null)}
    />
  )
}
