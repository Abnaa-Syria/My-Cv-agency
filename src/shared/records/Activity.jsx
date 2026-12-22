import { useApi, useListParams } from '../hooks.js';
import { Card, PageHeader } from '../ui/core.jsx';
import { FilterDateRange, FilterSelect } from '../ui/form.jsx';
import { Pagination, Toolbar } from '../ui/table.jsx';
import { Timeline, eventLabel } from '../ui/detail.jsx';
import { useViewer, useFilterOptions } from './common.jsx';

/** Business timeline: every candidate, submission and hiring event, newest first. */
export function ActivityFeed({ fixed = {}, pageSize = 30, filters = true, title, description }) {
  const viewer = useViewer();
  const [params, update] = useListParams();
  const types = useApi('/records/activity/event-types');
  const opts = useFilterOptions(viewer);
  const agencies = useApi(viewer.platform && !fixed.agencyId && filters ? '/agencies' : null, { pageSize: 100 });
  const feed = useApi('/records/activity', { page: params.page ?? 1, pageSize, eventType: params.eventType, agencyId: params.agencyId, actorAppUserId: params.actorAppUserId, from: params.from, to: params.to, ...fixed });

  return (
    <Card className="overflow-hidden">
      {(title || filters) && (
        <Toolbar>
          {title && (
            <div className="mr-2">
              <p className="text-[15px] font-bold text-ink">{title}</p>
              {description && <p className="text-xs text-muted">{description}</p>}
            </div>
          )}
          {filters && (
            <>
              <FilterSelect label="Event" value={params.eventType} onChange={(eventType) => update({ eventType })} options={(types.data?.data ?? []).map((t) => ({ value: t.eventType, label: `${eventLabel(t.eventType)} (${t.count})` }))} />
              {viewer.platform && !fixed.agencyId && (
                <FilterSelect label="Agency" value={params.agencyId} onChange={(agencyId) => update({ agencyId })} options={(agencies.data?.data ?? []).map((a) => ({ value: a.id, label: a.name }))} />
              )}
              {!viewer.platform && !fixed.actorAppUserId && opts.employees.length > 0 && (
                <FilterSelect label="Employee" value={params.actorAppUserId} onChange={(actorAppUserId) => update({ actorAppUserId })} options={opts.employees} />
              )}
              <FilterDateRange label="Date" from={params.from} to={params.to} onChange={update} />
            </>
          )}
        </Toolbar>
      )}
      <div className="p-5">{feed.isLoading ? <p className="text-sm text-muted">Loading…</p> : <Timeline items={feed.data?.data} links={viewer.links} empty="No activity matches." />}</div>
      <Pagination meta={feed.data?.meta} onPage={(page) => update({ page })} />
    </Card>
  );
}

export function ActivityPage() {
  const viewer = useViewer();
  return (
    <>
      <PageHeader
        title="Activity"
        description={viewer.platform ? 'Everything that happened across MyCV: candidates, CVs, reservations, decisions, hiring and guarantees.' : 'Everything that happened on your agency’s candidates, CVs and hirings.'}
      />
      <ActivityFeed />
    </>
  );
}
