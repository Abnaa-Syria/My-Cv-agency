import { Gallery } from 'iconsax-react';
import { useApi, useAuthedImage } from '../shared/hooks.js';
import { fmtDate, humanize } from '../shared/format.js';
import { Card, CardHeader, DetailList, ErrorState, PageHeader, Skeleton, StatusBadge } from '../shared/ui/core.jsx';
import { UsersTable, RolesGrid } from '../shared/pages/UsersAndRoles.jsx';
import { EmployeesTable } from '../shared/pages/Employees.jsx';
import { useAuth } from '../shared/auth.jsx';

export function EmployeesPage() {
  const { user, can } = useAuth();
  const appRole = user.agency?.type === 'SUPPLY' ? 'supply' : 'receiving';
  return (
    <>
      <PageHeader title="App employees" description={`People who use the MyCV mobile app for your agency. They all get the ${appRole} agency app role.`} />
      <EmployeesTable basePath="/employees" linkTo={(e) => `/employees/${e.id}`} newPath="/employees/new" canManage={can('agency.employees.manage')} />
    </>
  );
}

export function UsersPage() {
  return (
    <>
      <PageHeader title="Dashboard users" description="People from your agency who use this dashboard. Their role decides what they can see and do." />
      <UsersTable basePath="/users" rolesPath="/roles" linkTo={(u) => `/users/${u.id}`} newPath="/users/new" noun="user" emptyText="Add a colleague to share the work." />
    </>
  );
}

export function RolesPage() {
  return (
    <>
      <PageHeader title="Roles & permissions" description="Roles for this dashboard. Built-in roles can’t be changed; create your own for specific jobs." />
      <RolesGrid basePath="/roles" linkTo={(r) => `/roles/${r.id}`} newPath="/roles/new" />
    </>
  );
}

const POLICY_LABEL = {
  ANY_EMPLOYEE: 'Any employee can select or reject',
  RESERVER_ONLY: 'Only the employee who reserved the CV',
};

/** Read-only: the Super Admin edits agency details. */
export function AgencyProfilePage() {
  const { data: a, isLoading, error, refetch } = useApi('/profile');
  const logo = useAuthedImage(a?.hasLogo ? '/profile/logo' : null);
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader title="Agency profile" description="Your agency’s details on MyCV. To change them, contact the MyCV team." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title={a?.name ?? 'Agency'} description={a?.reference} action={a && <StatusBadge status={a.status} />} />
          <div className="p-5">
            {isLoading ? (
              <Skeleton className="h-48" />
            ) : (
              <DetailList
                items={[
                  { label: 'Agency type', value: a.type === 'SUPPLY' ? 'Supply agency (sends CVs)' : 'Receiving agency (receives CVs)' },
                  { label: 'Country', value: a.country?.nameEn },
                  { label: 'City', value: a.city },
                  { label: 'Business email', value: a.businessEmail },
                  { label: 'Business phone', value: a.businessPhone },
                  { label: 'On MyCV since', value: fmtDate(a.createdAt) },
                  { label: 'Receiving CVs', value: a.isEligibleToReceive ? 'Yes' : 'Paused by MyCV', hidden: a.type !== 'DEMAND' },
                  { label: 'Who can decide on a CV', value: POLICY_LABEL[a.decisionPolicy] ?? humanize(a.decisionPolicy), hidden: a.type !== 'DEMAND' },
                ]}
              />
            )}
          </div>
        </Card>
        <Card className="h-fit">
          <CardHeader title="CV logo" description={a?.type === 'SUPPLY' ? 'Printed on the CVs your team generates.' : 'Shown with your agency on MyCV.'} />
          <div className="p-5">
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-line bg-canvas">
              {logo ? <img src={logo} alt={`${a.name} logo`} className="max-h-28 max-w-[80%] object-contain" /> : <Gallery size={40} color="#9A9DB3" variant="Bulk" />}
            </div>
            <p className="mt-3 text-xs text-muted">{a?.hasLogo ? 'To change the logo, contact the MyCV team.' : 'No logo yet. Send it to the MyCV team to add it.'}</p>
          </div>
        </Card>
      </div>
    </>
  );
}
