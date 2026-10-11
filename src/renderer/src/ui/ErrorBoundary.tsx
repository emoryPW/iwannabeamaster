import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon, Panel } from '@renderer/skins/parts'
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

export function DefaultFallback({
  reset,
  error
}: {
  reset: () => void
  error: Error
}): React.JSX.Element {
  const { t } = useTranslation('common')
  return (
    <div role="alert" data-testid="error-boundary" data-ui="error-window">
      <Panel
        as="div"
        level={2}
        tone="raised"
        title={
          <>
            <span className="pq-err-mark" aria-hidden="true">
              !
            </span>
            {t('error.boundaryTitle')}
          </>
        }
      >
        <div className="pq-err-body">
          <span className="pq-err-art" aria-hidden="true">
            <Icon name="empty.tent" size={32} />
          </span>
          <div className="pq-err-text">
            <p className="text-ink-soft">{t('error.boundaryBody')}</p>
            <div className="pq-err-actions flex flex-wrap gap-2">
              <Button variant="primary" id="error-retry" data-autofocus autoFocus onClick={reset}>
                {t('action.retry')}
              </Button>
              <a
                href="#/home"
                id="error-home"
                data-ui="button"
                data-variant="secondary"
                data-size="md"
                onClick={reset}
                className="inline-flex items-center border border-line-strong px-4 py-2"
              >
                {t('error.boundaryHome')}
              </a>
            </div>
            {import.meta.env.DEV ? (
              <details data-testid="error-details" className="pq-err-details">
                <summary>{t('error.details')}</summary>
                <pre>{error.message}</pre>
              </details>
            ) : null}
          </div>
        </div>
      </Panel>
    </div>
  )
}

/**
 * A window built only from the default skin's static classes (`pq-window`, `pq-title`) and the static tent:
 * the app-level and bridge-missing screens run before any skin part can be trusted.
 */
export function StaticWindow({
  title,
  children
}: {
  title: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="pq-window pq-static-window" data-ui="panel" data-tone="raised">
      <div className="pq-title" data-panel-title>
        <span className="pq-title-text">
          <span className="pq-err-mark" aria-hidden="true">
            !
          </span>
          {title}
        </span>
      </div>
      <div className="pq-window-body" data-panel-body>
        <div className="pq-err-body">
          <span className="pq-err-art">
            <span className="pq-static-tent" />
          </span>
          <div className="pq-err-text">{children}</div>
        </div>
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
      <DefaultFallback reset={this.reset} error={this.state.error} />
    )
  }
}
