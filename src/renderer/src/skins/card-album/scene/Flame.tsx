// The chain flame: the candy flame of the mockup (coral outer, lemon inner) on a 32 x 40 grid. The flame level adds
// a pale core (2), side tongues (3) and sparks with a halo (4); an unlit chain is a dashed outline on cream.
import { CORAL, CREAM_LOW, INK2, LEMON } from './palette'

export function FlameArt({
  level,
  dim
}: {
  level: 1 | 2 | 3 | 4
  dim: boolean
}): React.JSX.Element {
  if (dim)
    return (
      <g data-flame="dim">
        <path
          d="M16 2c2 8 11 12 11 24a11 11 0 0 1-22 0c0-6 3-9 5-12 0 4 2 6 4 6C12 14 14 8 16 2z"
          fill={CREAM_LOW}
          stroke={INK2}
          strokeWidth="1.8"
          strokeDasharray="3 3"
          strokeLinejoin="round"
        />
      </g>
    )
  return (
    <g data-flame="lit">
      {level >= 4 ? <circle cx="16" cy="24" r="16" fill={LEMON} opacity=".28" /> : null}
      {level >= 3 ? (
        <g>
          <path d="M3 30c-2-5 1-9 3-11 0 3 1 4 2 5 1 2 1 5-1 8z" fill={CORAL} />
          <path d="M29 30c2-5-1-9-3-11 0 3-1 4-2 5-1 2-1 5 1 8z" fill={CORAL} />
        </g>
      ) : null}
      <path
        d="M16 2c2 8 11 12 11 24a11 11 0 0 1-22 0c0-6 3-9 5-12 0 4 2 6 4 6C12 14 14 8 16 2z"
        fill={CORAL}
      />
      <path
        d="M16 18c1 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3 0-5 1-8z"
        fill={LEMON}
      />
      {level >= 2 ? (
        <path d="M16 27c1 3 3 4 3 6.500a3 3 0 0 1-6 0c0-2 1-3 2-4z" fill="#FFF4D2" />
      ) : null}
      {level >= 4 ? (
        <g fill={LEMON}>
          <circle cx="7" cy="9" r="1.4" />
          <circle cx="26" cy="7" r="1.2" />
          <circle cx="23" cy="2" r="1" />
        </g>
      ) : null}
    </g>
  )
}
