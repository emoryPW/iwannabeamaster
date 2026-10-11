// R4x4: the CelebrationArt part and the pixel Icon through the part glob.
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { renderWithCore } from '@renderer/data/testing'
import { SkinProvider } from '../../SkinProvider'
import { CelebrationArt, Icon } from '../../parts'

describe('CelebrationArt part', () => {
  it('draws nothing when quiet, a stage otherwise, and takes a seed', () => {
    const base = {
      kind: 'planted',
      tier: 1,
      label: 'Camp',
      progress: 0.5,
      reduceMotion: true
    } as const
    const quiet = renderWithCore(
      <SkinProvider skin="pixel">
        <CelebrationArt {...base} quiet seed={3} />
      </SkinProvider>
    )
    expect(quiet.container.querySelector('[data-testid="celebration-camp"]')).toBeNull()
    quiet.unmount()
    const loud = renderWithCore(
      <SkinProvider skin="pixel">
        <CelebrationArt {...base} quiet={false} seed={3} />
      </SkinProvider>
    )
    expect(loud.container.querySelector('[data-testid="celebration-camp"]')).not.toBeNull()
  })
  it('the pixel Icon resolves through the icon globs', () => {
    const { container } = render(
      <SkinProvider skin="pixel">
        <Icon name="ui.chevronR" size={16} />
      </SkinProvider>
    )
    expect(container.querySelector('svg')).not.toBeNull()
  })
})
