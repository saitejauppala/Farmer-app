import { Navigate, Route, Routes } from 'react-router-dom';

import { useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CollaborationPage from './pages/CollaborationPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminProjectAssignmentPage from './pages/AdminProjectAssignmentPage';
import RoleDashboardPage from './pages/RoleDashboardPage';

const DashboardRedirect = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'Admin') {
    return <Navigate to="/admin" replace />;
  }

  return user.teamId ? <Navigate to="/role" replace /> : <Navigate to="/collaborate" replace />;
};

const App = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route
      path="/collaborate"
      element={
        <ProtectedRoute allowedRoles={['Developer', 'Strategist', 'Analyzer', 'Presenter']}>
          <AppLayout>
            <CollaborationPage />
          </AppLayout>
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin"
      element={
        <ProtectedRoute allowedRoles={['Admin']}>
          <AppLayout>
            <AdminDashboardPage />
          </AppLayout>
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/project-assignment"
      element={
        <ProtectedRoute allowedRoles={['Admin']}>
          <AppLayout>
            <AdminProjectAssignmentPage />
          </AppLayout>
        </ProtectedRoute>
      }
    />
    <Route
      path="/role"
      element={
        <ProtectedRoute allowedRoles={['Developer', 'Strategist', 'Analyzer', 'Presenter']}>
          <AppLayout>
            <RoleDashboardPage />
          </AppLayout>
        </ProtectedRoute>
      }
    />
    <Route path="/" element={<DashboardRedirect />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
