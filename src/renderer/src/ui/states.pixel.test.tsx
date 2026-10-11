import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import { AppFallback } from '@renderer/App'
import { createI18n } from '@renderer/app/i18n'
import { renderWithApp } from '@renderer/app/test-utils'
import { ErrorBoundary } from './ErrorBoundary'

function Boom({ explode }: { explode: boolean }): React.JSX.Element {
  if (explode) throw new Error('kaboom')
  return <p>fine</p>
}

describe('STA-01 error window and static fallback', () => {
  it('the route boundary is one alert window with the tent, retry and home in tab order', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    renderWithApp(
      <ErrorBoundary>
        <Boom explode />
      </ErrorBoundary>
    )
    const win = screen.getByTestId('error-boundary')
    expect(win).toHaveAttribute('role', 'alert')
    expect(within(win).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Something went wrong on this page.'
    )
    expect(win).toHaveTextContent('Your time is safe. Try again, or head back home.')
    expect(win.querySelector('.pq-err-art')).toHaveAttribute('aria-hidden', 'true')
    const retry = win.querySelector<HTMLElement>('#error-retry')
    const home = win.querySelector<HTMLElement>('#error-home')
    expect(retry).toHaveAttribute('data-autofocus')
    expect(retry).toHaveFocus()
    expect(home).toHaveAttribute('href', '#/home')
    await userEvent.setup().tab()
    expect(home).toHaveFocus()
    spy.mockRestore()
  })

  it('Back to Home also resets the boundary', async () => {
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
    await userEvent.setup().click(document.getElementById('error-home') as HTMLElement)
    expect(screen.getByText('fine')).toBeInTheDocument()
    spy.mockRestore()
  })

  it('a development build shows the technical details with the message', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    renderWithApp(
      <ErrorBoundary>
        <Boom explode />
      </ErrorBoundary>
    )
    expect(screen.getByTestId('error-details')).toHaveTextContent('kaboom')
    spy.mockRestore()
  })

  it('the app-level fallback renders without any skin part, with an sr-only h1 in a main', async () => {
    const reset = vi.fn()
    render(
      <I18nextProvider i18n={createI18n('en')}>
        <AppFallback reset={reset} />
      </I18nextProvider>
    )
    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { level: 1 })).toHaveClass('sr-only')
    expect(screen.getByTestId('error-boundary')).toHaveAttribute('role', 'alert')
    expect(main.querySelector('.pq-static-tent')).not.toBeNull()
    expect(main.querySelector('[data-ui="icon"]')).toBeNull()
    expect(document.getElementById('error-retry')).toHaveFocus()
    await userEvent.setup().click(screen.getByText('Try again'))
    expect(reset).toHaveBeenCalledTimes(1)
  })
})
