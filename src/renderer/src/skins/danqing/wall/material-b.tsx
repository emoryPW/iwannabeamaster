// Danqing material finishes 2/2: master seal, grand master medallion, phoenix, jade dragon, armillary sphere.
import type { MaterialArtId } from '../../types'
import { INK, Spark, type Finish } from './material-kit'

/** A feather as a leaf pointing up from its root at the origin. */
function Feather({
  rot,
  len,
  fill,
  stroke,
  w = 6
}: {
  rot: number
  len: number
  fill: string
  stroke: string
  w?: number
}): React.JSX.Element {
  return (
    <path
      d={`M0 0C${-w} ${-len * 0.3} ${-w} ${-len * 0.7} 0 ${-len}C${w} ${-len * 0.7} ${w} ${-len * 0.3} 0 0Z`}
      transform={`rotate(${rot})`}
      fill={fill}
      stroke={stroke}
      strokeWidth=".9"
      strokeLinejoin="round"
    />
  )
}

export const FINISH_B: Partial<Record<MaterialArtId, Finish>> = {
  // master: a cinnabar-and-gold seal with a knob
  master: {
    grads: [
      {
        name: 'red',
        kind: 'v',
        stops: [
          [0, 'var(--mat-grandmaster-2)'],
          [1, 'var(--mat-grandmaster-1)']
        ]
      },
      {
        name: 'gilt',
        stops: [
          [0, 'var(--mat-master-5)'],
          [0.45, 'var(--mat-master-4)'],
          [1, 'var(--mat-master-3)']
        ]
      }
    ],
    draw: (g) => (
      <g strokeLinejoin="round" stroke={INK} strokeWidth="1.6">
        <path d="M28 48L36 39H82L72 48Z" fill={g('gilt')} />
        <path d="M72 48L82 39V73L72 82Z" fill="var(--mat-grandmaster-1)" />
        <rect x="28" y="48" width="44" height="34" fill={g('red')} />
        <path d="M46 40C46 24 68 24 68 40Z" fill={g('gilt')} />
        <ellipse cx="57" cy="40" rx="13" ry="3.4" fill={g('gilt')} />
        <circle cx="57" cy="27" r="3.4" fill="var(--mat-master-5)" />
        <rect
          x="33"
          y="53"
          width="34"
          height="24"
          fill="none"
          stroke="var(--mat-master-4)"
          strokeWidth="1.8"
        />
        <path
          d="M39 59H61V71H45V65H55"
          fill="none"
          stroke="var(--mat-master-4)"
          strokeWidth="2"
          strokeLinecap="square"
        />
      </g>
    )
  },
  // grand master: a gilt-rimmed jade medallion of four lobes
  grandmaster: {
    grads: [
      {
        name: 'rim',
        stops: [
          [0, 'var(--mat-grandmaster-5)'],
          [0.45, 'var(--mat-grandmaster-4)'],
          [1, 'var(--mat-grandmaster-3)']
        ]
      },
      {
        name: 'jade',
        kind: 'r',
        stops: [
          [0, 'var(--mat-master-2)'],
          [1, 'var(--mat-master-1)']
        ]
      }
    ],
    draw: (g) => {
      const lobes = 'M50 9A29 29 0 0 1 91 50A29 29 0 0 1 50 91A29 29 0 0 1 9 50A29 29 0 0 1 50 9Z'
      return (
        <g strokeLinejoin="round">
          <path d={lobes} fill={g('rim')} stroke={INK} strokeWidth="1.8" />
          <path
            d={lobes}
            fill={g('jade')}
            transform="translate(50 50) scale(.84) translate(-50 -50)"
            stroke="var(--mat-grandmaster-3)"
            strokeWidth="1.4"
          />
          <g fill="var(--mat-master-2)" stroke="var(--mat-master-1)" strokeWidth=".8">
            <path d="M50 20C44 28 44 34 50 38C56 34 56 28 50 20Z" />
            <path d="M50 80C44 72 44 66 50 62C56 66 56 72 50 80Z" />
            <path d="M20 50C28 44 34 44 38 50C34 56 28 56 20 50Z" />
            <path d="M80 50C72 44 66 44 62 50C66 56 72 56 80 50Z" />
          </g>
          <circle cx="50" cy="50" r="12" fill={g('rim')} stroke={INK} strokeWidth="1.2" />
          <circle cx="50" cy="50" r="6" fill={INK} />
          <path
            d="M30 28Q38 20 48 19"
            fill="none"
            stroke="var(--mat-master-2)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".5"
          />
        </g>
      )
    }
  },
  // legend: a phoenix with fanned wings and a long tail
  legend: {
    grads: [
      {
        name: 'body',
        kind: 'v',
        stops: [
          [0, 'var(--mat-legend-5)'],
          [1, 'var(--mat-legend-4)']
        ]
      }
    ],
    draw: (g) => {
      const wing = (
        <g transform="translate(46 50)">
          <Feather rot={-112} len={32} fill="var(--mat-legend-2)" stroke="var(--mat-legend-1)" />
          <Feather rot={-88} len={38} fill="var(--mat-legend-4)" stroke="var(--mat-legend-3)" />
          <Feather rot={-64} len={36} fill="var(--mat-legend-2)" stroke="var(--mat-legend-1)" />
          <Feather rot={-40} len={30} fill="var(--mat-legend-4)" stroke="var(--mat-legend-3)" />
        </g>
      )
      return (
        <g strokeLinejoin="round">
          <g transform="translate(50 64)">
            <Feather rot={160} len={32} fill="var(--mat-legend-2)" stroke="var(--mat-legend-1)" />
            <Feather rot={-160} len={32} fill="var(--mat-legend-2)" stroke="var(--mat-legend-1)" />
            <Feather
              rot={180}
              len={34}
              fill="var(--mat-legend-4)"
              stroke="var(--mat-legend-3)"
              w={5}
            />
          </g>
          {wing}
          <g transform="translate(100 0) scale(-1 1)">{wing}</g>
          <path
            d="M50 36C60 40 62 54 50 70C38 54 40 40 50 36Z"
            fill={g('body')}
            stroke="var(--mat-legend-3)"
            strokeWidth="1.4"
          />
          <circle
            cx="50"
            cy="31"
            r="6.5"
            fill={g('body')}
            stroke="var(--mat-legend-3)"
            strokeWidth="1.4"
          />
          <path
            d="M45 26L43 18M50 25L50 16M55 26L57 18"
            stroke="var(--mat-legend-4)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M55 31L63 33L55 35Z"
            fill="var(--mat-legend-5)"
            stroke="var(--mat-legend-3)"
            strokeWidth=".8"
          />
          <circle cx="52" cy="30" r="1.3" fill="var(--mat-legend-1)" />
        </g>
      )
    }
  },
  // myth: a jade dragon with a flaming pearl
  myth: {
    grads: [],
    draw: () => (
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path
          d="M18 80C6 62 38 64 34 48C30 32 56 40 60 30"
          stroke="var(--mat-myth-1)"
          strokeWidth="14"
        />
        <path
          d="M18 80C6 62 38 64 34 48C30 32 56 40 60 30"
          stroke="var(--mat-myth-2)"
          strokeWidth="9"
        />
        <path
          d="M18 80C6 62 38 64 34 48C30 32 56 40 60 30"
          stroke="var(--mat-myth-4)"
          strokeWidth="1.4"
          strokeDasharray="1 6.5"
        />
        <path
          d="M56 32C54 18 70 12 82 19C91 21 90 31 81 31C75 36 64 38 56 32Z"
          fill="var(--mat-myth-2)"
          stroke="var(--mat-myth-1)"
          strokeWidth="2"
        />
        <path
          d="M62 18C60 10 55 7 50 9M68 16C68 9 66 5 62 3"
          stroke="var(--mat-myth-5)"
          strokeWidth="2.4"
        />
        <path d="M85 29C93 32 95 39 91 43" stroke="var(--mat-myth-4)" strokeWidth="1.8" />
        <circle cx="70" cy="22" r="1.8" fill="var(--mat-myth-3)" stroke="none" />
        <path d="M12 74L7 70M26 62L22 56M40 52L46 56" stroke="var(--mat-myth-5)" strokeWidth="2" />
        <circle
          cx="80"
          cy="52"
          r="8"
          fill="var(--mat-myth-3)"
          stroke="var(--mat-myth-5)"
          strokeWidth="2"
        />
        <path
          d="M80 41C84 45 77 47 80 44M72 50C70 46 74 46 74 44M88 50C90 47 87 46 88 43"
          stroke="var(--mat-myth-4)"
          strokeWidth="1.4"
        />
        <path d="M76 50Q80 46 83 49" stroke="var(--mat-myth-4)" strokeWidth="1.4" opacity=".7" />
      </g>
    )
  },
  // eternal: a prismatic armillary sphere
  eternal: {
    grads: [
      {
        name: 'orb',
        kind: 'r',
        stops: [
          [0, 'var(--mat-eternal-5)'],
          [1, 'var(--mat-eternal-1)']
        ]
      }
    ],
    draw: (g) => (
      <g fill="none" strokeLinecap="round">
        <ellipse
          cx="50"
          cy="50"
          rx="38"
          ry="13"
          transform="rotate(-38 50 50)"
          stroke="var(--mat-eternal-4)"
          strokeWidth="3.4"
        />
        <ellipse
          cx="50"
          cy="50"
          rx="38"
          ry="13"
          transform="rotate(38 50 50)"
          stroke="var(--cinnabar, #c2412d)"
          strokeWidth="3.4"
        />
        <ellipse
          cx="50"
          cy="50"
          rx="39"
          ry="8"
          stroke="var(--azurite-text, #86bcd6)"
          strokeWidth="3"
        />
        <circle cx="50" cy="50" r="39" stroke="var(--mat-eternal-1)" strokeWidth="4.4" />
        <circle cx="50" cy="50" r="39" stroke="var(--mat-eternal-3)" strokeWidth="1" opacity=".8" />
        <path d="M50 4V96" stroke="var(--mat-eternal-2)" strokeWidth="2" />
        <circle
          cx="50"
          cy="50"
          r="11"
          fill={g('orb')}
          stroke="var(--mat-eternal-1)"
          strokeWidth="2"
        />
        <circle cx="50" cy="5" r="3" fill="var(--mat-eternal-3)" stroke="none" />
        <circle cx="50" cy="95" r="3" fill="var(--mat-eternal-3)" stroke="none" />
        <Spark x={84} y={20} r={7} fill="var(--mat-eternal-5)" />
        <Spark x={16} y={80} r={5} fill="var(--mat-eternal-5)" />
      </g>
    )
  }
}
