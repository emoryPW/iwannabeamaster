export type ChipTone = 'lime' | 'cyan' | 'silver' | 'yellow' | 'rose'
export type ChipShape = 'check' | 'dash' | 'dot'

export interface ChipProps {
  tone?: ChipTone
  /** A small shape drawn before the words, so the chip never relies on colour alone. */
  shape?: ChipShape
  testId?: string
  children: React.ReactNode
}

export function Chip({ tone = 'silver', shape, testId, children }: ChipProps): React.JSX.Element {
  return (
    <span
      data-ui="chip"
      data-tone={tone}
      data-shape={shape}
      data-testid={testId}
      className="inline-flex items-center gap-1 px-2 text-xs"
    >
      {shape ? <span data-chip-shape={shape} aria-hidden="true" /> : null}
      {children}
    </span>
  )
}
