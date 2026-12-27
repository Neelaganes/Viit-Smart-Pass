import { CheckCircle2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { PERMISSIONS } from '../../auth/permissions.js'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import PermissionGate from '../../components/PermissionGate.jsx'
import RequestDetailView from '../../components/RequestDetailView.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { REQUEST_STATUSES } from '../../lib/constants.js'
import { updateRequestStatus } from '../../services/requestService.js'

export default function FacultyRequestDetailPage() {
  const { requestId } = useParams()
  const { user } = useAuth()
  const [pendingAction, setPendingAction] = useState(null) // { request, approved, callbacks }
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleConfirmDecision() {
    if (!pendingAction) return
    const { request, approved, onRequestUpdated, onError, onFeedback, clearError } = pendingAction
    setIsSubmitting(true)
    clearError()
    onFeedback(null)

    try {
      const updated = await updateRequestStatus(request.req_id, approved)
      onRequestUpdated(updated)
      setPendingAction(null)
      onFeedback({
        type: approved ? 'success' : 'rejected',
        message: approved
          ? `Request #${updated.req_id} approved and forwarded to HOD (${updated.req_status}).`
          : `Request #${updated.req_id} has been rejected (${updated.req_status}).`,
      })
    } catch (decisionError) {
      setPendingAction(null)
      onError(decisionError)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <RequestDetailView
        backLabel="Back to Section Requests"
        backTo="/faculty/requests"
        description="Inspect permission details and approve (forward to HOD) or reject."
        fallbackDeptId={user?.dept_id}
        renderActions={({ request, onRequestUpdated, onError, onFeedback, clearError }) => (
          <PermissionGate permission={PERMISSIONS.FACULTY_REVIEW_REQUEST}>
            {request.req_status === REQUEST_STATUSES.PENDING_FACULTY ? (
              <section className="dashboard-card flex flex-wrap items-center justify-between gap-4 border-warning-200 bg-warning-50/40 p-5">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Action Required · Pending Faculty Review
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Approving forwards this request to the HOD (<code>PENDING_HOD</code>). Rejecting
                    marks it <code>REJECTED</code>.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="btn-danger"
                    disabled={isSubmitting}
                    onClick={() =>
                      setPendingAction({
                        request,
                        approved: false,
                        onRequestUpdated,
                        onError,
                        onFeedback,
                        clearError,
                      })
                    }
                    type="button"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                  <button
                    className="btn-primary"
                    disabled={isSubmitting}
                    onClick={() =>
                      setPendingAction({
                        request,
                        approved: true,
                        onRequestUpdated,
                        onError,
                        onFeedback,
                        clearError,
                      })
                    }
                    type="button"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Approve & Forward to HOD</span>
                  </button>
                </div>
              </section>
            ) : (
              <section className="dashboard-card p-5 text-sm text-muted">
                This request is no longer in <code>PENDING_FACULTY</code> status (current status:{' '}
                <strong className="text-foreground">{request.req_status}</strong>). Faculty review
                actions are disabled.
              </section>
            )}
          </PermissionGate>
        )}
        requestId={requestId}
      />

      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel={pendingAction?.approved ? 'Approve & Forward' : 'Reject Request'}
        isBusy={isSubmitting}
        message={
          pendingAction?.approved
            ? `Approve Request #${pendingAction.request.req_id} and forward it to the HOD (status will change to PENDING_HOD)?`
            : `Reject Request #${pendingAction?.request?.req_id}? Its status will be updated to REJECTED.`
        }
        onCancel={() => !isSubmitting && setPendingAction(null)}
        onConfirm={handleConfirmDecision}
        open={Boolean(pendingAction)}
        title={pendingAction?.approved ? 'Confirm Faculty Approval' : 'Confirm Rejection'}
        variant={pendingAction?.approved ? 'primary' : 'danger'}
      />
    </>
  )
}
