import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Add, Edit2, Key, UserRemove, UserTick, ShieldTick, Trash, People, Lock1, ArrowRight2 } from 'iconsax-react';
import { api } from '../api.js';
import { useApi, useAction, useListParams } from '../hooks.js';
import { useAuth } from '../auth.jsx';
import { fmtDate, fmtDateTime, fmtRelative, humanize } from '../format.js';
import { Button, Card, Identity, StatusBadge, Badge, EmptyState, ErrorState, DetailList, Skeleton, cx } from '../ui/core.jsx';
import { Input, Select, Textarea, Checkbox, SearchInput, FilterSelect, useForm } from '../ui/form.jsx';
import { TempPasswordDialog, useConfirm } from '../ui/overlay.jsx';
import { DataTable, Pagination, Toolbar } from '../ui/table.jsx';
import { BackLink, DetailHeader, PageSkeleton, Section, AuthedAvatar } from '../ui/detail.jsx';

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING_ACTIVATION', label: 'Pending activation' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

/** Temporary password handed over after create/reset. It rides in router state so it survives the redirect. */
export function useTempPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const [temp, setTemp] = useState(location.state?.temp ?? null);
  const dialog = (
    <TempPasswordDialog
      data={temp}
      onClose={() => {
        setTemp(null);
        if (location.state?.temp) navigate(location.pathname + location.search, { replace: true, state: null });
      }}
    />
  );
  return [setTemp, dialog];
}

// ───────────────────────────── Dashboard users ─────────────────────────────

/**
 * Dashboard accounts of one space: platform staff (/staff), an agency's dashboard users (/users),
 * or, from the Super Admin side, one agency's users (/agencies/:id/users).
 *   basePath: API path · linkTo(user): detail route · newPath: create route
 */
export function UsersTable({ basePath, rolesPath, linkTo, newPath, noun = 'user', emptyText, canManage = true, urlState = true }) {
  const navigate = useNavigate();
  const [urlParams, setUrl] = useListParams();
  const [local, setLocal] = useState({ page: 1, pageSize: 20 });
  const params = urlState ? urlParams : local;
  const update = urlState ? setUrl : (p) => setLocal((s) => ({ ...s, ...p, page: p.page ?? 1 }));
  const list = useApi(basePath, { page: params.page, pageSize: params.pageSize, search: params.search, status: params.status, roleId: params.roleId });
  const roles = useApi(rolesPath);

  return (
    <Card className="overflow-hidden">
      <Toolbar
        actions={
          canManage &&
          newPath && (
            <Button icon={Add} onClick={() => navigate(newPath)}>
              Add {noun}
            </Button>
          )
        }
      >
        <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Search name or email" />
        <FilterSelect label="Status" value={params.status} onChange={(status) => update({ status })} options={STATUS_OPTIONS} />
        <FilterSelect label="Role" value={params.roleId} onChange={(roleId) => update({ roleId })} options={(roles.data?.data ?? []).map((r) => ({ value: r.id, label: r.name }))} />
      </Toolbar>
      <DataTable
        columns={[
          { key: 'name', header: 'Name', render: (u) => <Identity name={u.fullName} sub={u.email} /> },
          {
            key: 'role',
            header: 'Role',
            render: (u) => (
              <span className="inline-flex items-center gap-2 font-medium text-ink">
                {u.role?.name}
                {u.isOwner && (
                  <Badge tone="iris" dot={false}>
                    Owner
                  </Badge>
                )}
              </span>
            ),
          },
          { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
          { key: 'lastLoginAt', header: 'Last login', render: (u) => <span className="text-muted">{u.lastLoginAt ? fmtRelative(u.lastLoginAt) : 'Never'}</span> },
          { key: 'createdAt', header: 'Added', render: (u) => <span className="text-muted">{fmtDate(u.createdAt)}</span> },
        ]}
        rows={list.data?.data}
        loading={list.isLoading}
        error={list.error}
        onRetry={list.refetch}
        rowHref={linkTo}
        empty={<EmptyState icon={People} title={`No ${noun}s found`} description={emptyText} />}
      />
      <Pagination meta={list.data?.meta} onPage={(page) => update({ page })} />
    </Card>
  );
}

/** Create (no userId in the route) or edit a dashboard user, as a full page. */
export function UserFormPage({ basePath, rolesPath, backTo, backLabel, noun = 'user', detailPath }) {
  const { userId } = useParams();
  const navigate = useNavigate();
  const user = useApi(userId ? `${basePath}/${userId}` : null);
  const roles = useApi(rolesPath);
  if (user.error) return <ErrorState error={user.error} onRetry={user.refetch} />;
  if ((userId && user.isLoading) || roles.isLoading) return <PageSkeleton />;
  const u = user.data;
  return (
    <>
      <DetailHeader back={<BackLink to={u ? detailPath(u.id) : backTo}>{u ? u.fullName : backLabel}</BackLink>} title={u ? `Edit ${u.fullName}` : `Add ${noun}`} meta={u ? u.email : 'They’ll get a temporary password by email and choose their own on first login.'} />
      <Card className="max-w-2xl p-6">
        <UserForm key={u?.id ?? 'new'} user={u} roles={roles.data?.data ?? []} basePath={basePath} onCancel={() => navigate(u ? detailPath(u.id) : backTo)} onSaved={(res) => (u ? navigate(detailPath(u.id)) : navigate(detailPath(res.user.id), { state: { temp: { title: `${humanize(noun)} added`, email: res.user.email, password: res.temporaryPassword } } }))} />
      </Card>
    </>
  );
}

function UserForm({ user, roles, basePath, onCancel, onSaved }) {
  const f = useForm({ fullName: user?.fullName ?? '', email: user?.email ?? '', roleId: user?.role?.id ?? '' });
  const save = useAction((v) => (user ? api.patch(`${basePath}/${user.id}`, { fullName: v.fullName, roleId: Number(v.roleId) }) : api.post(basePath, { ...v, roleId: Number(v.roleId) })), {
    invalidate: [basePath],
    silentError: true,
    success: user ? 'Changes saved' : undefined,
  });
  const role = roles.find((r) => String(r.id) === String(f.values.roleId));
  return (
    <form onSubmit={f.submit(async (v) => onSaved(await save.mutateAsync(v)))} className="space-y-5" noValidate>
      <Input label="Full name" required autoFocus {...f.bind('fullName')} />
      <Input label="Email" type="email" required disabled={Boolean(user)} hint={user ? 'The email can’t be changed.' : undefined} {...f.bind('email')} />
      <Select
        label="Role"
        required
        disabled={user?.isOwner}
        placeholder="Choose a role"
        options={roles.map((r) => ({ value: r.id, label: r.name }))}
        {...f.bind('roleId')}
        hint={user?.isOwner ? 'The owner always has full access.' : role?.description ?? 'The role decides what they can see and do.'}
      />
      {role?.permissions && (
        <div className="rounded-xl bg-canvas p-4">
          <p className="mb-2 text-xs font-semibold text-muted uppercase">This role can</p>
          <ul className="grid gap-1.5 text-sm text-ink sm:grid-cols-2">
            {role.permissions.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <ShieldTick size={14} color="currentColor" className="text-iris-500" /> {permissionLabel(p)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex justify-end gap-2 border-t border-line pt-5">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={f.submitting}>
          {user ? 'Save changes' : 'Add and send invite'}
        </Button>
      </div>
    </form>
  );
}

const permissionLabel = (code) => {
  const [, area, action] = code.split('.');
  return `${humanize(action.toUpperCase())} ${humanize(area.toUpperCase()).toLowerCase()}`;
};

/** A dashboard user's page: details, role permissions, actions and (for staff) their audit trail. */
export function UserDetailPage({ basePath, rolesPath, backTo, backLabel, editPath, canManage = true, auditPath }) {
  const { userId } = useParams();
  const { user: me } = useAuth();
  const confirm = useConfirm();
  const [setTemp, tempDialog] = useTempPassword();
  const q = useApi(`${basePath}/${userId}`);
  const roles = useApi(rolesPath);
  const audit = useApi(auditPath ? auditPath : null, { userId, pageSize: 15 });
  const status = useAction((action) => api.post(`${basePath}/${userId}/${action}`), {
    invalidate: [basePath],
    success: (_d, a) => (a === 'suspend' ? 'Account suspended' : 'Account reactivated'),
  });
  const reset = useAction(() => api.post(`${basePath}/${userId}/reset-password`), {
    onSuccess: (d) => setTemp({ title: 'Password reset', email: q.data.email, password: d.temporaryPassword }),
  });

  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isLoading) return <PageSkeleton />;
  const u = q.data;
  const role = roles.data?.data.find((r) => r.id === u.role?.id);
  const editable = canManage && !u.isOwner && u.id !== me.id;

  return (
    <>
      <DetailHeader
        back={<BackLink to={backTo}>{backLabel}</BackLink>}
        photo={<AuthedAvatar name={u.fullName} size={64} rounded="rounded-2xl" />}
        title={u.fullName}
        badges={
          <>
            <StatusBadge status={u.status} />
            {u.isOwner && (
              <Badge tone="iris" dot={false}>
                Owner
              </Badge>
            )}
          </>
        }
        meta={`${u.email} · ${u.role?.name ?? ''}`}
        actions={
          editable && (
            <>
              <Button to={editPath(u.id)} variant="secondary" icon={Edit2}>
                  Edit
                </Button>
              <Button
                variant="secondary"
                icon={Key}
                loading={reset.isPending}
                onClick={async () => (await confirm({ title: `Reset ${u.fullName}’s password?`, body: 'They’ll get a new temporary password by email and be signed out everywhere.', confirmLabel: 'Reset password' })) && reset.mutate()}
              >
                Reset password
              </Button>
              {u.status === 'SUSPENDED' ? (
                <Button variant="secondary" icon={UserTick} onClick={() => status.mutate('activate')}>
                  Reactivate
                </Button>
              ) : (
                <Button
                  variant="danger-ghost"
                  icon={UserRemove}
                  onClick={async () => (await confirm({ title: `Suspend ${u.fullName}?`, body: 'They’ll be signed out and can’t log in until reactivated.', confirmLabel: 'Suspend', danger: true })) && status.mutate('suspend')}
                >
                  Suspend
                </Button>
              )}
            </>
          )
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="Account">
            <DetailList
              items={[
                { label: 'Full name', value: u.fullName },
                { label: 'Email', value: u.email },
                { label: 'Status', value: <StatusBadge status={u.status} /> },
                { label: 'Must change password', value: u.mustChangePassword ? 'Yes, on next login' : 'No' },
                { label: 'Last login', value: u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : 'Never' },
                { label: 'Added', value: fmtDateTime(u.createdAt) },
              ]}
            />
          </Section>
          {auditPath && (
            <Section title="Recent actions" description="From the audit log." padded={false}>
              <DataTable
                columns={[
                  { key: 'action', header: 'Action', render: (a) => <span className="font-medium text-ink">{humanize(a.action.replace(/\./g, '_').toUpperCase())}</span> },
                  { key: 'entity', header: 'Record', render: (a) => <span className="text-muted">{a.entityType ? `${a.entityType} #${a.entityId}` : '—'}</span> },
                  { key: 'at', header: 'When', render: (a) => <span className="text-muted">{fmtDateTime(a.createdAt)}</span> },
                ]}
                rows={audit.data?.data}
                loading={audit.isLoading}
                empty={<EmptyState icon={ShieldTick} title="No actions yet" />}
              />
            </Section>
          )}
        </div>
        <Section title="Role" description={u.isOwner ? 'The owner passes every permission check.' : role?.description}>
          <p className="mb-3 font-semibold text-ink">{u.role?.name}</p>
          {role?.permissions ? (
            <ul className="space-y-2 text-sm text-ink">
              {role.permissions.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <ShieldTick size={16} color="currentColor" className="text-iris-500" variant="Bulk" /> {permissionLabel(p)}
                </li>
              ))}
            </ul>
          ) : (
            <Skeleton className="h-24" />
          )}
        </Section>
      </div>
      {tempDialog}
    </>
  );
}

// ───────────────────────────── Roles ─────────────────────────────

/** Role cards for one space. Clicking opens the role page. */
export function RolesGrid({ basePath, linkTo, newPath, readOnly = false }) {
  const navigate = useNavigate();
  const roles = useApi(basePath);
  if (roles.error) return <ErrorState error={roles.error} onRetry={roles.refetch} />;
  if (roles.isLoading) return <Skeleton className="h-64 w-full" />;
  return (
    <>
      {!readOnly && newPath && (
        <div className="mb-4 flex justify-end">
          <Button icon={Add} onClick={() => navigate(newPath)}>
            New role
          </Button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.data.data.map((r) => {
          const body = (
            <Card className={cx('flex h-full flex-col p-5', linkTo && 'transition-shadow hover:shadow-pop')}>
              <div className="flex items-start justify-between gap-3">
                <span className={cx('flex size-10 items-center justify-center rounded-xl', r.isSystem ? 'bg-iris-50 text-iris-500' : 'bg-[#f3e9ff] text-[#7c4bd6]')}>
                  <ShieldTick size={20} color="currentColor" variant="Bulk" />
                </span>
                {r.isSystem ? (
                  <Badge tone="neutral" dot={false}>
                    <Lock1 size={12} color="currentColor" /> Built-in
                  </Badge>
                ) : (
                  <Badge tone="iris" dot={false}>
                    Custom
                  </Badge>
                )}
              </div>
              <p className="mt-4 font-bold text-ink">{r.name}</p>
              {r.description && <p className="mt-1 flex-1 text-sm text-muted">{r.description}</p>}
              <div className="mt-4 flex items-center gap-4 border-t border-line pt-4 text-xs text-muted">
                <span>
                  <span className="font-semibold text-ink">{r.permissions?.length ?? '—'}</span> permissions
                </span>
                {r.userCount != null && (
                  <span>
                    <span className="font-semibold text-ink">{r.userCount}</span> accounts
                  </span>
                )}
                {linkTo && <ArrowRight2 size={14} color="currentColor" className="ml-auto" />}
              </div>
            </Card>
          );
          return linkTo ? (
            <Link key={r.id} to={linkTo(r)}>
              {body}
            </Link>
          ) : (
            <div key={r.id}>{body}</div>
          );
        })}
      </div>
    </>
  );
}

/**
 * One role as a page: built-in roles are shown read-only; custom roles are edited in place.
 * Also used for "new role" (no roleId in the route). usersPath lists accounts with this role.
 */
export function RolePage({ basePath, backTo, usersPath, userLink }) {
  const { roleId } = useParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const role = useApi(roleId ? `${basePath}/${roleId}` : null);
  const perms = useApi(`${basePath}/permissions`);
  const users = useApi(roleId && usersPath ? usersPath : null, { roleId, pageSize: 50 });
  const remove = useAction(() => api.delete(`${basePath}/${roleId}`), { invalidate: [basePath], success: 'Role deleted', onSuccess: () => navigate(backTo) });

  if (role.error) return <ErrorState error={role.error} onRetry={role.refetch} />;
  if ((roleId && role.isLoading) || perms.isLoading) return <PageSkeleton />;
  const r = role.data;
  const readOnly = r?.isSystem;

  return (
    <>
      <DetailHeader
        back={<BackLink to={backTo}>Roles & permissions</BackLink>}
        title={r ? r.name : 'New role'}
        badges={r && (r.isSystem ? <Badge tone="neutral" dot={false}><Lock1 size={12} color="currentColor" /> Built-in</Badge> : <Badge tone="iris" dot={false}>Custom</Badge>)}
        meta={r ? r.description : 'Pick exactly what people with this role can see and do.'}
        actions={
          r &&
          !r.isSystem && (
            <Button
              variant="danger-ghost"
              icon={Trash}
              onClick={async () =>
                (await confirm({
                  title: `Delete “${r.name}”?`,
                  body: r.userCount ? `${r.userCount} account(s) use this role. Move them to another role first.` : 'This can’t be undone.',
                  confirmLabel: 'Delete',
                  danger: true,
                })) && remove.mutate()
              }
            >
              Delete
            </Button>
          )
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="p-6">
          <RoleForm key={r?.id ?? 'new'} role={r} readOnly={readOnly} permissions={perms.data?.data ?? []} basePath={basePath} onSaved={(saved) => navigate(`${backTo}/${saved.id}`, { replace: true })} onCancel={() => navigate(backTo)} />
        </Card>
        {r && usersPath && (
          <Section title="Accounts with this role" padded={false}>
            {users.data?.data.length ? (
              <ul className="divide-y divide-line">
                {users.data.data.map((u) => (
                  <li key={u.id}>
                    <Link to={userLink(u)} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-canvas">
                      <Identity name={u.fullName} sub={u.email} />
                      <StatusBadge status={u.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-5 text-sm text-muted">No accounts use this role.</p>
            )}
          </Section>
        )}
      </div>
    </>
  );
}

const GROUP_LABEL = { ops: 'Operations (same as the mobile app)', records: 'Records', dashboard_users: 'Dashboard users' };

function RoleForm({ role, readOnly, permissions, basePath, onSaved, onCancel }) {
  const f = useForm({ name: role?.name ?? '', description: role?.description ?? '', permissions: role?.permissions ?? [] });
  const save = useAction((v) => (role ? api.patch(`${basePath}/${role.id}`, v) : api.post(basePath, v)), { invalidate: [basePath], silentError: true, success: 'Role saved' });
  const groups = useMemo(() => {
    const g = {};
    for (const p of permissions) {
      const key = p.code.split('.')[1];
      (g[GROUP_LABEL[key] ?? humanize(key.toUpperCase())] ??= []).push(p);
    }
    return Object.entries(g);
  }, [permissions]);
  const selected = new Set(f.values.permissions);
  const toggle = (code, on) => f.set('permissions', on ? [...selected, code] : [...selected].filter((c) => c !== code));
  const toggleGroup = (items, on) => f.set('permissions', on ? [...new Set([...selected, ...items.map((p) => p.code)])] : [...selected].filter((c) => !items.some((p) => p.code === c)));

  return (
    <form onSubmit={f.submit(async (v) => onSaved(await save.mutateAsync(v)))} className="space-y-5" noValidate>
      {!readOnly && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Role name" required autoFocus {...f.bind('name')} />
          <Textarea label="Description" rows={1} {...f.bind('description')} />
        </div>
      )}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] font-semibold text-ink">Permissions</p>
          <p className="text-xs text-muted">
            {permissions.filter((p) => selected.has(p.code)).length} of {permissions.length} selected
          </p>
        </div>
        {f.errors.permissions && <p className="mb-2 text-xs font-medium text-error">{f.errors.permissions}</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          {groups.map(([group, items]) => {
            const all = items.every((p) => selected.has(p.code));
            return (
              <div key={group} className="rounded-xl border border-line p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wide text-muted uppercase">{group}</p>
                  {!readOnly && (
                    <button type="button" className="text-xs font-semibold text-iris-600 hover:underline cursor-pointer" onClick={() => toggleGroup(items, !all)}>
                      {all ? 'Clear' : 'Select all'}
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  {items.map((p) => (
                    <Checkbox key={p.code} disabled={readOnly} label={humanize(p.code.split('.').slice(-1)[0].toUpperCase())} description={p.description} checked={selected.has(p.code)} onChange={(on) => toggle(p.code, on)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!readOnly && (
        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={f.submitting}>
            {role ? 'Save changes' : 'Create role'}
          </Button>
        </div>
      )}
      {readOnly && <p className="text-xs text-muted">Built-in roles can’t be changed. Create a custom role to pick different permissions.</p>}
    </form>
  );
}
