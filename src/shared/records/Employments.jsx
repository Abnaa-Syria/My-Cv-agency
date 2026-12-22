import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { UserTick, ArrowRight2, Edit2, Lock1 } from 'iconsax-react';
import { api } from '../api.js';
import { useApi, useAction, useListParams } from '../hooks.js';
import { fmtDate, fmtDateTime, humanize } from '../format.js';
import { Badge, Button, Card, DetailList, EmptyState, ErrorState, PageHeader, StatusBadge, cx } from '../ui/core.jsx';
import { FilterDateRange, FilterSelect, SearchInput, Input, Select, Textarea, useForm } from '../ui/form.jsx';
import { DataTable, Pagination, Toolbar } from '../ui/table.jsx';
import { AuthedAvatar, BackLink, DetailHeader, FileRow, PageSkeleton, Section, Timeline } from '../ui/detail.jsx';
import { useViewer, useFilterOptions, options } from './common.jsx';

const GUARANTEE_LABEL = { NOT_STARTED: 'Not started', ACTIVE: 'In guarantee', COMPLETED: 'Completed', RETURNED: 'Returned' };
const ARRIVAL_LABEL = { AWAITING: 'Awaiting arrival', ARRIVED: 'Arrived', NOT_ARRIVED: 'Didn’t arrive' };

function GuaranteeCell({ e }) {
  if (e.guaranteeOutcome === 'ACTIVE') {
    const pct = Math.min(100, Math.round(((e.guaranteeDay ?? 0) / 90) * 100));
    return (
      <div className="w-32">
        <p className="text-xs font-semibold text-ink">Day {e.guaranteeDay} of 90</p>
        <div className="mt-1 h-1.5 rounded-full bg-line">
          <div className="h-1.5 rounded-full bg-iris-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }
  return <StatusBadge status={e.guaranteeOutcome} />;
}

export function EmploymentsTable({ fixed = {}, urlState = true }) {
  const viewer = useViewer();
  const [urlParams, setUrl] = useListParams();
  const [local, setLocal] = useState({ page: 1, pageSize: 20 });
  const params = urlState ? urlParams : local;
  const update = urlState ? setUrl : (p) => setLocal((s) => ({ ...s, ...p, page: p.page ?? 1 }));
  const supplyOpts = useFilterOptions(viewer, { agencyType: viewer.platform && !fixed.supplyAgencyId ? 'SUPPLY' : null });
  const demandOpts = useFilterOptions({ ...viewer, platform: viewer.platform && !fixed.demandAgencyId }, { agencyType: 'DEMAND' });
  const list = useApi('/records/employments', { ...params, ...fixed });

  return (
    <Card className="overflow-hidden">
      <Toolbar>
        <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Candidate name or code" />
        <FilterSelect label="Arrival" value={params.arrival} onChange={(arrival) => update({ arrival })} options={options(['AWAITING', 'ARRIVED', 'NOT_ARRIVED'], ARRIVAL_LABEL)} />
        <FilterSelect label="Guarantee" value={params.guarantee} onChange={(guarantee) => update({ guarantee })} options={options(['NOT_STARTED', 'ACTIVE', 'COMPLETED', 'RETURNED'], GUARANTEE_LABEL)} />
        {viewer.platform && !fixed.supplyAgencyId && <FilterSelect label="From" value={params.supplyAgencyId} onChange={(v) => update({ supplyAgencyId: v })} options={supplyOpts.agencies} />}
        {viewer.platform && !fixed.demandAgencyId && <FilterSelect label="Hired by" value={params.demandAgencyId} onChange={(v) => update({ demandAgencyId: v })} options={demandOpts.agencies} />}
        <FilterDateRange label="Hired" from={params.from} to={params.to} onChange={update} />
      </Toolbar>
      <DataTable
        columns={[
          {
            key: 'candidate',
            header: 'Worker',
            render: (e) => (
              <div className="flex items-center gap-3">
                <AuthedAvatar path={e.candidate.photoDocId ? `/records/submissions/${e.submissionId}/documents/${e.candidate.photoDocId}/file` : null} name={e.candidate.fullName} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{e.candidate.fullName}</p>
                  <p className="text-xs text-muted">
                    {e.candidate.code} · {e.candidate.professionTitle}
                  </p>
                </div>
              </div>
            ),
          },
          ...(!viewer.supply && !fixed.supplyAgencyId ? [{ key: 'from', header: 'Supply agency', render: (e) => e.supplyAgency?.name }] : []),
          ...(!viewer.demand && !fixed.demandAgencyId ? [{ key: 'to', header: 'Hired by', render: (e) => e.demandAgency?.name }] : []),
          { key: 'hiredAt', header: 'Hired', render: (e) => fmtDate(e.hiredAt) },
          {
            key: 'procedures',
            header: 'Procedures',
            render: (e) => (
              <span className={cx('text-xs font-semibold', e.proceduresDone === e.proceduresTotal ? 'text-success' : 'text-ink')}>
                {e.proceduresDone} of {e.proceduresTotal} done
              </span>
            ),
          },
          { key: 'arrival', header: 'Arrival', render: (e) => <StatusBadge status={e.arrivalStatus} /> },
          { key: 'guarantee', header: 'Guarantee', render: (e) => <GuaranteeCell e={e} /> },
        ]}
        rows={list.data?.data}
        loading={list.isLoading}
        error={list.error}
        onRetry={list.refetch}
        rowHref={(e) => viewer.links.employment(e.id)}
        empty={<EmptyState icon={UserTick} title="No hirings found" description="Confirmed hirings appear here with their procedures and guarantee." />}
      />
      <Pagination meta={list.data?.meta} onPage={(page) => update({ page })} />
    </Card>
  );
}

export function EmploymentsPage() {
  const viewer = useViewer();
  return (
    <>
      <PageHeader title="Hirings" description={viewer.platform ? 'Every confirmed hiring: procedures, arrival and the 90-day guarantee.' : 'Your confirmed hirings: procedures, arrival and the 90-day guarantee.'} />
      <EmploymentsTable />
    </>
  );
}

function ReturnCard({ e, canCorrect }) {
  const r = e.guaranteeReturn;
  const reasons = useApi(canCorrect ? '/lookups/return-reasons' : null, { active: 'true' });
  const [editing, setEditing] = useState(false);
  const f = useForm({ returnDate: r.returnDate.slice(0, 10), returnReasonId: r.returnReason?.id ?? '', reasonText: r.reasonText ?? '', notes: r.notes ?? '' });
  const save = useAction(
    (v) =>
      api.patch(`/records/employments/${e.id}/return`, {
        returnDate: v.returnDate,
        returnReasonId: v.returnReasonId ? Number(v.returnReasonId) : null,
        reasonText: v.reasonText || null,
        notes: v.notes || null,
      }),
    { invalidate: ['/records'], silentError: true, success: 'Return record corrected' },
  );
  return (
    <Section
      title="Return during guarantee"
      description={`Day ${r.dayNumber}${r.correctedAt ? ` · corrected by MyCV ${fmtDate(r.correctedAt)}` : ''}`}
      action={canCorrect && !editing && <Button size="sm" variant="secondary" icon={Edit2} onClick={() => setEditing(true)}>Correct</Button>}
    >
      {!editing ? (
        <DetailList
          items={[
            { label: 'Return date', value: fmtDate(r.returnDate) },
            { label: 'Reason', value: r.returnReason?.labelEn ?? r.reasonText },
            { label: 'Details', value: r.returnReason && r.reasonText, hidden: !(r.returnReason && r.reasonText) },
            { label: 'Notes', value: r.notes },
            { label: 'Recorded', value: `${fmtDateTime(r.recordedAt)}${r.recordedBy ? ` by ${r.recordedBy.fullName}` : ''}` },
          ]}
        />
      ) : (
        <form onSubmit={f.submit(async (v) => (await save.mutateAsync(v), setEditing(false)))} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Input label="Return date" type="date" {...f.bind('returnDate')} />
          <Select label="Reason" placeholder="Other (describe below)" options={(reasons.data?.data ?? []).map((x) => ({ value: x.id, label: x.labelEn }))} {...f.bind('returnReasonId')} />
          <Input label="Reason details" className="sm:col-span-2" {...f.bind('reasonText')} />
          <Textarea label="Notes" className="sm:col-span-2" {...f.bind('notes')} />
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={f.submitting}>
              Save correction
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}

function detailsText(details) {
  if (!details || typeof details !== 'object') return null;
  return Object.entries(details)
    .filter(([, v]) => v !== null && v !== '' && typeof v !== 'object')
    .map(([k, v]) => `${humanize(k.replace(/([A-Z])/g, '_$1').toUpperCase())}: ${v}`)
    .join(' · ');
}

export function EmploymentDetailPage() {
  const { id } = useParams();
  const viewer = useViewer();
  const q = useApi(`/records/employments/${id}`);
  const activity = useApi('/records/activity', { employmentId: id, pageSize: 100 });

  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isLoading) return <PageSkeleton />;
  const e = q.data;
  const base = `/records/employments/${e.id}`;
  const done = e.procedures.filter((p) => p.status === 'COMPLETED').length;

  return (
    <>
      <DetailHeader
        back={<BackLink to="/employments">Hirings</BackLink>}
        photo={<AuthedAvatar path={e.candidate.photoDocId ? `/records/submissions/${e.submissionId}/documents/${e.candidate.photoDocId}/file` : null} name={e.candidate.fullName} size={64} rounded="rounded-2xl" />}
        title={e.candidate.fullName}
        badges={
          <>
            <StatusBadge status={e.arrivalStatus} />
            <Badge tone={e.guaranteeOutcome === 'RETURNED' ? 'error' : e.guaranteeOutcome === 'COMPLETED' ? 'success' : 'iris'}>{GUARANTEE_LABEL[e.guaranteeOutcome]}</Badge>
          </>
        }
        meta={[e.candidate.code, e.candidate.professionTitle, `${e.supplyAgency?.name} → ${e.demandAgency?.name}`, `Hired ${fmtDate(e.hiredAt)}`].join(' · ')}
        actions={
          <>
            {!viewer.demand && (
              <Button to={viewer.links.candidate(e.candidate.id)} variant="secondary" icon={ArrowRight2}>
                  Candidate
                </Button>
            )}
            <Button to={viewer.links.submission(e.submissionId)} variant="secondary" icon={ArrowRight2}>
                Submission
              </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Procedures</p>
          <p className="mt-2 text-[28px] leading-9 font-bold text-ink">{done} / {e.procedures.length}</p>
          <p className="mt-1 text-xs text-muted">Handled by the supply agency</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Arrival</p>
          <p className="mt-2 text-xl leading-9 font-bold text-ink">{ARRIVAL_LABEL[e.arrivalStatus]}</p>
          <p className="mt-1 text-xs text-muted">{e.arrivedAt ? fmtDate(e.arrivedAt) : 'Recorded by the receiving agency'}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Guarantee</p>
          <p className="mt-2 text-xl leading-9 font-bold text-ink">{e.guaranteeOutcome === 'ACTIVE' ? `Day ${e.guaranteeDay} of 90` : GUARANTEE_LABEL[e.guaranteeOutcome]}</p>
          <p className="mt-1 text-xs text-muted">{e.guaranteeStart ? `${fmtDate(e.guaranteeStart)} – ${fmtDate(e.guaranteeEnd)}` : 'Starts on arrival'}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Contract</p>
          <p className="mt-2 truncate text-xl leading-9 font-bold text-ink">{e.contract?.contractReference ?? '—'}</p>
          <p className="mt-1 text-xs text-muted">{e.contract?.position ?? (e.contract?.contractDate ? fmtDate(e.contract.contractDate) : '')}</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="Post-hiring procedures" description="Fingerprint, medical, visa, work permit and flight ticket." padded={false}>
            <div className="divide-y divide-line">
              {e.procedures.map((p) => (
                <div key={p.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 items-center justify-center rounded-full bg-iris-50 text-sm font-bold text-iris-600">{p.order}</span>
                      <div>
                        <p className="font-semibold text-ink">{p.label}</p>
                        <p className="text-xs text-muted">
                          {p.statusDate ? fmtDate(p.statusDate) : `Updated ${fmtDate(p.updatedAt)}`}
                          {p.updatedBy && ` · ${p.updatedBy.fullName}`}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  {p.restricted ? (
                    <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                      <Lock1 size={16} color="currentColor" /> The medical report is restricted. You only see whether this step is done.
                    </p>
                  ) : (
                    <>
                      {detailsText(p.details) && <p className="mt-3 text-sm text-ink">{detailsText(p.details)}</p>}
                      {p.documents.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {p.documents.map((d) => (
                            <FileRow
                              key={d.id}
                              title={d.isCurrent ? 'Current document' : 'Replaced document'}
                              file={d.file}
                              path={`${base}/procedure-documents/${d.id}/file`}
                              viewOnly={viewer.demand}
                              badge={d.access === 'RESTRICTED' && <Badge tone="warning" dot={false}>Restricted</Badge>}
                              note={`${fmtDate(d.createdAt)}${d.uploadedBy ? ` · ${d.uploadedBy.fullName}` : ''}`}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  {p.notes.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {p.notes.map((n) => (
                        <div key={n.id} className="rounded-xl bg-canvas px-3.5 py-2.5 text-sm">
                          <p className="whitespace-pre-line text-ink">{n.body}</p>
                          <p className="mt-1 text-xs text-muted">
                            {n.author.fullName} · {fmtDateTime(n.createdAt)} {n.isInternal && '· internal note'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Section>

          {e.guaranteeReturn && <ReturnCard key={e.guaranteeReturn.correctedAt ?? 'r'} e={e} canCorrect={viewer.canCorrect} />}

          <Section title="Guarantee follow-ups" description="Notes the receiving agency recorded during the 90 days.">
            {e.followUps.length ? (
              <div className="space-y-3">
                {e.followUps.map((f) => (
                  <div key={f.id} className="rounded-xl border border-line p-4">
                    <p className="text-xs font-semibold text-iris-600">Day {f.dayNumber}</p>
                    <p className="mt-1 text-sm whitespace-pre-line text-ink">{f.note}</p>
                    <p className="mt-1 text-xs text-muted">
                      {fmtDateTime(f.recordedAt)}
                      {f.recordedBy && ` · ${f.recordedBy.fullName}`}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">No follow-ups yet.</p>
            )}
          </Section>

          <Section title="Activity">
            <Timeline items={activity.data?.data} links={viewer.links} showSubject={false} />
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Hiring">
            <DetailList
              columns={1}
              items={[
                { label: 'Supply agency', value: viewer.platform ? <Link className="text-iris-600 hover:underline" to={viewer.links.agency(e.supplyAgency.id)}>{e.supplyAgency.name}</Link> : e.supplyAgency?.name },
                { label: 'Receiving agency', value: viewer.platform ? <Link className="text-iris-600 hover:underline" to={viewer.links.agency(e.demandAgency.id)}>{e.demandAgency.name}</Link> : e.demandAgency?.name },
                { label: 'Hiring confirmed', value: `${fmtDateTime(e.hiredAt)}${e.hiredConfirmedBy ? ` by ${e.hiredConfirmedBy.fullName}` : ''}` },
                { label: 'Nationality', value: e.candidate.nationality },
              ]}
            />
          </Section>
          <Section title="Arrival">
            <DetailList
              columns={1}
              items={[
                { label: 'Status', value: <StatusBadge status={e.arrivalStatus} /> },
                { label: 'Arrived on', value: e.arrivedAt && fmtDate(e.arrivedAt), hidden: !e.arrivedAt },
                { label: 'Notes', value: e.arrivalNotes, hidden: !e.arrivalNotes },
                { label: 'Recorded', value: e.arrivalRecordedAt && `${fmtDateTime(e.arrivalRecordedAt)}${e.arrivalRecordedBy ? ` by ${e.arrivalRecordedBy.fullName}` : ''}`, hidden: !e.arrivalRecordedAt },
              ]}
            />
          </Section>
          {e.contract?.hasDocument && (
            <Section title="Contract document">
              <FileRow title={e.contract.contractReference} path={`${base}/contract/file`} viewOnly={viewer.supply} />
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
