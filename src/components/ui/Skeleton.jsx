export function Skeleton({ className = '', ...props }) {
  return <div className={`animate-pulse rounded-xl bg-line/70 ${className}`} {...props} />
}
