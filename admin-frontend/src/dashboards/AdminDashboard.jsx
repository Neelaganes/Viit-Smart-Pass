import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Building2,
  GraduationCap,
  Layers,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../services/api.js'
import { getAdminOverview } from '../services/adminService.js'
import DashboardCard from '../components/ui/DashboardCard.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'

const overviewCards = [
  {
    key: 'departments',
    label: 'Departments',
    sublabel: 'Active academic units',
    accent: 'kpi-accent-primary',
    iconBg: 'bg-brand-50 text-brand-700',
    Icon: Building2,
  },
  {
    key: 'faculty',
    label: 'Faculty members',
    sublabel: 'Registered faculty',
    accent: 'kpi-accent-primary',
    iconBg: 'bg-brand-50 text-brand-700',
    Icon: Users,
  },
  {
    key: 'hods',
    label: 'HODs',
    sublabel: 'Department heads',
    accent: 'kpi-accent-warning',
    iconBg: 'bg-[var(--viit-warning-soft)] text-[var(--viit-warning)]',
    Icon: UserCog,
  },
  {
    key: 'students',
    label: 'Students',
    sublabel: 'Enrolled pass users',
    accent: 'kpi-accent-success',
    iconBg: 'bg-[var(--viit-success-soft)] text-[var(--viit-success)]',
    Icon: GraduationCap,
  },
]

const managementModules = [
  {
    title: 'Departments',
    description: 'Manage departments and their sections.',
    to: '/admin/departments',
    Icon: Building2,
  },
  {
    title: 'Faculty',
    description: 'Manage faculty records and assigned sections.',
    to: '/admin/faculty',
    Icon: Users,
  },
  {
    title: 'HODs',
    description: 'Manage heads of department.',
    to: '/admin/hods',
    Icon: UserCheck,
  },
  {
    title: 'Students',
    description: 'Manage student records and section membership.',
    to: '/admin/students',
    Icon: GraduationCap,
  },
  {
    title: 'Section assignments',
    description: 'Assign faculty to department sections.',
    to: '/admin/sections',
    Icon: Layers,
  },
]

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    getAdminOverview()
      .then((data) => {
        if (isMounted) {
          setOverview(data)
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(getApiErrorMessage(requestError, 'Unable to load the admin overview.'))
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="space-y-8">
      <section aria-labelledby="admin-dashboard-title">
        <span className="badge-brand">Administration</span>
        <h1
          className="mt-2.5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
          id="admin-dashboard-title"
        >
          Overview
        </h1>
        <p className="mt-2 text-sm text-muted sm:text-base">
          A summary of the institute&apos;s departments, faculty, and students.
        </p>
      </section>

      <section aria-label="Institute totals">
        {error ? (
          <DashboardCard className="p-5">
            <ErrorMessage message={error} />
          </DashboardCard>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {overviewCards.map(({ key, label, sublabel, accent, iconBg, Icon }) => (
              <DashboardCard as="article" className={`p-5 sm:p-6 ${accent}`} key={key}>
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    {label}
                  </p>
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
                    <Icon aria-hidden="true" className="size-5" />
                  </div>
                </div>
                <p
                  aria-live="polite"
                  className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-foreground"
                >
                  {overview ? overview[key] : '—'}
                </p>
                <p className="mt-1.5 text-xs text-muted">{sublabel}</p>
              </DashboardCard>
            ))}
          </div>
        )}
        {!overview && !error && (
          <LoadingIndicator className="mt-3" message="Loading totals…" />
        )}
      </section>

      <section aria-labelledby="management-modules-title">
        <div className="mb-4">
          <h2
            className="text-xl font-semibold tracking-tight text-foreground"
            id="management-modules-title"
          >
            Management modules
          </h2>
          <p className="mt-1 text-sm text-muted">
            Open a module to manage institute records and assignments.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {managementModules.map(({ title, description, to, Icon }) => (
            <Link
              className="dashboard-card group flex flex-col p-5 transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              key={to}
              to={to}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground group-hover:text-brand-700">
                {title}
              </h3>
              <p className="mt-1.5 flex-1 text-sm leading-6 text-muted">{description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 border-t border-border pt-3 text-sm font-semibold text-brand-700">
                <span>Open module</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
