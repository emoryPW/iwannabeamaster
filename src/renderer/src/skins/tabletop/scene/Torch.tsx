// The torch (StreakEmblem art): a leather-wrapped haft with a brass collar. Lit while a chain runs (a bigger flame with
// the flame level), unlit (a charred head) at zero days.
import { AMBER, BRASS, FLAME, FLAME_CORE, FLAME_LT, INK, LEATHER, LEATHER_DK } from './palette'

export function TorchArt({
  state,
  level
}: {
  state: 'lit' | 'dim'
  level: 1 | 2 | 3 | 4
}): React.JSX.Element {
  const s = state === 'lit' ? ([0.78, 0.92, 1.05, 1.18] as const)[level - 1] : 0
  return (
    <g data-torch={state}>
      <rect
        x="11"
        y="19"
        width="6"
        height="19"
        rx="1"
        fill={LEATHER}
        stroke={INK}
        strokeWidth="1.5"
      />
      <path d="M11 25h6M11 30h6" stroke={LEATHER_DK} strokeWidth="1.4" />
      <path
        d="M9 19h10l-1.4-5h-7.2z"
        fill={BRASS}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {state === 'lit' ? (
        <g transform={`translate(14 15) scale(${s}) translate(-14 -15)`}>
          <path
            d="M14 -3c5 6 9 9 9 14a9 9 0 0 1-18 0c0-3 2-5 3-7 1 2 2 3 3 3-1-4 0-8 3-10z"
            fill={FLAME}
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M14 6c3 3 5 5 5 8a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1 1 1.5 1.5 1.5-.5-2 0-4 1.5-5.5z"
            fill={FLAME_LT}
          />
          {level >= 3 ? (
            <path
              d="M14 11c1.6 1.6 2.4 2.8 2.4 4.2a2.4 2.4 0 0 1-4.8 0c0-1 .6-1.8 1.2-2.2z"
              fill={FLAME_CORE}
            />
          ) : null}
          {level >= 4 ? (
            <g fill={AMBER}>
              <circle cx="4" cy="2" r="1.1" />
              <circle cx="25" cy="5" r="1.2" />
            </g>
          ) : null}
        </g>
      ) : (
        <path
          d="M9.5 14.5q4.5-4 9 0l-1.4 3.5h-6.2z"
          fill={LEATHER_DK}
          stroke={INK}
          strokeWidth="1.4"
        />
      )}
    </g>
  )
}
