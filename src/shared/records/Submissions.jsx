import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Send2, Eye, DocumentDownload, Back, ArrowRight2 } from 'iconsax-react';
import { api } from '../api.js';
import { useApi, useAction, useListParams } from '../hooks.js';
import { fmtDate, fmtDateTime, fmtRelative, humanize } from '../format.js';
import { openFile, downloadFile } from '../files.js';
import { Badge, Button, Card, DetailList, EmptyState, ErrorState, PageHeader, StatusBadge } from '../ui/core.jsx';
import { FilterDateRange, FilterSelect, SearchInput, Textarea, useForm } from '../ui/form.jsx';
import { DataTable, Pagination, Toolbar } from '../ui/table.jsx';
import { Modal } from '../ui/overlay.jsx';
import { AuthedAvatar, BackLink, DetailHeader, FileRow, PageSkeleton, Section, Stepper, Timeline } from '../ui/detail.jsx';
import { useViewer, useFilterOptions, SUBMISSION_STATUS, SUBMISSION_LABEL, options, pipelineSearchHint } from './common.jsx';
import { Slot } from '../extensions.jsx';

const DOC_LABEL = { PHOTO: 'Personal photo', PASSPORT_IMAGE: 'Passport', PASSPORT_COPY: 'Passport copy', SUPPORTING: 'Supporting document' };
const END_LABEL = { SELECTED: 'Ended: selected', REJECTED: 'Ended: rejected', EXPIRED: 'Expired after 72 hours', RELEASED: 'Released early' };

export const submissionsTitle = (viewer) => (viewer.supply ? 'Submitted CVs' : viewer.demand ? 'Received CVs' : 'Submissions');

function ReservationCell({ r }) {
  if (!r) return <span className="text-subtle">—</span>;
  const left = new Date(r.expiresAt) - Date.now();
  const hours = Math.max(0, Math.floor(left / 3600000));
  return (
    <span className="text-xs">
      <span className={hours < 12 ? 'font-semibold text-warning' : 'font-semibold text-ink'}>{left > 0 ? `${hours}h left` : 'Expiring'}</span>
      {r.reservedBy && <span className="block text-muted">{r.reservedBy.fullName}</span>}
    </span>
  );
}

export function SubmissionsTable({ fixed = {}, urlState = true }) {
  const viewer = useViewer();
  const [urlParams, setUrl] = useListParams();
  const [local, setLocal] = useState({ page: 1, pageSize: 20 });
  const params = urlState ? urlParams : local;
  const update = urlState ? setUrl : (p) => setLocal((s) => ({ ...s, ...p, page: p.page ?? 1 }));
  const supplyOpts = useFilterOptions(viewer, { agencyType: viewer.platform && !fixed.supplyAgencyId ? 'SUPPLY' : null });
  const demandOpts = useFilterOptions({ ...viewer, platform: viewer.platform && !fixed.demandAgencyId }, { agencyType: 'DEMAND' });
  const list = useApi('/records/submissions', { ...params, ...fixed });
  const employeeFilter = viewer.supply ? 'submittedById' : 'reservedById';

  return (
    <Card className="overflow-hidden">
      <Toolbar>
        <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder={pipelineSearchHint(viewer)} />
        <FilterSelect label="Status" value={params.status} onChange={(status) => update({ status })} options={options(SUBMISSION_STATUS, SUBMISSION_LABEL)} />
        {viewer.platform && !fixed.supplyAgencyId && <FilterSelect label="From" value={params.supplyAgencyId} onChange={(v) => update({ supplyAgencyId: v })} options={supplyOpts.agencies} />}
        {viewer.platform && !fixed.demandAgencyId && <FilterSelect label="To" value={params.demandAgencyId} onChange={(v) => update({ demandAgencyId: v })} options={demandOpts.agencies} />}
        {!viewer.platform && !fixed[employeeFilter] && supplyOpts.employees.length > 0 && (
          <FilterSelect label={viewer.supply ? 'Sent by' : 'Reserved by'} value={params[employeeFilter]} onChange={(v) => update({ [employeeFilter]: v })} options={supplyOpts.employees} />
        )}
        <FilterDateRange label="Submitted" from={params.from} to={params.to} onChange={update} />
        <FilterSelect value={params.sort ?? 'newest'} onChange={(sort) => update({ sort })} options={[{ value: 'oldest', label: 'Oldest first' }]} allLabel="Newest first" />
      </Toolbar>
      <DataTable
        columns={[
          {
            key: 'candidate',
            header: 'Candidate',
            render: (s) => (
              <div className="flex items-center gap-3">
                <AuthedAvatar path={s.candidate.photoDocId ? `/records/submissions/${s.id}/documents/${s.candidate.photoDocId}/file` : null} name={s.candidate.fullName} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{s.candidate.fullName}</p>
                  <p className="text-xs text-muted">
                    {s.candidate.code} · {s.candidate.professionTitle}
                  </p>
                </div>
              </div>
            ),
          },
          ...(!viewer.supply && !fixed.supplyAgencyId ? [{ key: 'from', header: 'From', render: (s) => s.supplyAgency?.name }] : []),
          ...(!viewer.demand && !fixed.demandAgencyId ? [{ key: 'to', header: 'Sent to', render: (s) => s.demandAgency?.name }] : []),
          ...(viewer.supply || viewer.platform ? [{ key: 'by', header: 'Sent by', render: (s) => <span className="text-muted">{s.submittedBy?.fullName}</span> }] : []),
          { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} labels={SUBMISSION_LABEL} /> },
          { key: 'res', header: 'Reservation', render: (s) => <ReservationCell r={s.reservation} /> },
          { key: 'decision', header: 'Decision', render: (s) => (s.decision ? <span className="text-xs">{humanize(s.decision.type)}{s.decision.reason && <span className="block text-muted">{s.decision.reason}</span>}</span> : <span className="text-subtle">—</span>) },
          { key: 'submittedAt', header: 'Submitted', render: (s) => <span className="text-muted" title={fmtDateTime(s.submittedAt)}>{fmtRelative(s.submittedAt)}</span> },
        ]}
        rows={list.data?.data}
        loading={list.isLoading}
        error={list.error}
        onRetry={list.refetch}
        rowHref={(s) => viewer.links.submission(s.id)}
        empty={<EmptyState icon={Send2} title="No CVs found" description="Try another search or filter." />}
      />
      <Pagination meta={list.data?.meta} onPage={(page) => update({ page })} />
    </Card>
  );
}

export function SubmissionsPage() {
  const viewer = useViewer();
  const description = viewer.supply
    ? 'Every CV your team sent, and what each receiving agency did with it.'
    : viewer.demand
      ? 'Every CV supply agencies sent you, with reservations, decisions and hiring.'
      : 'Every CV sent from a supply agency to a receiving agency.';
  return (
    <>
      <PageHeader title={submissionsTitle(viewer)} description={description} actions={<Slot name="SubmissionsActions" />} />
      <SubmissionsTable />
    </>
  );
}

function ReleaseDialog({ open, onClose, submissionId }) {
  const f = useForm({ reason: '' });
  const release = useAction((v) => api.post(`/records/submissions/${submissionId}/release`, v), {
    invalidate: ['/records'],
    silentError: true,
    success: 'Reservation ended. Both agencies were notified.',
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="End this reservation?"
      description="The CV goes back to the supply agency and the candidate becomes available again. Both agencies get a notification with your reason."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" type="submit" form="release-form">
            End reservation
          </Button>
        </>
      }
    >
      <form id="release-form" onSubmit={f.submit(async (v) => (await release.mutateAsync(v), onClose()))} noValidate>
        <Textarea label="Reason" required rows={3} {...f.bind('reason')} />
      </form>
    </Modal>
  );
}

export function SubmissionDetailPage() {
  const { id } = useParams();
  const viewer = useViewer();
  const [releasing, setReleasing] = useState(false);
  const q = useApi(`/records/submissions/${id}`);
  const activity = useApi('/records/activity', { submissionId: id, pageSize: 100 });

  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isLoading) return <PageSkeleton />;
  const s = q.data;
  const c = s.candidate;
  const base = `/records/submissions/${s.id}`;
  const active = s.reservations.find((r) => !r.endedAt);
  const candidateLink = !viewer.demand ? viewer.links.candidate(c.id) : null;

  return (
    <>
      <DetailHeader
        back={<BackLink to="/submissions">{submissionsTitle(viewer)}</BackLink>}
        photo={<AuthedAvatar path={c.photoDocId && s.filesAvailable ? `${base}/documents/${c.photoDocId}/file` : null} name={c.fullName} size={64} rounded="rounded-2xl" />}
        title={c.fullName}
        badges={<StatusBadge status={s.status} labels={SUBMISSION_LABEL} />}
        meta={[c.code, c.professionTitle, `${s.supplyAgency?.name} → ${s.demandAgency?.name}`, `Submitted ${fmtDate(s.submittedAt)}`].join(' · ')}
        actions={
          <>
            {s.cv?.file && s.filesAvailable && (
              <>
                <Button variant="secondary" icon={Eye} onClick={() => openFile(`${base}/cv/file`)}>
                  View CV
                </Button>
                <Button variant="secondary" icon={DocumentDownload} onClick={() => downloadFile(`${base}/cv/file`, `${c.code}-CV-v${s.cv.version}.pdf`)}>
                  Download
                </Button>
              </>
            )}
            {candidateLink && (
              <Button to={candidateLink} variant="secondary" icon={ArrowRight2}>
                  Candidate
                </Button>
            )}
            {s.employment && (
              <Button to={viewer.links.employment(s.employment.id)} icon={ArrowRight2}>Hiring record</Button>
            )}
            {viewer.canCorrect && s.status === 'RESERVED' && (
              <Button variant="danger-ghost" icon={Back} onClick={() => setReleasing(true)}>
                End reservation
              </Button>
            )}
          </>
        }
      />

      {!s.filesAvailable && (
        <div className="mb-6 rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-muted">This CV went back to the supply agency, so its files are no longer available to you.</div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title="Candidate">
            <DetailList
              columns={3}
              items={[
                { label: 'Profession', value: c.professionTitle },
                { label: 'Experience', value: `${c.yearsOfExperience} years` },
                { label: 'Nationality', value: c.nationality },
                { label: 'Residence', value: c.residenceCountry },
                { label: 'Date of birth', value: c.dateOfBirth && fmtDate(c.dateOfBirth) },
                { label: 'Current status', value: humanize(c.status) },
                { label: 'Phone', value: c.phone, hidden: c.phone === undefined },
                { label: 'Email', value: c.email, hidden: c.email === undefined },
              ]}
            />
            {c.skills.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {c.skills.map((k) => (
                  <Badge key={k} tone="iris" dot={false}>
                    {k}
                  </Badge>
                ))}
              </div>
            )}
          </Section>

          <Section title="Reservations" description="Each reservation holds the CV for 72 hours.">
            {s.reservations.length ? (
              <div className="divide-y divide-line">
                {s.reservations.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {fmtDateTime(r.startedAt)} {r.reservedBy && <span className="font-normal text-muted">by {r.reservedBy.fullName}</span>}
                      </p>
                      <p className="text-xs text-muted">
                        {r.endedAt ? `${END_LABEL[r.endReason] ?? humanize(r.endReason)} · ${fmtDateTime(r.endedAt)}` : `Running until ${fmtDateTime(r.expiresAt)}`}
                        {r.releaseReason && ` · ${r.releaseReason}`}
                      </p>
                    </div>
                    {!r.endedAt ? <Badge tone="warning">Active</Badge> : <Badge tone="neutral">Ended</Badge>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">Not reserved yet.</p>
            )}
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Decision">
              {s.decision ? (
                <DetailList
                  columns={1}
                  items={[
                    { label: 'Decision', value: <StatusBadge status={s.decision.type} /> },
                    { label: 'Reason', value: s.decision.reason, hidden: !s.decision.reason },
                    { label: 'Notes', value: s.decision.notes, hidden: !s.decision.notes },
                    { label: 'Decided', value: `${fmtDateTime(s.decision.decidedAt)}${s.decision.decidedBy ? ` by ${s.decision.decidedBy.fullName}` : ''}` },
                  ]}
                />
              ) : (
                <p className="text-sm text-muted">No decision yet.</p>
              )}
            </Section>
            <Section title="Sponsor">
              {s.sponsor ? (
                s.sponsor.sponsorName ? (
                  <DetailList
                    columns={1}
                    items={[
                      { label: 'Sponsor name', value: s.sponsor.sponsorName },
                      { label: 'ID number', value: s.sponsor.sponsorIdNumber },
                      { label: 'Date of birth', value: s.sponsor.sponsorDob && fmtDate(s.sponsor.sponsorDob) },
                      { label: 'Contact phone', value: s.sponsor.contactPhone },
                      { label: 'Notes', value: s.sponsor.notes, hidden: !s.sponsor.notes },
                      { label: 'Recorded', value: `${fmtDateTime(s.sponsor.recordedAt)}${s.sponsor.recordedBy ? ` by ${s.sponsor.recordedBy.fullName}` : ''}` },
                    ]}
                  />
                ) : (
                  <p className="text-sm text-muted">Recorded by the receiving agency on {fmtDate(s.sponsor.recordedAt)}. The sponsor’s details stay with them.</p>
                )
              ) : (
                <p className="text-sm text-muted">Not recorded yet.</p>
              )}
            </Section>
          </div>

          <Section title="Contract">
            {s.contract ? (
              <>
                <DetailList
                  columns={3}
                  items={[
                    { label: 'Reference', value: s.contract.contractReference },
                    { label: 'Contract date', value: s.contract.contractDate && fmtDate(s.contract.contractDate) },
                    { label: 'Position', value: s.contract.position },
                    { label: 'Notes', value: s.contract.notes, hidden: !s.contract.notes },
                    { label: 'Recorded', value: `${fmtDateTime(s.contract.recordedAt)}${s.contract.recordedBy ? ` by ${s.contract.recordedBy.fullName}` : ''}` },
                  ]}
                />
                {s.contract.document && s.filesAvailable && (
                  <div className="mt-4">
                    <FileRow title="Contract document" file={s.contract.document} path={`${base}/contract/file`} viewOnly={viewer.supply} />
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted">Not recorded yet.</p>
            )}
          </Section>

          <Section title="Documents" description={viewer.demand ? 'View only. Every opening is recorded.' : undefined}>
            <div className="space-y-2">
              {s.cv?.file && s.filesAvailable && (
                <FileRow title={`CV (version ${s.cv.version} as sent)`} file={s.cv.file} path={`${base}/cv/file`} badge={s.latestCv && <Badge tone="warning" dot={false}>v{s.latestCv.version} is newer</Badge>} />
              )}
              {c.documents.map((d) => (
                <FileRow key={d.id} title={d.label || DOC_LABEL[d.type] || humanize(d.type)} file={d.file} path={`${base}/documents/${d.id}/file`} viewOnly={viewer.demand} />
              ))}
              {!c.documents.length && !s.cv?.file && <p className="text-sm text-muted">No files available.</p>}
            </div>
          </Section>

          <Section title="Activity">
            <Timeline items={activity.data?.data} links={viewer.links} showSubject={false} />
          </Section>
        </div>

        <div className="space-y-6">
          <Slot name="SubmissionPanel" s={s} />
          <Section title="Progress" description={`Step ${Math.min(s.progress.current, s.progress.total)} of ${s.progress.total}`}>
            <Stepper stages={s.progress.stages} />
          </Section>
          <Section title="Details">
            <DetailList
              columns={1}
              items={[
                { label: 'Supply agency', value: viewer.platform ? <Link className="text-iris-600 hover:underline" to={viewer.links.agency(s.supplyAgency.id)}>{s.supplyAgency.name}</Link> : s.supplyAgency?.name },
                { label: 'Receiving agency', value: viewer.platform ? <Link className="text-iris-600 hover:underline" to={viewer.links.agency(s.demandAgency.id)}>{s.demandAgency.name}</Link> : s.demandAgency?.name },
                {
                  label: 'Sent by',
                  value: s.submittedBy && (viewer.platform || viewer.supply ? <Link className="text-iris-600 hover:underline" to={viewer.links.employee(s.supplyAgency.id, s.submittedBy.id)}>{s.submittedBy.fullName}</Link> : s.submittedBy.fullName),
                  hidden: !s.submittedBy,
                },
                { label: 'Submitted', value: fmtDateTime(s.submittedAt) },
                { label: 'Batch', value: s.batch && `#${s.batch.id} · ${s.batch.requestedCount} CV(s)` , hidden: !s.batch },
                { label: 'Closed', value: s.closedAt && fmtDateTime(s.closedAt), hidden: !s.closedAt },
                { label: 'Active reservation', value: active && `Until ${fmtDateTime(active.expiresAt)}`, hidden: !active },
              ]}
            />
          </Section>
        </div>
      </div>
      {viewer.canCorrect && <ReleaseDialog open={releasing} onClose={() => setReleasing(false)} submissionId={s.id} />}
    </>
  );
}
