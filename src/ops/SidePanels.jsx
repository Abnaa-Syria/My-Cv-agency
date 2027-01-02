import { SubmissionPanel } from './SubmissionOps.jsx';
import { EmploymentPanel } from './EmploymentOps.jsx';
import { TrackingPanel } from './TrackingLink.jsx';
import { useOps } from './common.jsx';

const OPEN = ['AVAILABLE', 'RESERVED', 'SELECTED', 'HIRED'];

/** CV page: the receiving agency's actions, plus the tracking link for whoever may share it. */
export function SubmissionSide({ s }) {
  const ops = useOps();
  return (
    <>
      <SubmissionPanel s={s} />
      {ops.candidates && OPEN.includes(s.status) && <TrackingPanel audience="WORKER" path={`/ops/candidates/${s.candidate.id}/tracking-link`} />}
      {ops.hiring && ['SELECTED', 'HIRED'].includes(s.status) && <TrackingPanel audience="SPONSOR" path={`/ops/incoming/${s.id}/tracking-link`} />}
    </>
  );
}

/** Employee file: arrival / guarantee actions, plus the tracking link. */
export function EmploymentSide({ e }) {
  const ops = useOps();
  return (
    <>
      <EmploymentPanel e={e} />
      {ops.candidates && <TrackingPanel audience="WORKER" path={`/ops/candidates/${e.candidate.id}/tracking-link`} />}
      {ops.hiring && <TrackingPanel audience="SPONSOR" path={`/ops/incoming/${e.submissionId}/tracking-link`} />}
    </>
  );
}

