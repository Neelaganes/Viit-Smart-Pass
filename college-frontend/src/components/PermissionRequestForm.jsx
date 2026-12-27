import { Clock, Info, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { REQUEST_TYPES } from '../lib/constants.js'
import { formatDuration, toTimezoneIsoString } from '../lib/formatters.js'
import DateTimePicker from './ui/DateTimePicker.jsx'
import ErrorMessage from './ui/ErrorMessage.jsx'
import FormField from './ui/FormField.jsx'

const MAX_REASON_LENGTH = 1000

const DEFAULT_VALUES = {
  req_type: 'PERSONAL_LEAVE',
  from_datetime: '',
  to_datetime: '',
  reason: '',
}

export default function PermissionRequestForm({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitError = '',
  onClearError,
  submitLabel = 'Submit Request',
}) {
  const [form, setForm] = useState({ ...DEFAULT_VALUES, ...initialValues })
  const [fieldErrors, setFieldErrors] = useState({})

  const selectedType = useMemo(
    () => REQUEST_TYPES.find((item) => item.value === form.req_type),
    [form.req_type],
  )

  const durationPreview = useMemo(() => {
    if (!form.from_datetime || !form.to_datetime) return null
    const start = new Date(form.from_datetime).getTime()
    const end = new Date(form.to_datetime).getTime()
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null
    return formatDuration(form.from_datetime, form.to_datetime)
  }, [form.from_datetime, form.to_datetime])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
    onClearError?.()
  }

  function validate() {
    const errors = {}
    const validTypes = new Set(REQUEST_TYPES.map((t) => t.value))

    if (!validTypes.has(form.req_type)) {
      errors.req_type = 'Please select a valid permission type.'
    }
    if (!form.from_datetime) {
      errors.from_datetime = 'Start date and time are required.'
    }
    if (!form.to_datetime) {
      errors.to_datetime = 'End date and time are required.'
    }
    if (form.from_datetime && form.to_datetime) {
      const start = new Date(form.from_datetime)
      const end = new Date(form.to_datetime)
      if (Number.isNaN(start.getTime())) {
        errors.from_datetime = 'Enter a valid start date and time.'
      }
      if (Number.isNaN(end.getTime())) {
        errors.to_datetime = 'Enter a valid end date and time.'
      }
      if (
        !Number.isNaN(start.getTime()) &&
        form.req_type !== 'HEALTH_LEAVE' &&
        start.getTime() < Date.now() - 5 * 60_000
      ) {
        errors.from_datetime =
          'Start date and time cannot be in the past (only Health Leave may be retroactive).'
      }
      if (
        !Number.isNaN(start.getTime()) &&
        !Number.isNaN(end.getTime()) &&
        end.getTime() <= start.getTime()
      ) {
        errors.to_datetime = 'End date and time must be later than the start date and time.'
      }
    }
    if (form.reason && form.reason.trim().length > MAX_REASON_LENGTH) {
      errors.reason = `Reason must not exceed ${MAX_REASON_LENGTH} characters.`
    }
    return errors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    onClearError?.()

    const errors = validate()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    await onSubmit?.({
      req_type: form.req_type,
      from_datetime: toTimezoneIsoString(form.from_datetime),
      to_datetime: toTimezoneIsoString(form.to_datetime),
      reason: form.reason.trim() || undefined,
    })
  }

  return (
    <form className="dashboard-card max-w-2xl space-y-5 p-6 sm:p-8" noValidate onSubmit={handleSubmit}>
      {submitError && <ErrorMessage message={submitError} />}

      <FormField
        error={fieldErrors.req_type}
        hint={selectedType?.description}
        id="req_type"
        label="Permission Type"
        required
      >
        <select
          className="form-input"
          disabled={isSubmitting}
          id="req_type"
          name="req_type"
          onChange={handleChange}
          value={form.req_type}
        >
          {REQUEST_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <DateTimePicker
          disabled={isSubmitting}
          error={fieldErrors.from_datetime}
          hint={
            form.req_type === 'HEALTH_LEAVE'
              ? 'Past start dates are allowed for Health Leave.'
              : 'Must be now or a future date and time.'
          }
          id="from_datetime"
          label="Start Date & Time"
          name="from_datetime"
          onChange={handleChange}
          required
          value={form.from_datetime}
        />

        <DateTimePicker
          disabled={isSubmitting}
          error={fieldErrors.to_datetime}
          id="to_datetime"
          label="End Date & Time"
          min={form.from_datetime || undefined}
          name="to_datetime"
          onChange={handleChange}
          required
          value={form.to_datetime}
        />
      </div>

      {durationPreview && (
        <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          <Clock className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
          <span>
            Requested duration: <strong className="font-semibold">{durationPreview}</strong>
          </span>
        </div>
      )}

      <FormField
        error={fieldErrors.reason}
        hint={`${form.reason.length}/${MAX_REASON_LENGTH} characters`}
        id="reason"
        label="Reason / Request Details"
      >
        <textarea
          className="form-input min-h-[104px] resize-y"
          disabled={isSubmitting}
          id="reason"
          maxLength={MAX_REASON_LENGTH}
          name="reason"
          onChange={handleChange}
          placeholder="Briefly explain the purpose or details of your permission request…"
          rows={4}
          value={form.reason}
        />
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-xs text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-700" aria-hidden="true" />
        <p>
          {form.req_type === 'INTERNSHIP'
            ? 'Internship requests follow a 3-stage approval workflow: Faculty → HOD → Principal.'
            : 'This request follows a 2-stage approval workflow: Faculty → HOD.'}{' '}
          Your request starts in <strong>Pending Faculty</strong> status.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        {onCancel && (
          <button
            className="btn-secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        )}
        <button className="btn-primary" disabled={isSubmitting} type="submit">
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{isSubmitting ? 'Submitting…' : submitLabel}</span>
        </button>
      </div>
    </form>
  )
}
