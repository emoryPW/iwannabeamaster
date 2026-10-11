// Fallback MaterialBadge: text only, the label and no picture (SK 4.3).
import { useEffect, useRef } from 'react'
import type { MaterialBadgeProps } from '../types'

function MaterialBadge({
  art,
  label,
  mode,
  size,
  onPromotionEnd
}: MaterialBadgeProps): React.JSX.Element {
  // Text only: there is nothing to animate, so a promotion is over at once (contract in skins/types.ts).
  const endRef = useRef(onPromotionEnd)
  useEffect(() => {
    endRef.current = onPromotionEnd
  })
  useEffect(() => {
    if (mode === 'promotion') endRef.current?.()
  }, [mode, art])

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
