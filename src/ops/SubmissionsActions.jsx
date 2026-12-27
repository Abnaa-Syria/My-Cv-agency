import { Send2, UserTick } from 'iconsax-react';
import { Button } from '../shared/ui/core.jsx';
import { useOps } from './common.jsx';

/** Header of the CVs page: "Send CVs" for a supply agency, the hiring pipeline for a receiving agency. */
export function SubmissionsActions() {
  const ops = useOps();
  if (ops.submissions)
    return (
      <Button to="/submissions/new" icon={Send2}>
        Send CVs
      </Button>
    );
  if (ops.demand)
    return (
      <Button to="/hiring" variant="secondary" icon={UserTick}>
        Hiring pipeline
      </Button>
    );
  return null;
}
