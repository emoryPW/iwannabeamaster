// Fallback MaterialBadge: text only, the label and no picture (SK 4.3).
import type { MaterialBadgeProps } from '../types'

function MaterialBadge({ art, label, mode, size }: MaterialBadgeProps): React.JSX.Element {
  return (
    <span
      data-testid="material-badge"
      data-art={art ?? 'none'}
      data-mode={mode}
      data-size={size}
      className="inline-block text-xs"
    >
      {label}
    </span>
  )
}

export const part = { name: 'MaterialBadge', component: MaterialBadge }
