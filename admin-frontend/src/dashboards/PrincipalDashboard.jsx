import { useEffect, useState } from 'react'
import { Briefcase, CircleCheck, CircleX, Clock3, FileText, Inbox } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../services/api.js'
import { getPrincipalRequests } from '../services/principalService.js'
import DashboardCard from '../components/ui/DashboardCard.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'

const statusCards = [
  {
    key: 'total',
    label: 'Total internships',
    sublabel: 'Forwarded to Principal',
    accent: 'kpi-accent-primary',
    iconBg: 'bg-brand-50 text-brand-700',
    Icon: Briefcase,
  },
  {
    key: 'pending',
    label: 'Pending approval',
    sublabel: 'Awaiting your sign-off',
    accent: 'kpi-accent-warning',
    iconBg: 'bg-[var(--viit-warning-soft)] text-[var(--viit-warning)]',
    Icon: Clock3,
  },
  {
    key: 'approved',
    label: 'Approved',
    sublabel: 'Cleared for internship',
    accent: 'kpi-accent-success',
    iconBg: 'bg-[var(--viit-success-soft)] text-[var(--viit-success)]',
    Icon: CircleCheck,
  },
  {
    key: 'rejected',
    label: 'Rejected',
    sublabel: 'Declined requests',
    accent: 'kpi-accent-danger',
    iconBg: 'bg-[var(--viit-danger-soft)] text-[var(--viit-danger)]',
    Icon: CircleX,
  },
]

function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value || 'Not specified'
  }
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function RequestList({ title, badgeLabel, badgeClass, requests, emptyMessage, emptySubtext }) {
  return (
    <DashboardCard as="section" className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <h2 className="font-semibold text-foreground">{title}</h2>
        {badgeLabel && <span className={badgeClass}>{badgeLabel}</span>}
      </div>
      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-5 py-10 text-center sm:px-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-subtle text-muted">
            <Inbox aria-hidden="true" className="size-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">{emptyMessage}</p>
          {emptySubtext && <p className="mt-1 text-xs text-muted">{emptySubtext}</p>}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {requests.map((request) => (
            <li
              className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:px-6"
              key={request.req_id}
            >
              <div>
                <p className="font-medium text-foreground">
                  {request.student_name || `Student #${request.student_id}`}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {formatDateTime(request.from_datetime)} — {formatDateTime(request.to_datetime)}
                </p>
              </div>
              <Link
                className="text-sm font-semibold text-brand-700 hover:underline"
                to={`/principal/requests/${request.req_id}`}
              >
                View details
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}

export default function PrincipalDashboard() {
  const [requests, setRequests] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    getPrincipalRequests()
      .then((data) => {
        if (isMounted) {
          setRequests(data.filter((request) => request.req_type === 'INTERNSHIP'))
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(getApiErrorMessage(requestError, 'Unable to load internship requests.'))
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  const pendingRequests = requests.filter(
    (request) => request.req_status === 'PENDING_PRINCIPAL',
  )
  const approvedRequests = requests.filter((request) => request.req_status === 'APPROVED')
  const rejectedRequests = requests.filter((request) => request.req_status === 'REJECTED')
  const counts = {
    total: requests.length,
    pending: pendingRequests.length,
    approved: approvedRequests.length,
    rejected: rejectedRequests.length,
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="principal-dashboard-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="badge-accent">Principal</span>
            <h1
              className="mt-2.5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
              id="principal-dashboard-title"
            >
              Internship approvals
            </h1>
            <p className="mt-2 text-sm text-muted sm:text-base">
              Review pending internship requests and monitor decisions.
            </p>
          </div>
          <Link className="btn-primary-viit" to="/principal/requests">
            <FileText aria-hidden="true" className="size-4" />
            <span>View all requests</span>
          </Link>
        </div>
      </section>

      {error && (
        <DashboardCard className="p-5">
          <ErrorMessage message={error} />
        </DashboardCard>
      )}

      <section aria-label="Internship approval statistics">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statusCards.map(({ key, label, sublabel, accent, iconBg, Icon }) => (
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
                {isLoading ? '—' : counts[key]}
              </p>
              <p className="mt-1.5 text-xs text-muted">{sublabel}</p>
            </DashboardCard>
          ))}
        </div>
        {isLoading && (
          <LoadingIndicator className="mt-3" message="Loading internship statistics…" />
        )}
      </section>

      {!isLoading && !error && (
        <>
          <RequestList
            badgeClass={pendingRequests.length === 0 ? 'badge-accent' : 'badge-brand'}
            badgeLabel={pendingRequests.length === 0 ? 'Queue Clear' : `${pendingRequests.length} Pending`}
            emptyMessage="There are no pending internship requests."
            emptySubtext="HOD-forwarded internship passes will appear here automatically."
            requests={pendingRequests}
            title={`Pending requests (${pendingRequests.length})`}
          />
          <div className="grid gap-6 xl:grid-cols-2">
            <RequestList
              badgeClass="badge-approved"
              badgeLabel="Approved"
              emptyMessage="No internships have been approved."
              requests={approvedRequests.slice(0, 5)}
              title={`Approved (${approvedRequests.length})`}
            />
            <RequestList
              badgeClass="badge-rejected"
              badgeLabel="Rejected"
              emptyMessage="No internships have been rejected."
              requests={rejectedRequests.slice(0, 5)}
              title={`Rejected (${rejectedRequests.length})`}
            />
          </div>
        </>
      )}
    </div>
  )
}
