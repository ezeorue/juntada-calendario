import { initials, contrastText } from '../../utils/colors'
import { cn } from '../../utils/cn'

export function Avatar({ name, color = '#7C5CFF', size = 36, className, ring = false, title }) {
  const label = title ?? name ?? ''
  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        'inline-grid shrink-0 select-none place-items-center rounded-full font-bold leading-none tracking-tight shadow-chip',
        ring && 'ring-2 ring-white',
        className,
      )}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        color: contrastText(color),
        fontSize: Math.max(10, Math.round(size * 0.34)),
      }}
    >
      {initials(name)}
    </span>
  )
}
