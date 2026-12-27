import { Search } from 'lucide-react'

export default function SearchBar({
  value,
  onChange,
  label = 'Search records',
  placeholder = 'Search…',
}) {
  return (
    <label className="flex w-full max-w-md items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-100">
      <Search aria-hidden="true" className="size-4 shrink-0 text-muted" />
      <span className="sr-only">{label}</span>
      <input
        className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type="search"
        value={value}
      />
    </label>
  )
}
