import FormField from './FormField.jsx'

export default function DateTimePicker({
  id,
  name,
  label,
  value,
  onChange,
  min,
  max,
  hint,
  error,
  required = false,
  disabled = false,
}) {
  return (
    <FormField error={error} hint={hint} id={id} label={label} required={required}>
      <input
        className="form-input"
        disabled={disabled}
        id={id}
        max={max}
        min={min}
        name={name ?? id}
        onChange={onChange}
        required={required}
        type="datetime-local"
        value={value}
      />
    </FormField>
  )
}
