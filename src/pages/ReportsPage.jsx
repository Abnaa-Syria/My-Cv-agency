import { useMemo } from 'react';
import { DocumentDownload, Chart2 } from 'iconsax-react';
import { useApi } from '../shared/hooks.js';
import { useAuth } from '../shared/auth.jsx';
import { fmtNumber } from '../shared/format.js';
import { usePeriod, PeriodPicker, downloadCsv, isoDay } from '../shared/period.jsx';
import { Badge, Button, Card, CardHeader, PageHeader, EmptyState, Identity, Skeleton, StatusBadge, cx } from '../shared/ui/core.jsx';
import { DataTable } from '../shared/ui/table.jsx';
import { GroupedColumnChart } from '../shared/charts.jsx';

const METRICS = {
  SUPPLY: [
    { key: 'candidatesAdded', name: 'Candidates added' },
    { key: 'cvsSubmitted', name: 'CVs submitted' },
  ],
  DEMAND: [
    { key: 'reservations', name: 'Reservations' },
    { key: 'selected', name: 'Selected' },
    { key: 'rejected', name: 'Rejected' },
  ],
};
const CHART_LIMIT = 12;

export function ReportsPage() {
  const { user } = useAuth();
  const type = user.agency?.type ?? 'SUPPLY';
  const metrics = METRICS[type];
  const period = usePeriod([7, 30, 90], 30);
  const report = useApi('/reports/employees', period.params, { enabled: !period.invalid });

  const rows = useMemo(
    () => (report.data?.data ?? []).map((e) => ({ ...e, total: metrics.reduce((a, m) => a + e[m.key], 0) })).sort((a, b) => b.total - a.total || a.fullName.localeCompare(b.fullName)),
    [report.data, metrics],
  );
  const totals = Object.fromEntries(metrics.map((m) => [m.key, rows.reduce((a, r) => a + r[m.key], 0)]));
  const active = rows.filter((r) => r.total > 0);
  const chartRows = active.slice(0, CHART_LIMIT).map((r) => ({ ...r, label: r.fullName.split(' ')[0] + (r.fullName.includes(' ') ? ` ${r.fullName.split(' ').at(-1)[0]}.` : '') }));

  const exportCsv = () =>
    downloadCsv(
      `team-report-${isoDay(new Date(report.data.from))}-to-${isoDay(new Date(report.data.to))}.csv`,
      ['Employee', 'Status', ...metrics.map((m) => m.name), 'Total'],
      rows.map((r) => [r.fullName, r.status, ...metrics.map((m) => r[m.key]), r.total]),
    );

  return (
    <>
      <PageHeader
        title="Team report"
        description={type === 'SUPPLY' ? 'What each app employee added and submitted in the period.' : 'What each app employee reserved and decided in the period.'}
        actions={
          <Button variant="secondary" icon={DocumentDownload} disabled={!rows.length} onClick={exportCsv}>
            Export CSV
          </Button>
        }
      />

      <PeriodPicker period={period} resolved={report.data} />

      <div className={cx('grid gap-4', metrics.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        {metrics.map((m) => (
          <Card key={m.key} className="p-5">
            <p className="text-sm font-medium text-muted">{m.name}</p>
            {report.isLoading ? <Skeleton className="mt-3 h-8 w-20" /> : <p className="mt-2 text-[28px] leading-9 font-bold tracking-tight text-ink">{fmtNumber(totals[m.key])}</p>}
            <p className="mt-1 text-xs text-muted">Whole team, in the period</p>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader
          title="By employee"
          description={active.length > CHART_LIMIT ? `The ${CHART_LIMIT} most active employees. The table below has everyone.` : 'Employees with activity in the period. The table below has everyone.'}
        />
        <div className="p-5">
          {report.isLoading ? (
            <Skeleton className="h-72" />
          ) : active.length ? (
            <GroupedColumnChart data={chartRows} series={metrics} />
          ) : (
            <EmptyState icon={Chart2} title="No activity in this period" description="Try a longer period." />
          )}
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <DataTable
          columns={[
            { key: 'name', header: 'Employee', render: (r) => <Identity name={r.fullName} sub={r.viaDashboard ? 'Worked from the web dashboard' : undefined} /> },
            { key: 'status', header: 'Status', render: (r) => (r.viaDashboard ? <Badge tone="iris" dot={false}>Dashboard user</Badge> : <StatusBadge status={r.status} />) },
            ...metrics.map((m) => ({ key: m.key, header: m.name, align: 'right', render: (r) => <span className="font-semibold text-ink tabular-nums">{fmtNumber(r[m.key])}</span> })),
            { key: 'total', header: 'Total', align: 'right', render: (r) => <span className="font-bold text-ink tabular-nums">{fmtNumber(r.total)}</span> },
          ]}
          rows={rows}
          loading={report.isLoading}
          error={report.error}
          onRetry={report.refetch}
          empty={<EmptyState icon={Chart2} title="No app employees yet" description="Add employees to see their activity here." />}
        />
      </Card>
    </>
  );
}
