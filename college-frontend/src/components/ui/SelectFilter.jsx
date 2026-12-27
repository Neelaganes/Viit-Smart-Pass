export default function SelectFilter({
  id,
  label,
  value,
  onChange,
  options,
  allLabel,
  className = '',
  disabled = false,
}) {
  return (
    <div className={className}>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <select
        aria-label={label ? undefined : allLabel ?? 'Filter option'}
        className="form-input"
        disabled={disabled}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
