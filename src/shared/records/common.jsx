import { useApi } from '../hooks.js';
import { useAuth } from '../auth.jsx';
import { config } from '../../config.js';

/** Who is looking: the platform, or an agency of one type. Decides labels, filters and actions. */
/** Search box hint: passport numbers are searchable on the supply side, sponsor ID numbers on the receiving side. */
export const pipelineSearchHint = (viewer) =>
  viewer.platform ? 'Name, code, passport or sponsor ID' : viewer.supply ? 'Name, code or passport no.' : 'Name, code or sponsor ID no.';

export function useViewer() {
  const { user, can } = useAuth();
  const platform = config.scope === 'PLATFORM';
  const kind = platform ? 'PLATFORM' : user.agency?.type;
  return {
    kind,
    platform,
    supply: kind === 'SUPPLY',
    demand: kind === 'DEMAND',
    agencyId: user.agency?.id ?? null,
    canCorrect: platform && can('platform.records.correct'),
    links: config.links,
  };
}

/** Options for filter dropdowns. Agencies only for the platform; employees only for an agency. */
export function useFilterOptions(viewer, { agencyType } = {}) {
  const agencies = useApi(viewer.platform && agencyType ? '/agencies' : null, { type: agencyType, pageSize: 100 });
  const { can } = useAuth();
  // Dashboard users who worked on the web are included, so “Added by” / “Sent by” filters cover their work too.
  const employees = useApi(!viewer.platform && can('agency.employees.view') ? '/employees' : null, { pageSize: 100, operators: 'true' });
  return {
    agencies: (agencies.data?.data ?? []).map((a) => ({ value: a.id, label: a.name })),
    employees: (employees.data?.data ?? []).map((e) => ({ value: e.id, label: e.viaDashboard ? `${e.fullName} (web dashboard)` : e.fullName })),
  };
}

export const CANDIDATE_STATUS = ['AVAILABLE', 'SUBMITTED', 'RESERVED', 'SELECTED', 'HIRED', 'ARCHIVED'];
export const SUBMISSION_STATUS = ['AVAILABLE', 'RESERVED', 'SELECTED', 'HIRED', 'REJECTED', 'EXPIRED', 'RELEASED'];
export const SUBMISSION_LABEL = {
  AVAILABLE: 'Waiting',
  RESERVED: 'Reserved',
  SELECTED: 'Selected',
  HIRED: 'Hired',
  REJECTED: 'Rejected',
  EXPIRED: 'Expired',
  RELEASED: 'Released',
};
export const options = (values, labels = {}) => values.map((v) => ({ value: v, label: labels[v] ?? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ') }));
