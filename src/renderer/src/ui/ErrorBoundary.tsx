import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'

interface Props {
  children?: ReactNode
  /** Custom fallback; receives a reset function. */
  fallback?: (reset: () => void) => ReactNode
  onError?: (error: Error, info: ErrorInfo) => void
}

interface State {
  error: Error | null
}

function DefaultFallback({ reset }: { reset: () => void }): React.JSX.Element {
  const { t } = useTranslation('common')
  return (
    <div role="alert" data-testid="error-boundary" className="flex flex-col items-start gap-3 p-6">
      <h2 className="text-lg font-semibold">{t('error.boundaryTitle')}</h2>
      <p className="text-ink-soft">{t('error.boundaryBody')}</p>
      <div className="flex gap-2">
        <Button variant="primary" onClick={reset}>
          {t('action.retry')}
        </Button>
        <a
          href="#/home"
          onClick={reset}
          className="inline-flex items-center rounded-lg border border-line-strong px-4 py-2"
        >
          {t('error.boundaryHome')}
        </a>
      </div>
    </div>
  )
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info)
  }

  reset = (): void => {
    this.setState({ error: null })
  }

  render(): ReactNode {
    if (this.state.error === null) return this.props.children
    return this.props.fallback ? (
      this.props.fallback(this.reset)
    ) : (
      <DefaultFallback reset={this.reset} />
    )
  }
}
