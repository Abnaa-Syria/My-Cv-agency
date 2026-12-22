import { Link } from 'react-router';
import { People, Profile2User, Send2, Timer1, TickCircle, Airplane, ShieldTick, ArrowRight2, DocumentDownload, UserTick } from 'iconsax-react';
import { useApi } from '../shared/hooks.js';
import { useAuth } from '../shared/auth.jsx';
import { fmtNumber, humanize } from '../shared/format.js';
import { Card, CardHeader, PageHeader, StatCard, ErrorState, Skeleton } from '../shared/ui/core.jsx';
import { HBarChart } from '../shared/charts.jsx';
import { ActivityFeed } from '../shared/records/Activity.jsx';

const SUBMISSION_ORDER = ['AVAILABLE', 'RESERVED', 'SELECTED', 'HIRED', 'REJECTED', 'EXPIRED', 'RELEASED'];
/** The same submission status reads differently from each side of the deal. */
const SUBMISSION_LABEL = {
  SUPPLY: { AVAILABLE: 'Waiting for a reply', RESERVED: 'Reserved', SELECTED: 'Selected', HIRED: 'Hired', REJECTED: 'Rejected', EXPIRED: 'Reservation expired', RELEASED: 'Released' },
  DEMAND: { AVAILABLE: 'New, not reserved', RESERVED: 'Reserved by us', SELECTED: 'Selected', HIRED: 'Hired', REJECTED: 'Rejected', EXPIRED: 'Reservation expired', RELEASED: 'Released' },
};
const CANDIDATE_ORDER = ['AVAILABLE', 'SUBMITTED', 'RESERVED', 'SELECTED', 'HIRED', 'ARCHIVED'];

const sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

export function OverviewPage() {
  const { user, can } = useAuth();
  const { data: d, isLoading, error, refetch } = useApi('/overview');
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const type = d?.agencyType ?? user.agency?.type;
  const isSupply = type === 'SUPPLY';
  const s = d?.submissions;

  return (
    <>
      <PageHeader
        title={`${greeting}, ${user.fullName.split(' ')[0]}`}
        description={isSupply ? 'How your candidates are moving through MyCV.' : 'The CVs sent to you and what happened next.'}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          loading={isLoading}
          label="App employees"
          icon={People}
          value={fmtNumber(d?.employees.ACTIVE)}
          hint={d && `${d.employees.PENDING_ACTIVATION} pending · ${d.employees.SUSPENDED} suspended`}
        />
        {isSupply ? (
          <>
            <StatCard loading={isLoading} label="Candidates" icon={Profile2User} tone="info" value={fmtNumber(sum(d?.candidates))} hint={d && `${d.candidates.AVAILABLE} ready to submit`} />
            <StatCard loading={isLoading} label="CVs submitted" icon={Send2} tone="warning" value={fmtNumber(sum(s))} hint={s && `${s.AVAILABLE} waiting for a reply`} />
          </>
        ) : (
          <>
            <StatCard loading={isLoading} label="CVs received" icon={DocumentDownload} tone="info" value={fmtNumber(sum(s))} hint={s && `${s.AVAILABLE} not reserved yet`} />
            <StatCard loading={isLoading} label="Reserved right now" icon={Timer1} tone="warning" value={fmtNumber(s?.RESERVED)} hint="72-hour reservations running" />
          </>
        )}
        <StatCard loading={isLoading} label="Hired" icon={UserTick} tone="success" value={fmtNumber(s?.HIRED)} hint={s && `${s.SELECTED} selected, hiring in progress`} />
      </div>

      <div className={`mt-6 grid gap-6 ${isSupply ? 'xl:grid-cols-2' : ''}`}>
        <Card>
          <CardHeader
            title={isSupply ? 'Submitted CVs by status' : 'Received CVs by status'}
            description={isSupply ? 'Every CV your team sent to receiving agencies' : 'Every CV supply agencies sent to you'}
            action={
              can('agency.reports.view') && (
                <Link to="/reports" className="flex items-center gap-1 text-xs font-semibold text-iris-500 hover:text-iris-600">
                  Team report <ArrowRight2 size={14} color="currentColor" />
                </Link>
              )
            }
          />
          <div className="p-5">
            {isLoading ? <Skeleton className="h-64" /> : <HBarChart name="CVs" data={SUBMISSION_ORDER.map((k) => ({ label: SUBMISSION_LABEL[type][k], value: s[k] }))} />}
          </div>
        </Card>
        {isSupply && (
          <Card>
            <CardHeader title="Candidates by status" description="Where each of your candidates is right now" />
            <div className="p-5">
              {isLoading ? <Skeleton className="h-64" /> : <HBarChart name="Candidates" data={CANDIDATE_ORDER.map((k) => ({ label: humanize(k), value: d.candidates[k] }))} />}
            </div>
          </Card>
        )}
      </div>

      <h2 className="mt-8 mb-4 text-base font-bold text-ink">After hiring</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={isLoading} label="Awaiting arrival" icon={Airplane} tone="info" value={fmtNumber(d?.employments.awaitingArrival)} hint="Hired, not arrived yet" />
        <StatCard loading={isLoading} label="In guarantee" icon={ShieldTick} value={fmtNumber(d?.employments.guarantee.ACTIVE)} hint="90-day guarantee running" />
        <StatCard loading={isLoading} label="Guarantees completed" icon={TickCircle} tone="success" value={fmtNumber(d?.employments.guarantee.COMPLETED)} hint="Passed the full 90 days" />
        <StatCard
          loading={isLoading}
          label="Returned in guarantee"
          icon={Timer1}
          tone="error"
          value={fmtNumber(d?.employments.guarantee.RETURNED)}
          hint={isSupply ? 'Recorded by the receiving agency' : 'Recorded by your team'}
        />
      </div>
      {can('agency.records.view') && (
        <div className="mt-8">
          <ActivityFeed filters={false} pageSize={10} title="Latest activity" description="The newest events on your candidates, CVs and hirings." />
        </div>
      )}
    </>
  );
}
