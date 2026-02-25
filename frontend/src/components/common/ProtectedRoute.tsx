import type { PropsWithChildren } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../types';

interface ProtectedRouteProps extends PropsWithChildren {
  allowedRoles?: Role[];
}

const ProtectedRoute = ({ allowedRoles, children }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'Admin') {
      return <Navigate to="/admin" replace />;
    }

    return <Navigate to={user.teamId ? '/role' : '/collaborate'} replace />;
  }

  if (user.role !== 'Admin' && !user.teamId && location.pathname === '/role') {
    return <Navigate to="/collaborate" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
