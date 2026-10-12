// Move picker (PLAN 2.2): parents in this mastery plus other masteries' roots, so CYCLE, DEPTH_LIMIT and
// CROSS_MASTERY come back as the player-facing messages of the data layer.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { pathTo, roots } from '@core/tree'
import type { Id } from '@shared/types'
import type { TreeRowView } from '@shared/views'
import { useDispatch, useDoc } from '@renderer/data'
import { Button } from '@renderer/ui/Button'
import { Select } from '@renderer/ui/Select'

const SEP = ' > '

export function MovePicker({
  row,
  rows
}: {
  row: TreeRowView
  rows: readonly TreeRowView[]
}): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const doc = useDoc()
  const dispatch = useDispatch()
  const [chosen, setChosen] = useState('')
  const options = useMemo(() => {
    const own = new Set(rows.map((r) => r.id))
    const label = (id: Id): string =>
      pathTo(doc, id)
        .map((n) => n.title)
        .join(SEP)
    return [
      { value: '', label: t('move.placeholder') },
      ...rows.filter((r) => r.id !== row.id).map((r) => ({ value: r.id, label: label(r.id) })),
      ...roots(doc)
        .filter((r) => !own.has(r.id))
        .map((r) => ({ value: r.id, label: label(r.id) }))
    ]
  }, [doc, rows, row.id, t])
  return (
    <div className="pq-edit-move flex items-end gap-1">
      <Select
        label={t('move.label')}
        testId="node-move"
        value={chosen}
        options={options}
        onChange={setChosen}
      />
      <div className="pq-edit-move-go">
        <Button
          size="sm"
          data-testid="node-move-go"
          disabled={!chosen}
          onClick={() => {
            const parentId = chosen
            setChosen('')
            if (parentId) void dispatch({ t: 'node.move', id: row.id, parentId })
          }}
        >
          {t('move.go')}
        </Button>
      </div>
    </div>
  )
}
