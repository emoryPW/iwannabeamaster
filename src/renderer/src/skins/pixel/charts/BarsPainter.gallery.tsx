// Gallery: 28 bars with a target line inside the scale (dev and capture only).
import { Bars } from './Bars'

const secs = [
  0, 1800, 3600, 5400, 0, 7200, 600, 2700, 3000, 0, 4500, 5100, 1200, 3300, 6000, 0, 900, 2400,
  3900, 4800, 300, 0, 6600, 1500, 2100, 3600, 4200, 3300
]
const bars = secs.map((sec, i) => ({
  day: new Date(Date.UTC(2026, 8, 11 + i)).toISOString().slice(0, 10),
  sec
}))

export function BarsGallery(): React.JSX.Element {
  return (
    <div
      style={{ padding: 16, background: 'var(--paper, #14213d)', width: 'calc(518 * var(--px))' }}
    >
      <Bars
        bars={bars}
        targetSec={1800}
        label="The past 28 days"
        weekdayInitials={['M', 'T', 'W', 'T', 'F', 'S', 'S']}
        labels={{ units: { h: 'h', min: 'min' } }}
      />
    </div>
  )
}
