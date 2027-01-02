import { registerExtensions } from '../shared/extensions.jsx';
import { CandidatesActions, CandidateActions, CandidateDocumentsPanel } from './CandidateOps.jsx';
import { ProcedureAction } from './EmploymentOps.jsx';
import { SubmissionsActions } from './SubmissionsActions.jsx';
import { SubmissionSide, EmploymentSide } from './SidePanels.jsx';

/** Plugs the operational actions into the shared record pages. */
registerExtensions({
  CandidatesActions,
  CandidateActions,
  CandidateDocumentsPanel,
  SubmissionsActions,
  SubmissionPanel: SubmissionSide,
  EmploymentPanel: EmploymentSide,
  ProcedureAction,
});
