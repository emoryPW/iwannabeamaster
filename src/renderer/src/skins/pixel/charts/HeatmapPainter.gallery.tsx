// Gallery: the garden with 371 days, a 3 day offset and a rule sentence (dev and capture only).
import { Garden } from './Garden'

const OFFSET = 3
const cells = Array.from({ length: 371 }, (_, i) => {
  const sec = i % 6 === 0 ? 0 : ((i * 37) % 97) * 60
  const level = 0 as const
  return {
    i,
    day: new Date(Date.UTC(2025, 9, 1 + i)).toISOString().slice(0, 10),
    sec,
    level,
    col: Math.floor((i + OFFSET) / 7),
    row: (i + OFFSET) % 7
  }
})

export function HeatmapGallery(): React.JSX.Element {
  return (
    <div
      style={{ padding: 16, background: 'var(--paper, #14213d)', width: 'calc(518 * var(--px))' }}
    >
      <Garden
        cells={cells}
        cols={54}
        months={[0, 5, 9, 14, 18, 23, 27, 31, 36, 40, 45, 49].map((col, k) => ({
          col,
          label:
            ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'][
              k
            ] ?? ''
        }))}
        weekdays={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
        label="The past year"
        labels={{
          less: 'Less',
          more: 'More',
          rule: 'Each plot is one day. Brighter means more practice that day, 0 to 100.'
        }}
      />
    </div>
  )
}
