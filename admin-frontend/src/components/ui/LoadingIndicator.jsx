export default function LoadingIndicator({ message = 'Loading…', className = '' }) {
  return (
    <p className={`text-sm text-muted ${className}`.trim()} role="status">
      {message}
    </p>
  )
}
