// SKN-06 facade tests: dispatchers read context, displayName is set.
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { SkinContext, useSkin } from './context'
import { baseParts } from './_fallback'
import { PART_NAMES, type SkinContextValue, type PanelProps } from './types'
import * as parts from './parts'
import { loadSkin } from './registry'

// A test panel that renders visible output and passes through props
function TestPanel({ children, testId }: PanelProps): React.JSX.Element {
  return <div data-testid={testId ?? 'test-panel'}>{children}</div>
}

describe('SKN-06 facade', () => {
  it('renders the context part and props pass through (including non-children)', () => {
    const testParts = { ...baseParts, Panel: TestPanel }
    const value: SkinContextValue = {
      id: 'pixel',
      def: { id: 'pixel', paletteVars: [], parts: {} },
      parts: testParts,
      version: 0
    }
    render(
      <SkinContext.Provider value={value}>
        <parts.Panel testId="custom-id">Hello</parts.Panel>
      </SkinContext.Provider>
    )
    const el = screen.getByTestId('custom-id')
    expect(el).toBeTruthy()
    expect(el.textContent).toBe('Hello')
  })

  it('the default context dispatches to baseParts', () => {
    function Probe(): React.JSX.Element {
      const P = useSkin().parts.Panel
      return <span data-testid="probe">{P === baseParts.Panel ? 'base' : 'other'}</span>
    }
    render(<Probe />)
    expect(screen.getByTestId('probe').textContent).toBe('base')
  })

  it('unknown skin id gives pixel via loadSkin', async () => {
    const def = await loadSkin('summit')
    expect(def.id).toBe('pixel')
  })

  it('every part dispatcher has a displayName', () => {
    for (const name of PART_NAMES) {
      const dispatcher = (parts as Record<string, ComponentType<never>>)[name]
      expect(dispatcher).toBeDefined()
      expect(dispatcher.displayName).toBe(`Skin(${name})`)
    }
  })
})
