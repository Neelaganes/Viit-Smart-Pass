import {
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { getRoleLabel, ROLES } from '../auth/roles.js'

const studentNavigation = [
  { label: 'Overview', to: '/student', end: true, icon: LayoutDashboard },
  { label: 'My Requests', to: '/student/requests', icon: ClipboardList },
  { label: 'New Request', to: '/student/requests/new', icon: FilePlus2 },
  { label: 'Active Permissions', to: '/student/active-permissions', icon: CheckCircle2 },
]

const navigationByRole = {
  [ROLES.STUDENT]: studentNavigation,
  [ROLES.CR]: [
    ...studentNavigation,
    { label: 'Section Permissions', to: '/student/section-permissions', icon: Users },
  ],
  [ROLES.FACULTY]: [
    { label: 'Overview', to: '/faculty', end: true, icon: LayoutDashboard },
    { label: 'Section Requests', to: '/faculty/requests', icon: ClipboardList },
    { label: 'Assign CRs', to: '/faculty/assign-cr', icon: UserCheck },
  ],
  [ROLES.HOD]: [
    { label: 'Overview', to: '/hod', end: true, icon: LayoutDashboard },
    { label: 'Pending Requests', to: '/hod/requests', icon: ClipboardList },
    { label: 'Approved Permissions', to: '/hod/approved-permissions', icon: ShieldCheck },
  ],
}

function SidebarLinks({ navigation, onNavigate }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {navigation.map(({ label, to, end, icon: Icon }) => (
        <NavLink
          className={({ isActive }) =>
            isActive ? 'sidebar-link sidebar-link-active' : 'sidebar-link'
          }
          end={end}
          key={to}
          onClick={onNavigate}
          to={to}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function DashboardSidebar({ role, user, isOpen = false, onClose }) {
  const navigation = navigationByRole[role] ?? []

  useEffect(() => {
    if (!isOpen) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return (
    <>
      {/* Desktop persistent navy sidebar (lg+) */}
      <aside className="sidebar-surface hidden lg:block lg:w-64 lg:shrink-0 lg:border-r">
        <div className="sticky top-[4.125rem] px-3.5 py-6">
          <SidebarLinks navigation={navigation} />
        </div>
      </aside>

      {/* Mobile & tablet slide-over drawer (< lg) */}
      {isOpen && (
        <div
          aria-label="Navigation menu"
          aria-modal="true"
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
        >
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/60"
            onClick={onClose}
          />
          <aside
            className="sidebar-surface relative z-50 flex h-full w-72 max-w-[82vw] flex-col border-r shadow-xl"
            id="mobile-sidebar-nav"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {user?.name ?? 'VIIT Smart Pass'}
                </p>
                <p className="truncate text-xs text-slate-300">{getRoleLabel(user?.role)}</p>
              </div>
              <button
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                onClick={onClose}
                type="button"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <SidebarLinks navigation={navigation} onNavigate={onClose} />
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
