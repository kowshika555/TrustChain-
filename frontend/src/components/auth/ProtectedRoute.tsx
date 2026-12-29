import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { StatePanel } from '../ui';
import type { UserRole } from '../../types';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: Array<Exclude<UserRole, 'guest'>>;
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <StatePanel
        kind="loading"
        title="Verifying session"
        description="Checking your authentication token with the TrustChain API."
      />
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <StatePanel
        kind="error"
        title="Access denied"
        description={`Your current role (${user.role}) does not have permission to view this page. Permissions are also enforced by the server.`}
        action={
          <Link
            to="/dashboard"
            className="inline-flex items-center rounded-xl border border-cyber-cyan/50 bg-cyber-cyan/15 px-4 py-2 text-sm font-medium text-cyber-cyan hover:bg-cyber-cyan/25"
          >
            Go to Dashboard
          </Link>
        }
      />
    );
  }

  return <>{children}</>;
}
