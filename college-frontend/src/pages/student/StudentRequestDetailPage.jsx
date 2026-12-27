import { useParams } from 'react-router-dom'
import RequestDetailView from '../../components/RequestDetailView.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'

export default function StudentRequestDetailPage() {
  const { requestId } = useParams()
  const { user } = useAuth()

  return (
    <RequestDetailView
      backLabel="Back to My Requests"
      backTo="/student/requests"
      description="Detailed approval stage tracking and decision history."
      fallbackDeptId={user?.dept_id}
      requestId={requestId}
    />
  )
}
