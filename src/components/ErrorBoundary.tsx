import { Component, type ReactNode } from 'react'
import { AppError } from '../lib/errors'

/** Last line of defence: a render crash shows a real message instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode; fallback: (e: AppError, reset: () => void) => ReactNode }, { error: AppError | null }> {
  state = { error: null as AppError | null }

  static getDerivedStateFromError(e: unknown) {
    return { error: new AppError('APP-001', e instanceof Error ? `${e.name}: ${e.message}` : String(e)) }
  }

  componentDidCatch(e: unknown, info: { componentStack?: string | null }) {
    console.error('[APP-001] render crash', e, info.componentStack)
  }

  render() {
    return this.state.error ? this.props.fallback(this.state.error, () => this.setState({ error: null })) : this.props.children
  }
}
