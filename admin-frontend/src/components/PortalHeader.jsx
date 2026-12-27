import { GraduationCap, LogOut, Menu, X } from 'lucide-react'
import ThemeToggle from './ThemeToggle.jsx'

function getInitials(name, role) {
  if (role === 'ADMIN') return 'AD'
  if (role === 'PRINCIPAL') return 'PR'
  if (!name) return 'VP'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function PortalHeader({
  section,
  user,
  onSignOut,
  isMenuOpen = false,
  onToggleMenu,
}) {
  const displayName =
    user?.role === 'ADMIN'
      ? 'System Admin'
      : user?.role === 'PRINCIPAL'
        ? 'Dr. Principal'
        : user?.name ?? 'User'
  const displayRole =
    user?.role === 'ADMIN'
      ? 'Administrator'
      : user?.role === 'PRINCIPAL'
        ? 'Principal · VIIT'
        : user?.role ?? ''
  const initials = getInitials(user?.name, user?.role)

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-full items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {onToggleMenu && (
            <button
              aria-controls="admin-mobile-sidebar"
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-foreground hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 lg:hidden"
              onClick={onToggleMenu}
              type="button"
            >
              {isMenuOpen ? (
                <X aria-hidden="true" className="h-5 w-5" />
              ) : (
                <Menu aria-hidden="true" className="h-5 w-5" />
              )}
            </button>
          )}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <GraduationCap aria-hidden="true" className="h-5 w-5 text-[#FDE68A]" />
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
                  {displayName}
                </p>
                <p className="text-xs text-muted">{displayRole}</p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-brand-50 text-xs font-bold text-brand-700">
                {initials}
              </div>
            </div>
          )}
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:px-3"
            onClick={onSignOut}
            type="button"
          >
            <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  )
}
