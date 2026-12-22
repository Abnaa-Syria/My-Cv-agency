import { Link } from 'react-router';
import { Card, EmptyState } from '../ui/core.jsx';

/** Shown inside the shell for any unknown address, so a broken link says so instead of silently landing on the dashboard. */
export function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        title="Page not found"
        description="The link may be wrong, or the record was removed. Use the menu, or go back to the dashboard."
        action={
          <Link to="/" className="inline-flex h-10 items-center rounded-xl bg-iris-500 px-4 text-sm font-semibold text-white hover:bg-iris-600">
            Go to dashboard
          </Link>
        }
      />
    </Card>
  );
}
