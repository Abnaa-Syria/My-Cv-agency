import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Add, Edit2, Key, UserRemove, UserTick, People, Mobile } from 'iconsax-react';
import { api } from '../api.js';
import { useApi, useAction, useListParams } from '../hooks.js';
import { fmtDate, fmtDateTime, fmtNumber, fmtRelative } from '../format.js';
import { Badge, Button, Card, DetailList, EmptyState, ErrorState, Identity, StatCard, StatusBadge, Tabs } from '../ui/core.jsx';
import { Input, SearchInput, FilterSelect, useForm } from '../ui/form.jsx';
import { useConfirm } from '../ui/overlay.jsx';
import { DataTable, Pagination, Toolbar } from '../ui/table.jsx';
import { AuthedAvatar, BackLink, DetailHeader, PageSkeleton, Section } from '../ui/detail.jsx';
import { useTempPassword } from './UsersAndRoles.jsx';
import { CandidatesTable } from '../records/Candidates.jsx';
import { SubmissionsTable } from '../records/Submissions.jsx';
import { ActivityFeed } from '../records/Activity.jsx';

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING_ACTIVATION', label: 'Pending activation' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

/**
 * Mobile-app employees of one agency. Used by the agency dashboard (/employees) and by the
 * Super Admin inside an agency (/agencies/:id/employees).
 */
export function EmployeesTable({ basePath, linkTo, newPath, canManage, urlState = true }) {
  const navigate = useNavigate();
  const [urlParams, setUrl] = useListParams();
  const [local, setLocal] = useState({ page: 1, pageSize: 20 });
  const params = urlState ? urlParams : local;
  const update = urlState ? setUrl : (p) => setLocal((s) => ({ ...s, ...p, page: p.page ?? 1 }));
  const list = useApi(basePath, { page: params.page, pageSize: params.pageSize, search: params.search, status: params.status });
  const filtered = params.search || params.status;

  return (
    <Card className="overflow-hidden">
      <Toolbar
        actions={
          manageable && (
            <Button icon={Add} onClick={() => navigate(newPath)}>
              Add employee
            </Button>
          )
        }
      >
        <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Name, email or username" />
        <FilterSelect label="Status" value={params.status} onChange={(status) => update({ status })} options={STATUS_OPTIONS} />
      </Toolbar>
      <DataTable
        columns={[
          { key: 'name', header: 'Employee', render: (e) => <Identity name={e.fullName} sub={e.username ? `@${e.username} · ${e.email}` : e.email} /> },
          { key: 'phone', header: 'Phone', render: (e) => e.phone ?? <span className="text-subtle">—</span> },
          {
            key: 'status',
            header: 'Status',
            render: (e) => (
              <span className="inline-flex flex-wrap gap-1.5">
                <StatusBadge status={e.status} />
                {e.isLocked && <Badge tone="error">Locked</Badge>}
              </span>
            ),
          },
          { key: 'lastLoginAt', header: 'Last login', render: (e) => <span className="text-muted">{e.lastLoginAt ? fmtRelative(e.lastLoginAt) : 'Never'}</span> },
          { key: 'createdAt', header: 'Added', render: (e) => <span className="text-muted">{fmtDate(e.createdAt)}</span> },
        ]}
        rows={list.data?.data}
        loading={list.isLoading}
        error={list.error}
        onRetry={list.refetch}
        rowHref={linkTo}
        empty={
          <EmptyState
            icon={filtered ? People : Mobile}
            title={filtered ? 'No employees match' : 'No app employees yet'}
            description={filtered ? 'Try another search or filter.' : 'Add an employee. They’ll get an email with a temporary password for the MyCV app.'}
          />
        }
      />
      <Pagination meta={list.data?.meta} onPage={(page) => update({ page })} />
    </Card>
  );
}

/** Add (no employeeId in the route) or edit an app employee, as a full page. */
export function EmployeeFormPage({ basePath, backTo, backLabel, detailPath, findPath }) {
  const { employeeId } = useParams();
  const navigate = useNavigate();
  const q = useApi(employeeId ? findPath(employeeId) : null);
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (employeeId && q.isLoading) return <PageSkeleton />;
  const e = q.data;
  return (
    <>
      <DetailHeader
        back={<BackLink to={e ? detailPath(e.id) : backTo}>{e ? e.fullName : backLabel}</BackLink>}
        title={e ? `Edit ${e.fullName}` : 'Add app employee'}
        meta={e ? e.email : 'They’ll get a temporary password by email and choose their own on first login in the app.'}
      />
      <Card className="max-w-2xl p-6">
        <EmployeeForm
          key={e?.id ?? 'new'}
          employee={e}
          basePath={basePath}
          onCancel={() => navigate(e ? detailPath(e.id) : backTo)}
          onSaved={(res) =>
            e ? navigate(detailPath(e.id)) : navigate(detailPath(res.employee.id), { state: { temp: { title: 'Employee added', email: res.employee.email, password: res.temporaryPassword } } })
          }
        />
      </Card>
    </>
  );
}

function EmployeeForm({ employee, basePath, onCancel, onSaved }) {
  const f = useForm({ fullName: employee?.fullName ?? '', email: employee?.email ?? '', username: employee?.username ?? '', phone: employee?.phone ?? '' });
  const save = useAction(
    (v) => {
      const optional = (x) => (x.trim() ? x.trim() : employee ? null : undefined); // blank clears on edit, is omitted on create
      const body = { fullName: v.fullName, username: optional(v.username), phone: optional(v.phone) };
      return employee ? api.patch(`${basePath}/${employee.id}`, body) : api.post(basePath, { ...body, email: v.email });
    },
    { invalidate: [basePath, '/records', '/overview'], silentError: true, success: employee ? 'Changes saved' : undefined },
  );
  return (
    <form onSubmit={f.submit(async (v) => onSaved(await save.mutateAsync(v)))} className="space-y-5" noValidate>
      <Input label="Full name" required autoFocus {...f.bind('fullName')} />
      <Input
        label="Email"
        type="email"
        required
        disabled={Boolean(employee)}
        hint={employee ? 'The email can’t be changed.' : 'They sign in to the app with this email or their username.'}
        {...f.bind('email')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Username" hint="Optional. 3–30 letters, numbers, dots, dashes or underscores." autoComplete="off" {...f.bind('username')} />
        <Input label="Phone" type="tel" hint="Optional, with the country code." {...f.bind('phone')} />
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-5">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={f.submitting}>
          {employee ? 'Save changes' : 'Add and send invite'}
        </Button>
      </div>
    </form>
  );
}

const STATS = {
  SUPPLY: [
    ['candidatesAdded', 'Candidates added'],
    ['cvsSubmitted', 'CVs submitted'],
    ['hired', 'Of those, hired'],
    ['proceduresUpdated', 'Procedure updates'],
  ],
  DEMAND: [
    ['reservations', 'Reservations'],
    ['selected', 'Selected'],
    ['rejected', 'Rejected'],
    ['hiringsConfirmed', 'Hirings confirmed'],
  ],
};

/** An app employee's page: account, their work in numbers, their candidates/CVs and their activity. */
export function EmployeeDetailPage({ basePath, backTo, backLabel, editPath, canManage }) {
  const { employeeId } = useParams();
  const confirm = useConfirm();
  const [tab, setTab] = useState('overview');
  const [setTemp, tempDialog] = useTempPassword();
  const q = useApi(`/records/app-users/${employeeId}`);
  const inv = [basePath, '/records/app-users'];
  const status = useAction((action) => api.post(`${basePath}/${employeeId}/${action}`), {
    invalidate: inv,
    success: (_d, a) => (a === 'suspend' ? 'Employee suspended and signed out of the app' : 'Employee reactivated'),
  });
  const reset = useAction(() => api.post(`${basePath}/${employeeId}/reset-password`), {
    invalidate: inv,
    onSuccess: (d) => setTemp({ title: 'Password reset', email: q.data.email, password: d.temporaryPassword }),
  });

  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isLoading) return <PageSkeleton />;
  const e = q.data;
  const supply = e.agency.type === 'SUPPLY';
  const manageable = canManage && !e.viaDashboard; // a dashboard user's web account is managed under Dashboard users

  return (
    <>
      <DetailHeader
        back={<BackLink to={backTo}>{backLabel}</BackLink>}
        photo={<AuthedAvatar name={e.fullName} size={64} rounded="rounded-2xl" />}
        title={e.fullName}
        badges={
          <>
            <StatusBadge status={e.status} />
            {e.isLocked && <Badge tone="error">Locked</Badge>}
          </>
        }
        meta={e.viaDashboard ? `Dashboard user · works from the web dashboard · ${e.agency.name}` : [e.email, e.username && `@${e.username}`, `${e.agency.name} app`].filter(Boolean).join(' · ')}
        actions={
          canManage && (
            <>
              <Button to={editPath(e.id)} variant="secondary" icon={Edit2}>
                  Edit
                </Button>
              <Button
                variant="secondary"
                icon={Key}
                loading={reset.isPending}
                onClick={async () => (await confirm({ title: `Reset ${e.fullName}’s password?`, body: 'They’ll get a new temporary password by email and be signed out of the app.', confirmLabel: 'Reset password' })) && reset.mutate()}
              >
                {e.isLocked ? 'Unlock & reset password' : 'Reset password'}
              </Button>
              {e.status === 'SUSPENDED' ? (
                <Button variant="secondary" icon={UserTick} onClick={() => status.mutate('activate')}>
                  Reactivate
                </Button>
              ) : (
                <Button
                  variant="danger-ghost"
                  icon={UserRemove}
                  onClick={async () =>
                    (await confirm({ title: `Suspend ${e.fullName}?`, body: 'They’ll be signed out of the app right away. Their candidates and history stay.', confirmLabel: 'Suspend', danger: true })) && status.mutate('suspend')
                  }
                >
                  Suspend
                </Button>
              )}
            </>
          )
        }
      />

      {e.viaDashboard && (
        <div className="mb-6 rounded-xl border border-iris-100 bg-iris-50 px-4 py-3 text-sm text-iris-700">
          This is the work {e.fullName} did from the web dashboard, recorded under their name. They sign in to the dashboard, not the app.
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS[e.agency.type].map(([k, label]) => (
          <StatCard key={k} label={label} value={fmtNumber(e.stats[k])} hint="All time" />
        ))}
      </div>

      <Tabs
        className="mb-5 w-fit"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'overview', label: 'Account' },
          ...(supply ? [{ value: 'candidates', label: 'Candidates', count: e.stats.candidatesAdded }] : []),
          { value: 'cvs', label: supply ? 'Submitted CVs' : 'Reserved CVs', count: supply ? e.stats.cvsSubmitted : e.stats.reservations },
          { value: 'activity', label: 'Activity' },
        ]}
      />
      {tab === 'overview' && (
        <Section title="Account">
          <DetailList
            columns={3}
            items={[
              { label: 'Full name', value: e.fullName },
              { label: 'Email', value: e.email },
              { label: 'Username', value: e.username },
              { label: 'Phone', value: e.phone },
              { label: 'Status', value: <StatusBadge status={e.status} /> },
              { label: 'Must change password', value: e.mustChangePassword ? 'Yes, on first login' : 'No' },
              { label: 'Last login', value: e.lastLoginAt ? fmtDateTime(e.lastLoginAt) : 'Never' },
              { label: 'Added', value: fmtDateTime(e.createdAt) },
              { label: 'Added by', value: e.createdBy?.fullName },
            ]}
          />
        </Section>
      )}
      {tab === 'candidates' && <CandidatesTable fixed={{ createdById: e.id, ...(e.agency && { supplyAgencyId: e.agency.id }) }} urlState={false} />}
      {tab === 'cvs' && <SubmissionsTable fixed={supply ? { submittedById: e.id, supplyAgencyId: e.agency.id } : { reservedById: e.id, demandAgencyId: e.agency.id }} urlState={false} />}
      {tab === 'activity' && <ActivityFeed fixed={{ actorAppUserId: e.id }} filters={false} title="Their actions" />}
      {tempDialog}
    </>
  );
}
