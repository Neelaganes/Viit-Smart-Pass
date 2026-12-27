import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { PERMISSIONS } from '../auth/permissions.js'
import { COLLEGE_ROLES, getHomePathForRole, ROLES, STUDENT_ACCESS_ROLES } from '../auth/roles.js'
import AuthStatus from '../components/AuthStatus.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import FacultyDashboard from '../dashboards/FacultyDashboard.jsx'
import HodDashboard from '../dashboards/HodDashboard.jsx'
import StudentDashboard from '../dashboards/StudentDashboard.jsx'
import AuthLayout from '../layouts/AuthLayout.jsx'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import AssignCrPage from '../pages/faculty/AssignCrPage.jsx'
import FacultyRequestDetailPage from '../pages/faculty/FacultyRequestDetailPage.jsx'
import FacultyRequestsPage from '../pages/faculty/FacultyRequestsPage.jsx'
import HodApprovedPermissionsPage from '../pages/hod/HodApprovedPermissionsPage.jsx'
import HodRequestDetailPage from '../pages/hod/HodRequestDetailPage.jsx'
import HodRequestsPage from '../pages/hod/HodRequestsPage.jsx'
import LoginPage from '../pages/LoginPage.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import ActivePermissionsPage from '../pages/student/ActivePermissionsPage.jsx'
import CreateRequestPage from '../pages/student/CreateRequestPage.jsx'
import CrSectionPermissionsPage from '../pages/student/CrSectionPermissionsPage.jsx'
import StudentRequestDetailPage from '../pages/student/StudentRequestDetailPage.jsx'
import StudentRequestsPage from '../pages/student/StudentRequestsPage.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'

function PortalRedirect() {
  const { user, isLoading, authError, restoreSession, signOut } = useAuth()

  if (isLoading) {
    return <AuthStatus message="Checking your session…" />
  }

  if (authError) {
    return <AuthStatus isError message={authError} onRetry={restoreSession} onSignOut={signOut} />
  }

  if (user?.role) {
    return <Navigate to={getHomePathForRole(user.role)} replace />
  }

  return <Navigate to="/login" replace />
}

function PublicAuthRoute({ children }) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <AuthStatus message="Checking your session…" />
  }

  if (user?.role) {
    return <Navigate to={getHomePathForRole(user.role)} replace />
  }

  return <AuthLayout>{children}</AuthLayout>
}

function RoleRequestRedirect() {
  const { requestId } = useParams()
  const { user } = useAuth()
  const basePath = getHomePathForRole(user?.role)
  return <Navigate to={`${basePath}/requests/${encodeURIComponent(requestId ?? '')}`} replace />
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<PortalRedirect />} />

      {/* Public Authentication Route */}
      <Route
        path="/login"
        element={
          <PublicAuthRoute>
            <LoginPage />
          </PublicAuthRoute>
        }
      />
      <Route path="/login/student" element={<Navigate to="/login" replace />} />
      <Route path="/login/cr" element={<Navigate to="/login" replace />} />
      <Route path="/login/faculty" element={<Navigate to="/login" replace />} />
      <Route path="/login/hod" element={<Navigate to="/login" replace />} />

      {/* Student & CR Routes */}
      <Route path="/student" element={<ProtectedRoute allowedRoles={STUDENT_ACCESS_ROLES} />}>
        <Route element={<DashboardLayout section="Student Portal" />}>
          <Route index element={<StudentDashboard />} />
          <Route
            element={
              <ProtectedRoute
                allowedRoles={STUDENT_ACCESS_ROLES}
                permission={PERMISSIONS.STUDENT_VIEW_OWN_REQUESTS}
                withinDashboard
              />
            }
          >
            <Route path="requests" element={<StudentRequestsPage />} />
            <Route path="requests/:requestId" element={<StudentRequestDetailPage />} />
          </Route>
          <Route
            element={
              <ProtectedRoute
                allowedRoles={STUDENT_ACCESS_ROLES}
                permission={PERMISSIONS.STUDENT_CREATE_REQUEST}
                withinDashboard
              />
            }
          >
            <Route path="requests/new" element={<CreateRequestPage />} />
          </Route>
          <Route
            element={
              <ProtectedRoute
                allowedRoles={STUDENT_ACCESS_ROLES}
                permission={PERMISSIONS.STUDENT_VIEW_ACTIVE_PERMISSIONS}
                withinDashboard
              />
            }
          >
            <Route path="active-permissions" element={<ActivePermissionsPage />} />
          </Route>
          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.CR]}
                permission={PERMISSIONS.CR_VIEW_SECTION_PERMISSIONS}
                withinDashboard
              />
            }
          >
            <Route path="section-permissions" element={<CrSectionPermissionsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage withinDashboard />} />
        </Route>
      </Route>

      {/* Faculty Routes */}
      <Route path="/faculty" element={<ProtectedRoute allowedRoles={[ROLES.FACULTY]} />}>
        <Route element={<DashboardLayout section="Faculty Portal" />}>
          <Route index element={<FacultyDashboard />} />
          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.FACULTY]}
                permission={PERMISSIONS.FACULTY_VIEW_REQUESTS}
                withinDashboard
              />
            }
          >
            <Route path="requests" element={<FacultyRequestsPage />} />
            <Route path="requests/:requestId" element={<FacultyRequestDetailPage />} />
          </Route>
          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.FACULTY]}
                permission={PERMISSIONS.FACULTY_ASSIGN_CR}
                withinDashboard
              />
            }
          >
            <Route path="assign-cr" element={<AssignCrPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage withinDashboard />} />
        </Route>
      </Route>

      {/* HOD Routes */}
      <Route path="/hod" element={<ProtectedRoute allowedRoles={[ROLES.HOD]} />}>
        <Route element={<DashboardLayout section="HOD Portal" />}>
          <Route index element={<HodDashboard />} />
          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.HOD]}
                permission={PERMISSIONS.HOD_VIEW_REQUESTS}
                withinDashboard
              />
            }
          >
            <Route path="requests" element={<HodRequestsPage />} />
            <Route path="requests/:requestId" element={<HodRequestDetailPage />} />
          </Route>
          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.HOD]}
                permission={PERMISSIONS.HOD_VIEW_APPROVED_PERMISSIONS}
                withinDashboard
              />
            }
          >
            <Route path="approved-permissions" element={<HodApprovedPermissionsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage withinDashboard />} />
        </Route>
      </Route>

      {/* Shared deep link redirecting to the caller's authorized request detail view */}
      <Route element={<ProtectedRoute allowedRoles={COLLEGE_ROLES} />}>
        <Route path="/requests/:requestId" element={<RoleRequestRedirect />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
