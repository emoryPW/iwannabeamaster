import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithApp } from '@renderer/app/test-utils'
import { EmptyState } from './EmptyState'
import { ErrorBoundary } from './ErrorBoundary'
import { HatchedBar } from './HatchedBar'
import { useAnnounce } from './LiveAnnouncer'
import { ProgressBar } from './ProgressBar'
import { Ring } from './Ring'
import { Select } from './Select'
import { Switch } from './Switch'
import { Tabs } from './Tabs'
import { useToast } from './Toast'
import { Tooltip } from './Tooltip'

describe('UI-PRG progress shapes', () => {
  it('ProgressBar clamps and exposes its value', () => {
    const { rerender } = render(<ProgressBar value={30} max={60} label="Today" />)
    expect(screen.getByRole('progressbar', { name: 'Today' })).toHaveAttribute(
      'aria-valuenow',
      '30'
    )
    expect(screen.getByTestId('progress-fill').style.width).toBe('50%')
    rerender(<ProgressBar value={90} max={60} label="Today" />)
    expect(screen.getByTestId('progress-fill').style.width).toBe('100%')
    rerender(<ProgressBar value={5} max={0} label="Today" />)
    expect(screen.getByTestId('progress-fill').style.width).toBe('0%')
  })
  it('Ring draws a fraction of its circle and labels itself', () => {
    render(
      <Ring value={15} max={60} label="15 of 60 min">
        15
      </Ring>
    )
    const arc = screen.getByTestId('ring-arc')
    const c = Number(arc.getAttribute('stroke-dasharray'))
    expect(Number(arc.getAttribute('stroke-dashoffset'))).toBeCloseTo(c * 0.75)
    expect(screen.getByRole('img', { name: '15 of 60 min' })).toBeInTheDocument()
  })
  it('HatchedBar hatches segments and skips empty ones', () => {
    render(
      <HatchedBar
        label="Allocation"
        segments={[
          { id: 'a', value: 30, label: 'Planned' },
          { id: 'u', value: 10, label: 'Unplanned', hatched: true },
          { id: 'z', value: 0, label: 'None' }
        ]}
      />
    )
    expect(screen.getByTestId('bar-segment-u')).toHaveAttribute('data-hatched', 'true')
    expect(screen.getByTestId('bar-segment-a').style.width).toBe('75%')
    expect(screen.queryByTestId('bar-segment-z')).toBeNull()
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Unplanned 10')
  })
})

function TabsHarness(): React.JSX.Element {
  const [v, setV] = useState('outline')
  return (
    <Tabs
      label="Views"
      value={v}
      onChange={setV}
      tabs={[
        { id: 'outline', label: 'Outline', content: <p>outline body</p> },
        { id: 'graph', label: 'Graph', content: <p>graph body</p> },
        { id: 'mosaic', label: 'Mosaic', content: <p>mosaic body</p> }
      ]}
    />
  )
}

describe('UI-TAB Tabs', () => {
  it('moves with arrow keys, Home and End and shows one panel', async () => {
    const user = userEvent.setup()
    render(<TabsHarness />)
    const outline = screen.getByRole('tab', { name: 'Outline' })
    await user.click(outline)
    expect(screen.getByText('outline body')).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Graph' })).toHaveFocus()
    expect(screen.getByText('graph body')).toBeInTheDocument()
    expect(screen.queryByText('outline body')).toBeNull()
    await user.keyboard('{End}')
    expect(screen.getByText('mosaic body')).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('outline body')).toBeInTheDocument()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByText('mosaic body')).toBeInTheDocument()
    await user.keyboard('{Home}')
    expect(screen.getByText('outline body')).toBeInTheDocument()
    await user.keyboard('x')
    expect(screen.getByRole('tab', { name: 'Outline' })).toHaveAttribute('aria-selected', 'true')
  })
})

describe('UI-CTL small controls', () => {
  it('Switch toggles and exposes aria-checked', async () => {
    const onChange = vi.fn()
    render(<Switch checked={false} onChange={onChange} label="Quiet" />)
    await userEvent.setup().click(screen.getByRole('switch', { name: 'Quiet' }))
    expect(onChange).toHaveBeenCalledWith(true)
  })
  it('Select reports the chosen value', async () => {
    const onChange = vi.fn()
    render(
      <Select
        label="Language"
        value="en"
        onChange={onChange}
        options={[
          { value: 'en', label: 'English' },
          { value: 'zh-CN', label: '简体中文' }
        ]}
      />
    )
    await userEvent.setup().selectOptions(screen.getByLabelText('Language'), 'zh-CN')
    expect(onChange).toHaveBeenCalledWith('zh-CN')
  })
  it('EmptyState shows title, body and action', () => {
    render(
      <EmptyState
        title="Nothing yet"
        body="Start small."
        action={<button>Add</button>}
        testId="e"
      />
    )
    expect(screen.getByTestId('e')).toHaveTextContent('Nothing yet')
    expect(screen.getByText('Start small.')).toBeInTheDocument()
    expect(screen.getByText('Add')).toBeInTheDocument()
  })
  it('Tooltip shows on hover and focus, hides on Escape', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip text="Starts the timer">
        <button>Go</button>
      </Tooltip>
    )
    const btn = screen.getByText('Go')
    await user.hover(btn)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Starts the timer')
    expect(btn).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id)
    await user.unhover(btn)
    expect(screen.queryByRole('tooltip')).toBeNull()
    await user.tab()
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).toBeNull()
    await user.tab()
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})

describe('UI-LIV LiveAnnouncer', () => {
  it('speaks politely and assertively, and repeats identical messages', () => {
    function Probe(): React.JSX.Element {
      const announce = useAnnounce()
      return (
        <>
          <button onClick={() => announce('Timer stopped')}>p</button>
          <button onClick={() => announce('Error', 'assertive')}>a</button>
        </>
      )
    }
    renderWithApp(<Probe />)
    fireEvent.click(screen.getByText('p'))
    expect(screen.getByTestId('live-polite').textContent).toBe('Timer stopped')
    fireEvent.click(screen.getByText('p'))
    expect(screen.getByTestId('live-polite').textContent).toBe('Timer stopped ')
    fireEvent.click(screen.getByText('a'))
    expect(screen.getByTestId('live-assertive').textContent).toBe('Error')
  })
  it('useToast and useAnnounce are harmless without providers', () => {
    function Probe(): React.JSX.Element {
      const announce = useAnnounce()
      const toast = useToast()
      announce('x')
      toast.dismiss(toast.show({ message: 'y' }))
      return <p>ok</p>
    }
    render(<Probe />)
    expect(screen.getByText('ok')).toBeInTheDocument()
  })
})

function Boom({ explode }: { explode: boolean }): React.JSX.Element {
  if (explode) throw new Error('boom')
  return <p>fine</p>
}

describe('UI-ERR ErrorBoundary', () => {
  it('shows the fallback and reports the error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const onError = vi.fn()
    renderWithApp(
      <ErrorBoundary onError={onError}>
        <Boom explode />
      </ErrorBoundary>
    )
    expect(screen.getByTestId('error-boundary')).toHaveTextContent(
      'Something went wrong on this page.'
    )
    expect(onError).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })
  it('retry re-renders the children', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    let explode = true
    function Flaky(): React.JSX.Element {
      return <Boom explode={explode} />
    }
    renderWithApp(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>
    )
    explode = false
    await userEvent.setup().click(screen.getByText('Try again'))
    expect(screen.getByText('fine')).toBeInTheDocument()
    spy.mockRestore()
  })
  it('accepts a custom fallback', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    renderWithApp(
      <ErrorBoundary fallback={(reset) => <button onClick={reset}>custom</button>}>
        <Boom explode />
      </ErrorBoundary>
    )
    expect(screen.getByText('custom')).toBeInTheDocument()
    spy.mockRestore()
  })
})
