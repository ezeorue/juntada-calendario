import { cn } from '../../utils/cn'

export function Field({ label, htmlFor, icon: Icon, error, hint, required, children, className }) {
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={htmlFor} className="field-label">
          {Icon ? <Icon className="size-3.5 text-ink-faint" aria-hidden="true" /> : null}
          {label}
          {required ? <span className="text-coral">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-coral" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs leading-relaxed text-ink-faint">{hint}</p>
      ) : null}
    </div>
  )
}

export function TextInput({ invalid, className, ...props }) {
  return <input className={cn('field-input', invalid && 'field-input-error', className)} {...props} />
}
