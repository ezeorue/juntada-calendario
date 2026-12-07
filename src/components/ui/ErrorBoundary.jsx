import { Component } from 'react'
import { RefreshCw } from 'lucide-react'
import { Logo } from './Logo'
import { Button } from './Button'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Error de interfaz:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="relative z-10 grid min-h-screen place-items-center px-5">
        <div className="surface-card w-full max-w-lg animate-rise p-8 text-center">
          <Logo className="justify-center" />
          <div className="mx-auto mt-6 grid size-14 place-items-center rounded-2xl bg-coral-soft text-coral">
            <RefreshCw className="size-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">Se nos cruzaron los cables</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            La interfaz encontró un error inesperado. Recargá la página para volver a tu calendario.
          </p>
          <Button className="mt-6" variant="accent" onClick={() => window.location.reload()}>
            Recargar
          </Button>
        </div>
      </div>
    )
  }
}
