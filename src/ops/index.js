import { registerExtensions } from '../shared/extensions.jsx';
import { CandidatesActions, CandidateActions, CandidateDocumentsPanel } from './CandidateOps.jsx';
import { SubmissionPanel } from './SubmissionOps.jsx';
import { EmploymentPanel, ProcedureAction } from './EmploymentOps.jsx';
import { SubmissionsActions } from './SubmissionsActions.jsx';

/** Plugs the operational actions into the shared record pages. */
registerExtensions({ CandidatesActions, CandidateActions, CandidateDocumentsPanel, SubmissionsActions, SubmissionPanel, EmploymentPanel, ProcedureAction });
