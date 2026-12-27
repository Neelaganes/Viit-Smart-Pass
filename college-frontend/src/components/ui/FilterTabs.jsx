export default function FilterTabs({ tabs, activeTab, onChange, ariaLabel = 'Filter options' }) {
  return (
    <div
      aria-label={ariaLabel}
      className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1 [scrollbar-width:thin] [-webkit-overflow-scrolling:touch]"
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.value === activeTab
        return (
          <button
            aria-selected={isActive}
            className={
              isActive
                ? 'shrink-0 whitespace-nowrap rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white'
                : 'shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:bg-brand-50 hover:text-foreground'
            }
            key={tab.value}
            onClick={() => onChange(tab.value)}
            role="tab"
            type="button"
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={
                  isActive
                    ? 'ml-1.5 rounded-full bg-white/20 px-1.5 py-0.5 text-xs'
                    : 'ml-1.5 rounded-full bg-surface-subtle px-1.5 py-0.5 text-xs text-muted'
                }
              >
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
