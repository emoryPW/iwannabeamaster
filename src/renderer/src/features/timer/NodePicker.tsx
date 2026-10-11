import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { nodePickerView } from '@core/views'
import type { Id, Session } from '@shared/types'
import type { PickerItemView } from '@shared/views'
import { useDerived, usePrefs } from '@renderer/data'
import { ComboBox } from '@renderer/ui'

const ALL = 100_000

/** The last node and the nodes of the latest sessions, newest first (the picker keeps the first five that can start). */
function recentIds(sessions: Iterable<Session>, last: Id | null): Id[] {
  const live = [...sessions]
    .filter((s) => s.deletedAt === null)
    .sort((a, b) => b.startedAt - a.startedAt)
  const ids: Id[] = last ? [last] : []
  for (const s of live) {
    if (!ids.includes(s.nodeId)) ids.push(s.nodeId)
    if (ids.length >= 12) break
  }
  return ids
}

/** Every startable node, the five recents first; the ComboBox filters by the full path (Latin and CJK). */
export function usePickerItems(): PickerItemView[] {
  const [prefs] = usePrefs()
  const last = prefs.lastNodeId
  return useDerived(
    'timer.picker',
    ({ state }) => nodePickerView(state, '', recentIds(state.sessions.values(), last), ALL).items,
    { deps: [last] }
  )
}

export interface NodePickerProps {
  items: PickerItemView[]
  value: Id | null
  onChange: (id: Id) => void
}

export function NodePicker({ items, value, onChange }: NodePickerProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  const options = useMemo(() => items.map((i) => ({ value: i.id, label: i.pathText })), [items])
  return (
    <div className="pq-node min-w-0 flex-1">
      <ComboBox
        label={t('bar.node')}
        placeholder={items.length === 0 ? t('bar.nodeNone') : t('bar.nodePlaceholder')}
        placement="up"
        options={options}
        value={value}
        onChange={onChange}
        testId="timer-node"
      />
    </div>
  )
}
