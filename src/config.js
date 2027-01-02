import { Home2, People, ProfileCircle, ShieldTick, Chart2, Building, Profile2User, Send2, UserTick, Activity, TaskSquare } from 'iconsax-react';

/** Everything that differs between the two dashboards lives here; src/shared is identical in both. */
export const config = {
  appLabel: 'Agency dashboard',
  scope: 'AGENCY',
  apiBase: '/api/v1/dashboard/agency',
  authBase: '/api/v1/dashboard/auth',
  storagePrefix: 'mycv.agency',
  wrongScopeMessage: 'This is a MyCV platform account. Use the admin dashboard instead.',
  loginHeadline: 'Your agency’s work, in one place.',
  loginSubline: 'Do your recruitment work, manage your team and follow every CV.',
  /** Public page where workers and sponsors track an application (see pages/TrackPage.jsx). */
  trackingPath: '/track',
  /** Routes of record pages, used by the shared record components to link to each other. */
  links: {
    candidate: (id) => `/candidates/${id}`,
    submission: (id) => `/submissions/${id}`,
    employment: (id) => `/employments/${id}`,
    agency: () => '/agency',
    employee: (_agencyId, id) => `/employees/${id}`,
    dashboardUser: (_agencyId, id) => `/users/${id}`,
  },
  nav: [
    {
      label: 'Overview',
      items: [
        { to: '/', end: true, label: 'Dashboard', icon: Home2, permission: 'agency.dashboard.view' },
        { to: '/reports', label: 'Team report', icon: Chart2, permission: 'agency.reports.view' },
      ],
    },
    {
      label: 'Recruitment',
      items: [
        { to: '/candidates', label: 'Candidates', icon: Profile2User, permission: 'agency.records.view', agencyType: 'SUPPLY' },
        { to: '/submissions', label: 'Submitted CVs', icon: Send2, permission: 'agency.records.view', agencyType: 'SUPPLY' },
        { to: '/submissions', label: 'Received CVs', icon: Send2, permission: 'agency.records.view', agencyType: 'DEMAND' },
        { to: '/hiring', label: 'Hiring pipeline', icon: TaskSquare, permission: 'agency.records.view', agencyType: 'DEMAND' },
        { to: '/employments', label: 'Hirings', icon: UserTick, permission: 'agency.records.view' },
        { to: '/activity', label: 'Activity', icon: Activity, permission: 'agency.records.view' },
      ],
    },
    {
      label: 'Team',
      items: [
        { to: '/employees', label: 'App employees', icon: People, permission: 'agency.employees.view' },
        { to: '/users', label: 'Dashboard users', icon: ProfileCircle, permission: 'agency.dashboard_users.manage' },
        { to: '/roles', label: 'Roles & permissions', icon: ShieldTick, permission: 'agency.roles.manage' },
      ],
    },
    { label: 'Agency', items: [{ to: '/agency', label: 'Agency profile', icon: Building, permission: 'agency.profile.view' }] },
  ],
};
