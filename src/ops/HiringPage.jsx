import { UserTick } from 'iconsax-react';
import { useApi, useListParams } from '../shared/hooks.js';
import { fmtRelative } from '../shared/format.js';
import { Badge, Card, EmptyState, PageHeader, Tabs } from '../shared/ui/core.jsx';
import { SearchInput } from '../shared/ui/form.jsx';
import { DataTable, Pagination, Toolbar } from '../shared/ui/table.jsx';
import { AuthedAvatar } from '../shared/ui/detail.jsx';

const PROGRESS = {
  SPONSOR_PENDING: ['Sponsor needed', 'warning'],
  CONTRACT_PENDING: ['Contract needed', 'warning'],
  READY_TO_CONFIRM: ['Ready to confirm', 'iris'],
  HIRED: ['Hired', 'success'],
};

/** Receiving agency: selected candidates on their way to hiring, and the ones already hired. */
export function HiringPage() {
  const [params, update] = useListParams({ view: 'pending' });
  const status = params.view === 'hired' ? 'HIRED' : 'SELECTED';
  const list = useApi('/ops/incoming/hiring', { page: params.page, pageSize: params.pageSize, search: params.search, status });
  const counts = list.data?.counts ?? {};
  const pending = (counts.SPONSOR_PENDING ?? 0) + (counts.CONTRACT_PENDING ?? 0) + (counts.READY_TO_CONFIRM ?? 0);

  return (
    <>
      <PageHeader title="Hiring pipeline" description="Selected candidates move to hiring once the sponsor and the contract are recorded." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(PROGRESS).map(([k, [label]]) => (
          <Card key={k} className="p-5">
            <p className="text-sm font-medium text-muted">{label}</p>
            <p className="mt-2 text-[28px] leading-9 font-bold text-ink tabular-nums">{counts[k] ?? '—'}</p>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden">
        <Toolbar>
          <Tabs
            value={params.view}
            onChange={(view) => update({ view })}
            tabs={[
              { value: 'pending', label: 'In progress', count: pending },
              { value: 'hired', label: 'Hired', count: counts.HIRED },
            ]}
          />
          <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Name, code or sponsor ID no." />
        </Toolbar>
        <DataTable
          columns={[
            {
              key: 'candidate',
              header: 'Candidate',
              render: (s) => (
                <div className="flex items-center gap-3">
                  <AuthedAvatar path={s.candidate.photoDocumentId ? `/ops/incoming/${s.id}/documents/${s.candidate.photoDocumentId}/file` : null} name={s.candidate.fullName} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{s.candidate.fullName}</p>
                    <p className="text-xs text-muted">
                      {s.candidate.code} · {s.candidate.professionTitle}
                    </p>
                  </div>
                </div>
              ),
            },
            { key: 'from', header: 'From', render: (s) => s.supplyAgency?.name },
            {
              key: 'progress',
              header: 'Progress',
              render: (s) => {
                const [label, tone] = PROGRESS[s.hiringProgress] ?? [s.hiringProgress, 'neutral'];
                return <Badge tone={tone}>{label}</Badge>;
              },
            },
            { key: 'updated', header: 'Last update', render: (s) => <span className="text-muted">{fmtRelative(s.lastEvent?.createdAt ?? s.submittedAt)}</span> },
          ]}
          rows={list.data?.data}
          loading={list.isLoading}
          error={list.error}
          onRetry={list.refetch}
          rowHref={(s) => (s.employmentId ? `/employments/${s.employmentId}` : `/submissions/${s.id}`)}
          empty={<EmptyState icon={UserTick} title={params.view === 'hired' ? 'No hirings yet' : 'Nobody in the pipeline'} description="Select a reserved candidate to start hiring." />}
        />
        <Pagination meta={list.data?.meta} onPage={(page) => update({ page })} />
      </Card>
    </>
  );
}
