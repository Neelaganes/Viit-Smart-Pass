export default function FormField({ id, label, hint, error, required = false, children }) {
  return (
    <div>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
          {required && <span className="ml-0.5 text-danger-600">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="form-hint">{hint}</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
