import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

interface ErrorBoundaryProps {
  title?: string
  message?: string
  onReset?: () => void
  resetLabel?: string
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[BODYVERSE] ${this.props.title ?? 'Page render failed'}`, error, info.componentStack)
  }

  handleReset = () => {
    this.setState({ hasError: false })
    this.props.onReset?.()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="state-fallback state-fallback-error" role="alert">
        <div className="state-fallback-icon"><AlertTriangle size={18} /></div>
        <div className="state-fallback-copy">
          <strong>{this.props.title ?? 'Something went wrong in this section'}</strong>
          <p>{this.props.message ?? 'An unexpected simulation or display error occurred. You can retry or reset your inputs.'}</p>
        </div>
        <button type="button" className="state-fallback-action" onClick={this.handleReset}>
          <RotateCcw size={14} /> {this.props.resetLabel ?? 'Retry'}
        </button>
      </div>
    )
  }
}
