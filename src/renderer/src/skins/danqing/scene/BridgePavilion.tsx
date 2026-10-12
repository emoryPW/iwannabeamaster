// The bridge with three arches over the river, its parapet, and the two-tier pavilion standing on it.
import { AZU_DEEP, CIN, CIN_DEEP, EARTH_DEEP, INK, OCHRE, OCHRE_DEEP, OCHRE_PALE } from './palette'

/** `id` names a gradient of the host svg (`roof`). */
export function BridgePavilion({ id }: { id: (name: string) => string }): React.JSX.Element {
  return (
    <>
      {/* the bridge: three arches over the river, its parapet and the pavilion on top */}
      <path d="M32 240H208V274H32Z" fill="#c9b88c" stroke={INK} strokeWidth="0.9" />
      {[248, 256, 264].map((yy) => (
        <path key={yy} d={`M32 ${yy}H208`} stroke={EARTH_DEEP} strokeWidth="0.4" opacity=".6" />
      ))}
      {Array.from({ length: 9 }, (_, c) => (
        <path
          key={c}
          d={`M${38 + c * 20} 240v8M${48 + c * 20} 248v8M${38 + c * 20} 256v8`}
          stroke={EARTH_DEEP}
          strokeWidth="0.4"
          opacity=".55"
        />
      ))}
      {[78, 122, 166].map((cx) => (
        <g key={cx}>
          <path
            d={`M${cx - 15} 274V262Q${cx - 15} 246 ${cx} 246Q${cx + 15} 246 ${cx + 15} 262V274Z`}
            fill="#2f5d63"
            stroke={INK}
            strokeWidth="0.8"
          />
          <path
            d={`M${cx - 11} 270Q${cx} 266 ${cx + 11} 270`}
            stroke="#8fb7b1"
            strokeWidth="0.6"
            fill="none"
            opacity=".8"
          />
          <path
            d={`M${cx - 17} 262Q${cx - 17} 243 ${cx} 243Q${cx + 17} 243 ${cx + 17} 262`}
            fill="none"
            stroke={EARTH_DEEP}
            strokeWidth="1"
          />
        </g>
      ))}
      <rect x="28" y="231" width="184" height="9" fill="#d9c9a0" stroke={INK} strokeWidth="0.9" />
      <path d="M28 235H212" stroke={EARTH_DEEP} strokeWidth="0.4" />
      <rect x="64" y="200" width="104" height="32" fill="#3b3226" opacity=".88" />
      <path
        d="M72 204H98V230H72ZM138 204H164V230H138Z"
        fill="none"
        stroke={OCHRE}
        strokeWidth="0.6"
      />
      {[0, 1, 2, 3].map((r) => (
        <path
          key={r}
          d={`M72 ${208 + r * 6}H98M138 ${208 + r * 6}H164`}
          stroke={OCHRE}
          strokeWidth="0.35"
          opacity=".8"
        />
      ))}
      {[70, 96, 138, 164].map((x) => (
        <g key={x}>
          <rect
            x={x}
            y="190"
            width="6"
            height="42"
            fill={CIN}
            stroke={CIN_DEEP}
            strokeWidth="0.6"
          />
          <path d={`M${x + 1.6} 192V230`} stroke="#d9573f" strokeWidth="0.8" opacity=".7" />
          <rect
            x={x - 2}
            y="187"
            width="10"
            height="5"
            fill={OCHRE_PALE}
            stroke={INK}
            strokeWidth="0.5"
          />
          <rect
            x={x - 3.5}
            y="184"
            width="13"
            height="3.4"
            fill={OCHRE}
            stroke={INK}
            strokeWidth="0.4"
          />
        </g>
      ))}
      <path d="M66 220H172M66 227H172" stroke={CIN_DEEP} strokeWidth="1.2" />
      {Array.from({ length: 18 }, (_, i) => (
        <path key={i} d={`M${70 + i * 5.8} 220v7`} stroke={CIN_DEEP} strokeWidth="0.6" />
      ))}
      {/* lower roof, upper roof, tile lines, finial */}
      <path
        d="M22 192Q42 208 72 206H162Q192 208 212 192Q190 194 174 182H64Q44 194 22 192Z"
        fill={`url(#${id('roof')})`}
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {Array.from({ length: 20 }, (_, i) => {
        const x = 68 + i * 5.1
        return (
          <path
            key={i}
            d={`M${x} 183L${x + (x - 117) * 0.22} 205`}
            stroke={AZU_DEEP}
            strokeWidth="0.55"
            opacity=".75"
          />
        )
      })}
      <path
        d="M26 193Q44 205 72 204.4H162Q190 205 208 193"
        fill="none"
        stroke={OCHRE}
        strokeWidth="1.2"
      />
      {Array.from({ length: 14 }, (_, i) => (
        <circle
          key={i}
          cx={46 + i * 9.6}
          cy={204.6 - Math.abs(i - 6.5) * 0.15}
          r="1.1"
          fill={OCHRE_PALE}
          stroke={OCHRE_DEEP}
          strokeWidth="0.3"
        />
      ))}
      <path
        d="M56 184Q82 182 94 160H140Q152 182 178 184Q150 190 117 190Q84 190 56 184Z"
        fill={`url(#${id('roof')})`}
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {Array.from({ length: 14 }, (_, i) => {
        const x = 98 + i * 3.1
        return (
          <path
            key={i}
            d={`M${x} 162L${x + (x - 117) * 0.5} 187`}
            stroke={AZU_DEEP}
            strokeWidth="0.5"
            opacity=".75"
          />
        )
      })}
      <path d="M94 160H140" stroke={OCHRE} strokeWidth="1.6" />
      <path
        d="M94 160Q88 152 96 150M140 160Q146 152 138 150"
        fill="none"
        stroke={OCHRE_DEEP}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path d="M117 160V148" stroke={OCHRE_DEEP} strokeWidth="1.2" />
      <circle cx="117" cy="145" r="3.4" fill={CIN} stroke={OCHRE_DEEP} strokeWidth="0.8" />
      <path d="M117 141.6V138" stroke={OCHRE_DEEP} strokeWidth="1" />
    </>
  )
}
