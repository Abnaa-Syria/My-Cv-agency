/**
 * Optional pieces a dashboard plugs into the shared record pages (src/shared is identical in both
 * dashboards). The agency dashboard registers its operational actions here in main.jsx; the admin
 * dashboard registers nothing, so the slots stay empty there.
 *
 * Slots: CandidatesActions, CandidateActions({ c }), CandidateDocumentsPanel({ c }),
 *        SubmissionsActions, SubmissionPanel({ s }), EmploymentPanel({ e }), ProcedureAction({ e, p })
 */
export const extensions = {};

export function registerExtensions(slots) {
  Object.assign(extensions, slots);
}

/** Renders a slot if the dashboard registered it. */
export function Slot({ name, ...props }) {
  const Component = extensions[name];
  return Component ? <Component {...props} /> : null;
}
