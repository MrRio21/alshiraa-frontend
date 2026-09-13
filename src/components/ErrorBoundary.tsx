import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { t } from '@/i18n/t'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Without this, any uncaught render error unmounts the whole React tree and
 * leaves a blank white page with no clue what went wrong. This catches that
 * and shows a recoverable, informative screen instead.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error:', error, info.componentStack)
  }

  handleReset = () => {
    this.setState({ error: null })
    window.location.href = '/'
  }

  render() {
    if (this.state.error) {
      return (
        <div
          className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f0f4f8] px-6"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100">
            <AlertTriangle className="h-8 w-8 text-red-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{t('حدث خطأ غير متوقع في هذه الصفحة')}</h1>
          <p className="max-w-md text-center text-slate-600 text-sm">
            
            {t('يرجى المحاولة مرة أخرى أو العودة للرئيسية. إذا استمرت المشكلة يرجى التواصل مع الدعم الفني.')}
          </p>
          <pre className="max-w-lg overflow-x-auto rounded-lg bg-slate-900/5 p-3 text-xs text-slate-500" dir="ltr">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={this.handleReset}
            className="btn-primary"
          >
            <RotateCcw className="w-4 h-4" />
            
            {t('العودة للرئيسية')}
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
