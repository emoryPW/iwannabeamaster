// Window sheet for G4: three tones, each with and without title-bar actions.
import { part } from '../Panel'

const Panel = part.component
const tones = ['raised', 'sunken', 'plain'] as const

export default function PanelGallery(): React.JSX.Element {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 280px)', gap: 16, padding: 16 }}>
      {tones.flatMap((tone) => [
        <Panel key={tone} tone={tone} title={`${tone}`} level={2}>
          Body text
        </Panel>,
        <Panel
          key={`${tone}-a`}
          tone={tone}
          title={`${tone} + actions`}
          level={2}
          actions={<button type="button">Act</button>}
        >
          Body text
        </Panel>
      ])}
    </div>
  )
}
