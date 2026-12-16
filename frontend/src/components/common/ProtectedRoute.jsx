import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import Spinner from './Spinner'

export default function ProtectedRoute({ allowedRoles = null, requireRoleSelected = true }) {
  const { user, role, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner label="Checking your session..." />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (requireRoleSelected && profile && !profile.role_selected && location.pathname !== '/role') {
    return <Navigate to="/role" replace />
  }

  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
