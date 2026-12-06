import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="py-24 text-center text-fg2">Loading…</div>;
  return user ? children : <Navigate to="/login" state={{ from: loc.pathname }} replace />;
}
