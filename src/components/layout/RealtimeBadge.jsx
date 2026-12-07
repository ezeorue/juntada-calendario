import { LoaderCircle, Wifi, WifiOff } from 'lucide-react'
import { cn } from '../../utils/cn'

const STATES = {
  connected: {
    label: 'En vivo',
    dot: 'bg-mint',
    text: 'text-[#0b7357]',
    icon: Wifi,
  },
  connecting: {
    label: 'Conectando…',
    dot: 'bg-sun',
    text: 'text-[#8a5a05]',
    icon: LoaderCircle,
  },
  error: {
    label: 'Sin tiempo real',
    dot: 'bg-coral',
    text: 'text-[#a33249]',
    icon: WifiOff,
  },
  closed: {
    label: 'Sin tiempo real',
    dot: 'bg-coral',
    text: 'text-[#a33249]',
    icon: WifiOff,
  },
  idle: {
    label: 'Sin conexión',
    dot: 'bg-ink-faint',
    text: 'text-ink-faint',
    icon: WifiOff,
  },
}

export function RealtimeBadge({ status, className, showLabel = true }) {
  const config = STATES[status] ?? STATES.connecting
  const Icon = config.icon
  const pulse = status === 'connected' || status === 'connecting'

  return (
    <span
      className={cn('inline-flex items-center gap-1.5 text-[9px] font-bold', config.text, className)}
      title={
        status === 'connected'
          ? 'Los cambios del grupo llegan automáticamente.'
          : status === 'connecting'
            ? 'Estableciendo la conexión en tiempo real…'
            : 'Sin tiempo real: recargá para ver los últimos cambios.'
      }
    >
      {showLabel ? <Icon className={cn('size-3', status === 'connecting' && 'animate-spin')} /> : null}
      {showLabel ? null : (
        <span className={cn('size-1.5 rounded-full', config.dot, pulse && 'animate-pulse-soft')} />
      )}
      {showLabel ? (
        <>
          <span className={cn('size-1.5 rounded-full', config.dot, pulse && 'animate-pulse-soft')} />
          {config.label}
        </>
      ) : null}
    </span>
  )
}
