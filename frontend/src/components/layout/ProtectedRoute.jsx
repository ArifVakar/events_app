import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../ui/Feedback';

/**
 * Only renders its pages for the right kind of user.
 * This is just for a good UX - the real protection is on the server (every API call is checked).
 */
export default function ProtectedRoute({ role }) {
  const { user, role: currentRole, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user || currentRole !== role) {
    return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
