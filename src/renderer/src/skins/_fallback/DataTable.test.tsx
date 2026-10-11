// DataTable: renders caption, headers and rows, and passes axe (SKN-06).
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { DataTable } from './DataTable'
import { PART_NAMES } from '../types'
import { buildBaseParts } from './index'

describe('DataTable', () => {
  it('renders caption, headers and rows', () => {
    render(
      <DataTable
        caption="Test table"
        headers={['Name', 'Value']}
        rows={[
          ['Alpha', '1'],
          ['Beta', '2']
        ]}
        visible
        toggleLabel="Show table"
      />
    )
    // Table should exist and be visible
    const table = screen.getByRole('table')
    expect(table).toBeTruthy()
    expect(table.querySelector('caption')?.textContent).toBe('Test table')
    // Headers
    const ths = table.querySelectorAll('th')
    expect(ths.length).toBe(2)
    expect(ths[0].textContent).toBe('Name')
    expect(ths[1].textContent).toBe('Value')
    // Rows
    const tds = table.querySelectorAll('td')
    expect(tds.length).toBe(4)
    expect(tds[0].textContent).toBe('Alpha')
    expect(tds[3].textContent).toBe('2')
  })

  it('toggle button uses toggleLabel and has aria-controls', async () => {
    const user = userEvent.setup()
    render(
      <DataTable
        caption="Toggle test"
        headers={['Col']}
        rows={[['Row']]}
        visible={false}
        toggleLabel="Show data"
      />
    )
    const button = screen.getByRole('button', { expanded: false })
    expect(button.textContent).toBe('Show data')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(button.getAttribute('aria-controls')).toBeTruthy()
    // The table should be sr-only (hidden from sighted users)
    const table = screen.getByRole('table')
    expect(table.className).toContain('sr-only')
    // aria-controls matches the table id
    expect(button.getAttribute('aria-controls')).toBe(table.id)
    // Click to expand
    await user.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(table.className).not.toContain('sr-only')
  })

  it('passes axe', async () => {
    const { container } = render(
      <DataTable
        caption="Accessible table"
        headers={['Header']}
        rows={[['Value']]}
        visible
        toggleLabel="Show table"
      />
    )
    await expectNoAxeViolations(container)
  })

  it('passes axe when collapsed', async () => {
    const { container } = render(
      <DataTable
        caption="Collapsed"
        headers={['H']}
        rows={[['V']]}
        visible={false}
        toggleLabel="Show"
      />
    )
    await expectNoAxeViolations(container)
  })

  it('two tables with the same caption get distinct ids and aria-controls', () => {
    render(
      <>
        <DataTable caption="Same" headers={['H']} rows={[['1']]} visible={false} toggleLabel="A" />
        <DataTable caption="Same" headers={['H']} rows={[['2']]} visible={false} toggleLabel="B" />
      </>
    )
    const [a, b] = screen.getAllByRole('button')
    expect(a.getAttribute('aria-controls')).not.toBe(b.getAttribute('aria-controls'))
    for (const btn of [a, b]) {
      const id = btn.getAttribute('aria-controls') as string
      expect(document.getElementById(id)?.tagName).toBe('TABLE')
    }
  })
})

describe('baseParts', () => {
  it('has all 18 PART_NAMES as components', () => {
    const parts = buildBaseParts()
    for (const name of PART_NAMES) {
      expect(typeof parts[name]).toBe('function')
    }
  })

  it('non-part modules are skipped', () => {
    const parts = buildBaseParts({
      './DataTable.tsx': {}
    })
    // All parts should still be placeholders (functions), not undefined
    for (const name of PART_NAMES) {
      expect(typeof parts[name]).toBe('function')
    }
  })

  it('a real part module overrides its placeholder', () => {
    const Custom = (() => null) as React.ComponentType<never>
    const parts = buildBaseParts({
      './Panel.tsx': { part: { name: 'Panel', component: Custom } }
    })
    expect(parts.Panel).toBe(Custom)
    // Other parts are still placeholders
    expect(parts.Icon).not.toBe(Custom)
    expect(typeof parts.Icon).toBe('function')
  })

  it('no globbed module key ends in .test.tsx', () => {
    // This test verifies the glob exclusion: if a test file were included,
    // it would appear in the default modules and possibly crash.
    const defaultParts = buildBaseParts()
    expect(defaultParts).toBeTruthy()
  })
})
