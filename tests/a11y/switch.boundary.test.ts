// @vitest-environment jsdom
// A11Y-02: the Switch track must use the 3:1 boundary token (WCAG 1.4.11).
import '../setup-renderer'
import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Switch } from '@renderer/ui/Switch'

describe('Switch boundary', () => {
  it.each([true, false])('uses border-line-strong when checked=%s', (checked) => {
    render(createElement(Switch, { checked, onChange: () => {}, label: 'x', testId: 'sw' }))
    const el = screen.getByTestId('sw')
    expect(el.className).toContain('border-line-strong')
    expect(el.className).not.toMatch(/border-line(\s|$)/)
  })
})
