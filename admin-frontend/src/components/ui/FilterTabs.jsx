export default function FilterTabs({ label, options, value, onChange }) {
  return (
    <div aria-label={label} className="flex flex-wrap gap-2" role="group">
      {options.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={
            value === option.value
              ? 'rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white'
              : 'rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-muted hover:bg-brand-50'
          }
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
