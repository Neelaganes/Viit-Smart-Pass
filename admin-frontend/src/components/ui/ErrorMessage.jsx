export default function ErrorMessage({ message, className = '' }) {
  if (!message) {
    return null
  }

  return (
    <p className={`text-sm text-red-700 ${className}`.trim()} role="alert">
      {message}
    </p>
  )
}
