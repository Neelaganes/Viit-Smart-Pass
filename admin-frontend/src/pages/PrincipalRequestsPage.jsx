import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../services/api.js'
import { getPrincipalRequests } from '../services/principalService.js'
import DataTable from '../components/ui/DataTable.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import FilterTabs from '../components/ui/FilterTabs.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import SearchBar from '../components/ui/SearchBar.jsx'

const filters = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING_PRINCIPAL', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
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

export default function PrincipalRequestsPage() {
  const [requests, setRequests] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    let isMounted = true

    getPrincipalRequests()
      .then((data) => {
        if (isMounted) {
          setRequests(data)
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

  const query = searchQuery.trim().toLowerCase()
  const filteredRequests = requests.filter((request) => {
    const matchesStatus = filter === 'ALL' || request.req_status === filter
    const searchableText = [
      request.student_id,
      request.student_name,
      request.dept_name,
      request.department_name,
      request.section,
      request.req_status,
      request.req_id,
    ]
      .join(' ')
      .toLowerCase()

    return matchesStatus && searchableText.includes(query)
  })
  const visibleRequests = filteredRequests.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand-700">Principal</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          Internship requests
        </h1>
        <p className="mt-2 text-sm text-muted">
          Review the student, department, section, and internship period for each request.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs
          label="Filter requests by status"
          onChange={(value) => {
            setFilter(value)
            setCurrentPage(1)
          }}
          options={filters}
          value={filter}
        />
        <SearchBar
          label="Search internship requests"
          onChange={(value) => {
            setSearchQuery(value)
            setCurrentPage(1)
          }}
          placeholder="Search by student, department, or status"
          value={searchQuery}
        />
      </div>

      <ErrorMessage className="dashboard-card p-4" message={error} />

      <section aria-label="Internship request list" className="dashboard-card overflow-hidden">
        {isLoading ? (
          <LoadingIndicator className="p-6" message="Loading requests…" />
        ) : filteredRequests.length === 0 ? (
          <p className="p-6 text-sm text-muted">
            {searchQuery ? 'No requests match your search.' : 'No requests found for this status.'}
          </p>
        ) : (
          <>
            <DataTable ariaLabel="Internship request list" className="min-w-[900px]">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold" scope="col">Student</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Department / section</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Internship duration</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Status</th>
                  <th className="px-5 py-3 text-right font-semibold" scope="col">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleRequests.map((request) => (
                  <tr key={request.req_id}>
                    <th className="px-5 py-4 font-medium text-foreground" scope="row">
                      {request.student_name || `Student #${request.student_id}`}
                    </th>
                    <td className="px-5 py-4 text-muted">
                      {request.dept_name || request.department_name || 'Open details'}
                      {' / '}
                      {request.section || '—'}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {formatDateTime(request.from_datetime)}
                      <br />
                      {formatDateTime(request.to_datetime)}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {request.req_status.replaceAll('_', ' ')}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        className="font-semibold text-brand-700 hover:underline"
                        to={`/principal/requests/${request.req_id}`}
                      >
                        View request
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              pageSize={pageSize}
              totalItems={filteredRequests.length}
            />
          </>
        )}
      </section>
    </div>
  )
}
