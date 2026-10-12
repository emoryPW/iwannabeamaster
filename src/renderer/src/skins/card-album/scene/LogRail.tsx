// The chain as a rail of logs along the plinth of the camp card.
import type { LogState } from '../model'
import { VIEWBOX } from './layout'
import { CREAM, CORAL, INK, ORANGE, WOOD } from './palette'

/** The chain as a rail of logs along the plinth: lit logs glow, a half log is a half-burnt stub, a ghost is a dashed outline. */
export function LogRail({ logs }: { logs: readonly LogState[] }): React.JSX.Element | null {
  if (logs.length === 0) return null
  const pitch = Math.min(23, 640 / logs.length)
  const x0 = 350 - ((logs.length - 1) * pitch) / 2
  return (
    <svg
      className="ca-scene-logs"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <g data-testid="camp-logs" data-count={logs.length}>
        {logs.map((s, i) => {
          const w = Math.min(19, pitch - 3)
          const x = x0 + i * pitch - w / 2
          return (
            <g key={i} data-log={s} transform={`translate(${x.toFixed(1)} 276)`}>
              {s === 'ghost' ? (
                <rect
                  width={w}
                  height="9"
                  rx="4.5"
                  fill="none"
                  stroke={CREAM}
                  strokeOpacity=".55"
                  strokeWidth="1"
                  strokeDasharray="3 2.500"
                />
              ) : (
                <g>
                  <rect
                    width={w}
                    height="9"
                    rx="4.5"
                    fill={WOOD}
                    stroke="#0F141C"
                    strokeWidth="1"
                  />
                  <rect
                    x="1"
                    y="1"
                    width={s === 'half' ? w / 2 - 1 : w - 2}
                    height="7"
                    rx="3.5"
                    fill={s === 'half' ? ORANGE : CORAL}
                  />
                  <path
                    d={`M2 3h${Math.max(2, (s === 'half' ? w / 2 : w) - 5)}`}
                    stroke="#FFD9A8"
                    strokeWidth=".9"
                    strokeLinecap="round"
                    opacity=".8"
                  />
                  <path
                    d={`M${w - 3.5} 4.5h.1`}
                    stroke={INK}
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity=".5"
                  />
                </g>
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
