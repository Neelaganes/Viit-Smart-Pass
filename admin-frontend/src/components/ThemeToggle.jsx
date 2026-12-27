import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext.jsx'

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme()
  const [pulseCount, setPulseCount] = useState(0)

  const handleClick = (event) => {
    setPulseCount((count) => count + 1)
    toggleTheme(event)
  }

  return (
    <button
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`theme-toggle-btn relative inline-flex h-9 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:border-border-strong hover:bg-surface-subtle active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${className}`}
      data-theme-toggle=""
      onClick={handleClick}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      type="button"
    >
      {pulseCount > 0 && (
        <span aria-hidden="true" className="theme-toggle-ripple" key={pulseCount} />
      )}
      <span
        className={`relative z-10 inline-flex items-center justify-center ${
          pulseCount > 0 ? 'theme-toggle-icon-pop' : ''
        } theme-toggle-icon`}
        key={pulseCount}
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-accent" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-primary" aria-hidden="true" />
        )}
      </span>
      <span className="relative z-10 hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  )
}
