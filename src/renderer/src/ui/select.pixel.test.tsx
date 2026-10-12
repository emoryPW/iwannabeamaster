// UI-SEL-01: Select passes aria-* props through to the native select.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Select } from './Select'

describe('UI-SEL-01 Select aria pass-through', () => {
  it('forwards aria attributes to the native select', () => {
    render(
      <Select
        label="S"
        value="a"
        options={[{ value: 'a', label: 'A' }]}
        onChange={() => undefined}
        testId="s"
        aria-describedby="help"
        aria-invalid
      />
    )
    const el = screen.getByTestId('s')
    expect(el.tagName).toBe('SELECT')
    expect(el).toHaveAttribute('aria-describedby', 'help')
    expect(el).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('S')).toBe(el)
  })
})
