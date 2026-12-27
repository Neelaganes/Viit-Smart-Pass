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

export default function HodRequestDetailPage() {
  const { requestId } = useParams()
  const { user } = useAuth()
  const [pendingAction, setPendingAction] = useState(null) // { request, approved, callbacks }
  const [isSubmitting, setIsSubmitting] = useState(false)

  const targetIsInternship = pendingAction?.request?.req_type === 'INTERNSHIP'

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
        message: !approved
          ? `Request #${updated.req_id} has been rejected (${updated.req_status}).`
          : updated.req_status === REQUEST_STATUSES.PENDING_PRINCIPAL
            ? `Internship Request #${updated.req_id} approved and forwarded to Principal (${updated.req_status}).`
            : `Request #${updated.req_id} received final HOD approval (${updated.req_status}).`,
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
        backLabel="Back to Department Requests"
        backTo="/hod/requests"
        description="Review faculty-approved permission details and record your HOD decision."
        fallbackDeptId={user?.dept_id}
        renderActions={({ request, onRequestUpdated, onError, onFeedback, clearError }) => {
          const isInternship = request.req_type === 'INTERNSHIP'
          return (
            <PermissionGate permission={PERMISSIONS.HOD_REVIEW_REQUEST}>
              {request.req_status === REQUEST_STATUSES.PENDING_HOD ? (
                <section className="dashboard-card flex flex-wrap items-center justify-between gap-4 border-info-200 bg-info-50/40 p-5">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Action Required · Pending HOD Review
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {isInternship ? (
                        <>
                          This is an <strong>INTERNSHIP</strong> request: approving forwards it to
                          the Principal (<code>PENDING_PRINCIPAL</code>).
                        </>
                      ) : (
                        <>
                          Approving this non-internship request grants final approval (
                          <code>APPROVED</code>).
                        </>
                      )}{' '}
                      Rejecting sets status to <code>REJECTED</code>.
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
                      <span>
                        {isInternship ? 'Approve & Forward to Principal' : 'Final Approve'}
                      </span>
                    </button>
                  </div>
                </section>
              ) : (
                <section className="dashboard-card p-5 text-sm text-muted">
                  This request is no longer in <code>PENDING_HOD</code> status (current status:{' '}
                  <strong className="text-foreground">{request.req_status}</strong>). HOD review
                  actions are disabled.
                </section>
              )}
            </PermissionGate>
          )
        }}
        requestId={requestId}
      />

      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel={
          !pendingAction?.approved
            ? 'Reject Request'
            : targetIsInternship
              ? 'Approve & Forward'
              : 'Final Approve'
        }
        isBusy={isSubmitting}
        message={
          !pendingAction?.approved
            ? `Reject Request #${pendingAction?.request?.req_id}? Its status will be updated to REJECTED.`
            : targetIsInternship
              ? `Approve Internship Request #${pendingAction?.request?.req_id}? It will be forwarded to the Principal (status: PENDING_PRINCIPAL).`
              : `Approve Request #${pendingAction?.request?.req_id}? It will receive final approval (status: APPROVED).`
        }
        onCancel={() => !isSubmitting && setPendingAction(null)}
        onConfirm={handleConfirmDecision}
        open={Boolean(pendingAction)}
        title={
          !pendingAction?.approved
            ? 'Confirm HOD Rejection'
            : targetIsInternship
              ? 'Confirm Forward to Principal'
              : 'Confirm Final Approval'
        }
        variant={pendingAction?.approved ? 'primary' : 'danger'}
      />
    </>
  )
}
