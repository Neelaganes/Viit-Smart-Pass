import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { ROLES } from '../auth/roles.js'
import AdminDashboard from '../dashboards/AdminDashboard.jsx'
import PrincipalDashboard from '../dashboards/PrincipalDashboard.jsx'
import AuthLayout from '../layouts/AuthLayout.jsx'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import LoginPage from '../pages/LoginPage.jsx'
import DepartmentManagementPage from '../pages/DepartmentManagementPage.jsx'
import FacultyManagementPage from '../pages/FacultyManagementPage.jsx'
import PrincipalRequestDetailPage from '../pages/PrincipalRequestDetailPage.jsx'
import PrincipalRequestsPage from '../pages/PrincipalRequestsPage.jsx'
import SectionAssignmentsPage from '../pages/SectionAssignmentsPage.jsx'
import StudentManagementPage from '../pages/StudentManagementPage.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import AuthStatus from '../components/AuthStatus.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'

function PortalRedirect() {
  const { user, isLoading, authError } = useAuth()

  if (isLoading) {
    return <AuthStatus message="Checking your session…" />
  }

  if (authError) {
    return <AuthStatus isError message={authError} />
  }

  if (user?.role === ROLES.ADMIN) {
    return <Navigate to="/admin" replace />
  }

  if (user?.role === ROLES.PRINCIPAL) {
    return <Navigate to="/principal" replace />
  }

  return <Navigate to="/login" replace />
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<PortalRedirect />} />
      <Route
        path="/login"
        element={
          <AuthLayout>
            <LoginPage />
          </AuthLayout>
        }
      />
      <Route path="/login/admin" element={<Navigate to="/login" replace />} />
      <Route path="/login/principal" element={<Navigate to="/login" replace />} />
      <Route path="/admin" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route element={<DashboardLayout role={ROLES.ADMIN} section="Administration" />}>
          <Route index element={<AdminDashboard />} />
          <Route
            path="departments"
            element={<DepartmentManagementPage />}
          />
          <Route
            path="faculty"
            element={<FacultyManagementPage />}
          />
          <Route
            path="hods"
            element={<FacultyManagementPage initialRole="HOD" />}
          />
          <Route
            path="students"
            element={<StudentManagementPage />}
          />
          <Route
            path="sections"
            element={<SectionAssignmentsPage />}
          />
          <Route path="*" element={<NotFoundPage withinDashboard />} />
        </Route>
      </Route>
      <Route
        path="/principal"
        element={<ProtectedRoute allowedRoles={[ROLES.PRINCIPAL]} />}
      >
        <Route element={<DashboardLayout role={ROLES.PRINCIPAL} section="Principal" />}>
          <Route index element={<PrincipalDashboard />} />
          <Route path="requests" element={<PrincipalRequestsPage />} />
          <Route path="requests/:requestId" element={<PrincipalRequestDetailPage />} />
          <Route path="*" element={<NotFoundPage withinDashboard />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
