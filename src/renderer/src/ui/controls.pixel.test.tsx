// UI-CTL-01: pixel hooks on the control primitives.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './Button'
import { Field } from './Field'
import { Select } from './Select'
import { Switch } from './Switch'
import { Tabs } from './Tabs'
import { DataTable } from '../skins'

const noop = (): void => undefined

describe('UI-CTL-01 control hooks', () => {
  it('Button carries data-ui, data-variant and data-size', () => {
    render(
      <>
        <Button data-testid="a" variant="primary" size="sm">
          A
        </Button>
        <Button data-testid="b">B</Button>
      </>
    )
    const a = screen.getByTestId('a')
    expect(a).toHaveAttribute('data-ui', 'button')
    expect(a).toHaveAttribute('data-variant', 'primary')
    expect(a).toHaveAttribute('data-size', 'sm')
    expect(screen.getByTestId('b')).toHaveAttribute('data-variant', 'secondary')
    expect(screen.getByTestId('b')).toHaveAttribute('data-size', 'md')
    expect(a.className).toContain('inline-flex')
  })

  it('Field, Select and Switch carry data-ui; the select stays native', () => {
    render(
      <>
        <Field label="F" value="" onChange={noop} testId="f" />
        <Field label="M" value="" onChange={noop} testId="m" multiline />
        <Select
          label="S"
          value="a"
          options={[{ value: 'a', label: 'A' }]}
          onChange={noop}
          testId="s"
        />
        <Switch checked label="W" onChange={noop} testId="w" />
        <Switch checked={false} label="V" onChange={noop} testId="v" />
      </>
    )
    expect(screen.getByTestId('f')).toHaveAttribute('data-ui', 'field')
    expect(screen.getByTestId('m')).toHaveAttribute('data-ui', 'field')
    expect(screen.getByTestId('s').tagName).toBe('SELECT')
    expect(screen.getByTestId('s')).toHaveAttribute('data-ui', 'select')
    expect(screen.getByTestId('w')).toHaveAttribute('data-ui', 'switch')
    expect(screen.getByTestId('w')).toHaveAttribute('data-active', 'true')
    expect(screen.getByTestId('v')).toHaveAttribute('data-active', 'false')
    expect(screen.getByRole('switch', { name: 'W' })).toBeInTheDocument()
  })

  it('a disabled Switch keeps data-active and an invalid Field keeps data-ui', () => {
    render(
      <>
        <Switch checked disabled label="D" onChange={noop} testId="d" />
        <Field label="E" value="" onChange={noop} testId="e" error="bad" />
      </>
    )
    expect(screen.getByTestId('d')).toBeDisabled()
    expect(screen.getByTestId('d')).toHaveAttribute('data-active', 'true')
    expect(screen.getByTestId('e')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('e')).toHaveAttribute('data-ui', 'field')
  })

  it('Tabs mark the list and the active tab', () => {
    render(
      <Tabs
        label="T"
        value="b"
        onChange={noop}
        tabs={[
          { id: 'a', label: 'A', content: 'a' },
          { id: 'b', label: 'B', content: 'b' }
        ]}
      />
    )
    expect(screen.getByRole('tablist')).toHaveAttribute('data-ui', 'tablist')
    expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('data-active', 'false')
    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('data-ui', 'tab')
    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('data-active', 'true')
  })

  it('Tabs render an optional testId per tab', () => {
    render(
      <Tabs
        label="T"
        value="a"
        onChange={noop}
        tabs={[
          { id: 'a', label: 'A', testId: 'inv-tab-a', content: 'a' },
          { id: 'b', label: 'B', content: 'b' }
        ]}
      />
    )
    expect(screen.getByTestId('inv-tab-a')).toHaveAttribute('role', 'tab')
    expect(screen.getByRole('tab', { name: 'B' })).not.toHaveAttribute('data-testid')
  })

  it('DataTable applies rowAttrs to body rows only', () => {
    render(
      <DataTable
        caption="C"
        headers={['H']}
        rows={[['x'], ['y']]}
        rowAttrs={(_row, i) => ({ 'data-testid': `row-${i}` })}
      />
    )
    expect(screen.getByTestId('row-0')).toHaveTextContent('x')
    expect(screen.getByTestId('row-1')).toHaveTextContent('y')
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(3)
  })
})
