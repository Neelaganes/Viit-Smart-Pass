import { GraduationCap, LogOut, Menu, X } from 'lucide-react'
import { getRoleLabel } from '../auth/roles.js'
import { getInitials } from '../lib/formatters.js'
import ThemeToggle from './ThemeToggle.jsx'

export default function PortalHeader({
  section,
  user,
  onSignOut,
  isMenuOpen = false,
  onToggleMenu,
}) {
  const initials = getInitials(user?.name, 'VP')

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-full items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {onToggleMenu && (
            <button
              aria-controls="mobile-sidebar-nav"
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-foreground hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 lg:hidden"
              onClick={onToggleMenu}
              type="button"
            >
              {isMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          )}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <GraduationCap className="h-5 w-5 text-[#FDE68A]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight text-foreground sm:text-base">
              VIIT Smart Pass
            </p>
            <p className="truncate text-xs text-muted">{section} · Vignan&apos;s IIT</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle />
          {user && (
            <div className="hidden items-center gap-2.5 border-l border-border pl-3 sm:flex">
              <div className="text-right">
                <p className="max-w-[160px] truncate text-sm font-semibold leading-tight text-foreground">
                  {user.name}
                </p>
                <p className="text-xs text-muted">{getRoleLabel(user.role)}</p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-brand-50 text-xs font-bold text-brand-700">
                {initials}
              </div>
            </div>
          )}
          <button
            className="btn-secondary h-9 px-2.5 py-0 text-xs sm:px-3"
            onClick={onSignOut}
            type="button"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  )
}
