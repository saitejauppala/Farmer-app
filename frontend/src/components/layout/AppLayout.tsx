import type { PropsWithChildren } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';

const AppLayout = ({ children }: PropsWithChildren) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isAdminOverview = location.pathname === '/admin';
  const isProjectAssignment = location.pathname === '/admin/project-assignment';
  const isRoleDashboard = location.pathname === '/role';
  const isCollaborate = location.pathname === '/collaborate';

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-6">
      <header className="mb-6 rounded-2xl border border-white/70 bg-white/85 p-4 shadow-card backdrop-blur-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slateInk">Team Performance Dashboard</h1>
            <p className="text-sm text-slate-500">
              {user?.name} | {user?.role} | UID: <span className="font-mono">{user?.userUid || 'N/A'}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {user?.role === 'Admin' ? (
              <>
                <Link to="/admin" className={`btn-secondary ${isAdminOverview ? '!bg-ocean !text-white' : ''}`}>
                  Admin Dashboard
                </Link>
                <Link
                  to="/admin/project-assignment"
                  className={`btn-secondary ${isProjectAssignment ? '!bg-ocean !text-white' : ''}`}
                >
                  Project Assignment
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/collaborate"
                  className={`btn-secondary ${isCollaborate ? '!bg-ocean !text-white' : ''}`}
                >
                  Collaborate
                </Link>
                <Link
                  to="/role"
                  className={`btn-secondary ${isRoleDashboard ? '!bg-ocean !text-white' : ''}`}
                >
                  My Dashboard
                </Link>
              </>
            )}
            <button type="button" onClick={logout} className="btn-secondary">
              Logout
            </button>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
};

export default AppLayout;
