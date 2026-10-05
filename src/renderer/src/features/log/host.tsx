// Dialog host (auto-mounted by app/hosts.tsx): the `manualEntry` and `baselineEntry` intents.
import { useState } from 'react'
import type { IntentMap } from '@renderer/data'
import { useIntent } from '@renderer/data'
import { BaselineDialog } from './BaselineDialog'
import { ManualDialog } from './ManualDialog'

export default function LogHost(): React.JSX.Element {
  const [manual, setManual] = useState<IntentMap['manualEntry'] | null>(null)
  const [baseline, setBaseline] = useState<IntentMap['baselineEntry'] | null>(null)
  useIntent('manualEntry', (p) => setManual(p))
  useIntent('baselineEntry', (p) => setBaseline(p))
  return (
    <>
      <ManualDialog
        open={manual !== null}
        nodeId={manual?.nodeId}
        onClose={() => setManual(null)}
      />
      <BaselineDialog
        open={baseline !== null}
        nodeId={baseline?.nodeId}
        onClose={() => setBaseline(null)}
      />
    </>
  )
}
