import { useEffect } from 'react'
import {
  Briefcase,
  Building2,
  GraduationCap,
  Layers,
  LayoutGrid,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { ROLES } from '../auth/roles.js'

const navigationByRole = {
  [ROLES.ADMIN]: [
    { label: 'Overview', to: '/admin', end: true, Icon: LayoutGrid },
    { label: 'Departments', to: '/admin/departments', Icon: Building2 },
    { label: 'Faculty', to: '/admin/faculty', Icon: Users },
    { label: 'HODs', to: '/admin/hods', Icon: UserCog },
    { label: 'Students', to: '/admin/students', Icon: GraduationCap },
    { label: 'Section assignments', to: '/admin/sections', Icon: Layers },
  ],
  [ROLES.PRINCIPAL]: [
    { label: 'Overview', to: '/principal', end: true, Icon: LayoutGrid },
    { label: 'Internship requests', to: '/principal/requests', Icon: Briefcase },
  ],
}

function SidebarLinks({ navigation, onNavigate }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {navigation.map(({ label, to, end, Icon }) => (
        <NavLink
          className={({ isActive }) =>
            isActive ? 'sidebar-link sidebar-link-active' : 'sidebar-link'
          }
          end={end}
          key={to}
          onClick={onNavigate}
          to={to}
        >
          <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function DashboardSidebar({ role, isOpen = false, onClose }) {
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
      <aside className="sidebar-surface hidden lg:block lg:w-64 lg:shrink-0 lg:border-r">
        <div className="sticky top-[4.125rem] px-3.5 py-6">
          <SidebarLinks navigation={navigation} />
        </div>
      </aside>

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
            id="admin-mobile-sidebar"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
              <p className="truncate text-sm font-semibold text-white">VIIT Smart Pass</p>
              <button
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                onClick={onClose}
                type="button"
              >
                <X aria-hidden="true" className="h-4 w-4" />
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
