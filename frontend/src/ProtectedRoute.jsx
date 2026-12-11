import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { auth } = useAuth();
  if (!auth) {
    // send to appropriate login
    if (roles?.includes('admin')) return <Navigate to="/admin/login" replace />;
    if (roles?.includes('blood_bank')) return <Navigate to="/blood-bank/login" replace />;
    if (roles?.includes('donor')) return <Navigate to="/donor/login" replace />;
    return <Navigate to="/" replace />;
  }
  if (roles && !roles.includes(auth.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
