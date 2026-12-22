import { Navigate, useLocation } from 'react-router';
import { useAuth } from './auth.jsx';
import { ForcePasswordChangePage } from './pages/AuthPages.jsx';
import { Spinner, EmptyState } from './ui/core.jsx';
import { Lock1 } from 'iconsax-react';

/** Signed-in gate; a temporary password must be changed before anything else. */
export function RequireAuth({ children }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center text-iris-500">
        <Spinner className="size-8" />
      </div>
    );
  }
  if (status !== 'signedIn') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword) return <ForcePasswordChangePage />;
  return children;
}

/** Page-level permission gate (the API enforces the same rule). */
export function RequirePermission({ permission, children }) {
  const { can } = useAuth();
  if (permission && !can(permission)) {
    return <EmptyState icon={Lock1} title="You don’t have access to this page" description="Ask an administrator if you need it." />;
  }
  return children;
}
