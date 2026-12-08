import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Blocks navigation for users without a token.
// Optionally restrict to specific roles via props.
export default function ProtectedRoute({ children, roles }) {
  const { token, role } = useAuth();

  if (!token) {
    // Not logged in -> back to login page.
    return <Navigate to="/" replace />;
  }

  if (roles && !roles.includes(role)) {
    // Logged in but wrong role.
    return <Navigate to="/my-appointments" replace />;
  }

  return children;
}
