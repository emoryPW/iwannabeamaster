// Mastery workspace route `#/mastery/:id` (PLAN 8.1).
import { useRoute } from '@renderer/app/router'
import { MasteryWorkspace } from './Workspace'

export default function MasteryPage(): React.JSX.Element {
  const { params } = useRoute()
  return <MasteryWorkspace key={params.id ?? ''} id={params.id ?? ''} />
}
