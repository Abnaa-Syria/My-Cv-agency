import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Profile2User, Archive, ArchiveTick, Refresh, DocumentDownload, Eye } from 'iconsax-react';
import { api } from '../api.js';
import { useApi, useAction, useListParams } from '../hooks.js';
import { fmtDate, fmtDateTime, fmtNumber, humanize } from '../format.js';
import { openFile, downloadFile } from '../files.js';
import { Badge, Button, Card, DetailList, EmptyState, ErrorState, PageHeader, StatusBadge, Tabs, cx } from '../ui/core.jsx';
import { FilterDateRange, FilterSelect, SearchInput } from '../ui/form.jsx';
import { DataTable, Pagination, Toolbar } from '../ui/table.jsx';
import { useConfirm } from '../ui/overlay.jsx';
import { AuthedAvatar, BackLink, DetailHeader, FileRow, PageSkeleton, Section, Timeline } from '../ui/detail.jsx';
import { useViewer, useFilterOptions, CANDIDATE_STATUS, SUBMISSION_LABEL, options } from './common.jsx';
import { Slot } from '../extensions.jsx';

const DOC_LABEL = { PHOTO: 'Personal photo', PASSPORT_IMAGE: 'Passport', PASSPORT_COPY: 'Passport copy', SUPPORTING: 'Supporting document' };
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'experience', label: 'Most experienced' },
];

/** Candidates table. fixed: filters that can't change (e.g. one agency's or one employee's candidates). */
export function CandidatesTable({ fixed = {}, urlState = true }) {
  const viewer = useViewer();
  const [urlParams, setUrl] = useListParams();
  const [local, setLocal] = useState({ page: 1, pageSize: 20 });
  const params = urlState ? urlParams : local;
  const update = urlState ? setUrl : (p) => setLocal((s) => ({ ...s, ...p, page: p.page ?? 1 }));
  const opts = useFilterOptions(viewer, { agencyType: !fixed.supplyAgencyId ? 'SUPPLY' : null });
  const professions = useApi(viewer.platform ? '/lookups/professions' : null);
  const countries = useApi(viewer.platform ? '/lookups/countries' : null);
  const list = useApi('/records/candidates', { ...params, ...fixed });

  return (
    <Card className="overflow-hidden">
      <Toolbar>
        <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Name, code, phone or passport no." />
        <FilterSelect label="Status" value={params.status} onChange={(status) => update({ status })} options={options(CANDIDATE_STATUS)} />
        {viewer.platform && !fixed.supplyAgencyId && <FilterSelect label="Agency" value={params.supplyAgencyId} onChange={(v) => update({ supplyAgencyId: v })} options={opts.agencies} />}
        {!viewer.platform && !fixed.createdById && opts.employees.length > 0 && (
          <FilterSelect label="Added by" value={params.createdById} onChange={(v) => update({ createdById: v })} options={opts.employees} />
        )}
        {viewer.platform && (
          <>
            <FilterSelect label="Profession" value={params.professionId} onChange={(v) => update({ professionId: v })} options={(professions.data?.data ?? []).map((p) => ({ value: p.id, label: p.nameEn }))} />
            <FilterSelect label="Nationality" value={params.nationalityId} onChange={(v) => update({ nationalityId: v })} options={(countries.data?.data ?? []).map((c) => ({ value: c.id, label: c.nameEn }))} />
          </>
        )}
        <FilterDateRange label="Added" from={params.from} to={params.to} onChange={update} />
        <FilterSelect value={params.sort ?? 'newest'} onChange={(sort) => update({ sort })} options={SORTS.slice(1)} allLabel={SORTS[0].label} />
      </Toolbar>
      <DataTable
        columns={[
          {
            key: 'name',
            header: 'Candidate',
            render: (c) => (
              <div className="flex items-center gap-3">
                <AuthedAvatar path={c.photoDocId ? `/records/candidates/${c.id}/documents/${c.photoDocId}/file` : null} name={c.fullName} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{c.fullName}</p>
                  <p className="text-xs text-muted">{c.code}</p>
                </div>
              </div>
            ),
          },
          { key: 'profession', header: 'Profession', render: (c) => <span className="text-ink">{c.professionTitle}</span> },
          { key: 'exp', header: 'Experience', align: 'right', render: (c) => <span className="tabular-nums">{c.yearsOfExperience} yrs</span> },
          { key: 'nationality', header: 'Nationality', render: (c) => c.nationality ?? <span className="text-subtle">—</span> },
          ...(viewer.platform && !fixed.supplyAgencyId ? [{ key: 'agency', header: 'Agency', render: (c) => c.supplyAgency?.name }] : []),
          ...(!fixed.createdById ? [{ key: 'by', header: 'Added by', render: (c) => <span className="text-muted">{c.createdBy?.fullName}</span> }] : []),
          { key: 'subs', header: 'Sent', align: 'right', render: (c) => <span className="tabular-nums">{fmtNumber(c.submissionsCount)}</span> },
          { key: 'cv', header: 'CV', render: (c) => (c.cv ? <span className="text-xs text-muted">v{c.cv.version} · {humanize(c.cv.status)}</span> : <span className="text-subtle">—</span>) },
          { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
          { key: 'createdAt', header: 'Added', render: (c) => <span className="text-muted">{fmtDate(c.createdAt)}</span> },
        ]}
        rows={list.data?.data}
        loading={list.isLoading}
        error={list.error}
        onRetry={list.refetch}
        rowHref={(c) => viewer.links.candidate(c.id)}
        empty={<EmptyState icon={Profile2User} title="No candidates found" description="Try another search or filter." />}
      />
      <Pagination meta={list.data?.meta} onPage={(page) => update({ page })} />
    </Card>
  );
}

export function CandidatesPage() {
  const viewer = useViewer();
  return (
    <>
      <PageHeader title="Candidates" description={viewer.platform ? 'Every candidate added by supply agencies.' : 'Every candidate your team added, with their CVs and where they were sent.'} actions={<Slot name="CandidatesActions" />} />
      <CandidatesTable />
    </>
  );
}

export function CandidateDetailPage() {
  const { id } = useParams();
  const viewer = useViewer();
  const confirm = useConfirm();
  const [sp] = useSearchParams();
  const [tab, setTab] = useState(sp.get('tab') ?? 'profile');
  const q = useApi(`/records/candidates/${id}`);
  const activity = useApi('/records/activity', { candidateId: id, pageSize: 100 });
  const inv = [`/records/candidates/${id}`, '/records/candidates', '/records/activity'];
  const archive = useAction((path) => api.post(`/records/candidates/${id}/${path}`), { invalidate: inv, success: (_d, p) => (p === 'archive' ? 'Candidate archived' : 'Candidate restored') });
  const regen = useAction(() => api.post(`/records/candidates/${id}/cv/regenerate`), { invalidate: inv, success: (d) => `CV version ${d.version} generated` });

  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isLoading) return <PageSkeleton />;
  const c = q.data;
  const base = `/records/candidates/${c.id}`;
  const latest = c.cvs[0];

  return (
    <>
      <DetailHeader
        back={<BackLink to="/candidates">Candidates</BackLink>}
        photo={<AuthedAvatar path={c.photoDocId ? `${base}/documents/${c.photoDocId}/file` : null} name={c.fullName} size={64} rounded="rounded-2xl" />}
        title={c.fullName}
        badges={<StatusBadge status={c.status} />}
        meta={[c.code, c.professionTitle, viewer.platform && c.supplyAgency?.name, `Added ${fmtDate(c.createdAt)}`].filter(Boolean).join(' · ')}
        actions={
          <>
            <Slot name="CandidateActions" c={c} />
            {latest?.file && (
              <>
                <Button variant="secondary" icon={Eye} onClick={() => openFile(`${base}/cvs/${latest.id}/file`)}>
                  View CV
                </Button>
                <Button variant="secondary" icon={DocumentDownload} onClick={() => downloadFile(`${base}/cvs/${latest.id}/file`, `${c.code}-CV-v${latest.version}.pdf`)}>
                  Download CV
                </Button>
              </>
            )}
            {viewer.canCorrect && (
              <>
                <Button variant="secondary" icon={Refresh} loading={regen.isPending} onClick={() => regen.mutate()}>
                  Regenerate CV
                </Button>
                {c.status === 'AVAILABLE' && (
                  <Button
                    variant="danger-ghost"
                    icon={Archive}
                    onClick={async () =>
                      (await confirm({ title: `Archive ${c.fullName}?`, body: 'The supply agency can’t submit an archived candidate until it’s restored.', confirmLabel: 'Archive', danger: true })) && archive.mutate('archive')
                    }
                  >
                    Archive
                  </Button>
                )}
                {c.status === 'ARCHIVED' && (
                  <Button variant="secondary" icon={ArchiveTick} onClick={() => archive.mutate('restore')}>
                    Restore
                  </Button>
                )}
              </>
            )}
          </>
        }
      />

      <Tabs
        className="mb-5 w-fit"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'profile', label: 'Profile' },
          { value: 'documents', label: 'Documents & CVs', count: c.documents.length + c.cvs.length },
          { value: 'submissions', label: 'Submissions', count: c.submissions.length },
          { value: 'activity', label: 'Activity', count: activity.data?.meta.total },
        ]}
      />

      {tab === 'profile' && (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Section title="Personal details">
              <DetailList
                columns={3}
                items={[
                  { label: 'Full name', value: c.fullName },
                  { label: 'Candidate code', value: c.code },
                  { label: 'Date of birth', value: c.dateOfBirth && fmtDate(c.dateOfBirth) },
                  { label: 'Passport number', value: c.passportNumber },
                  { label: 'Nationality', value: c.nationality?.nameEn },
                  { label: 'Country of residence', value: c.residenceCountry?.nameEn },
                  { label: 'Phone', value: c.phone },
                  { label: 'Email', value: c.email },
                ]}
              />
            </Section>
            <Section title="Professional profile">
              <DetailList
                columns={3}
                items={[
                  { label: 'Profession (on the CV)', value: c.professionTitle },
                  { label: 'Profession (list)', value: c.profession?.nameEn },
                  { label: 'Years of experience', value: `${c.yearsOfExperience}` },
                ]}
              />
              <div className="mt-5">
                <p className="text-xs font-medium text-muted">Skills</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {c.skills.length ? c.skills.map((s) => <Badge key={s} tone="iris" dot={false}>{s}</Badge>) : <span className="text-sm text-subtle">None listed</span>}
                </div>
              </div>
              <div className="mt-5">
                <p className="text-xs font-medium text-muted">Qualifications</p>
                <p className="mt-1 text-sm whitespace-pre-line text-ink">{c.qualifications || '—'}</p>
              </div>
            </Section>
          </div>
          <div className="space-y-6">
            <Section title="Record">
              <DetailList
                columns={1}
                items={[
                  { label: 'Supply agency', value: viewer.platform && c.supplyAgency ? <Link className="text-iris-600 hover:underline" to={viewer.links.agency(c.supplyAgency.id)}>{c.supplyAgency.name}</Link> : c.supplyAgency?.name },
                  {
                    label: 'Added by',
                    value: c.createdBy && (
                      <Link className="text-iris-600 hover:underline" to={viewer.links.employee(c.supplyAgency.id, c.createdBy.id)}>
                        {c.createdBy.fullName}
                      </Link>
                    ),
                  },
                  { label: 'Added on', value: fmtDateTime(c.createdAt) },
                  { label: 'Last updated', value: fmtDateTime(c.updatedAt) },
                  { label: 'Archived on', value: c.archivedAt && fmtDateTime(c.archivedAt), hidden: !c.archivedAt },
                  { label: 'Latest CV', value: latest ? `Version ${latest.version} · ${humanize(latest.status)}` : 'Not generated' },
                ]}
              />
            </Section>
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Slot name="CandidateDocumentsPanel" c={c} />
          <Section title="Documents" description="The passport stays private: it’s never printed on the CV.">
            <div className="space-y-2">
              {c.documents.map((d) => (
                <FileRow
                  key={d.id}
                  title={d.label || DOC_LABEL[d.type] || humanize(d.type)}
                  file={d.file}
                  path={`${base}/documents/${d.id}/file`}
                  badge={d.isPrivate && <Badge tone="warning" dot={false}>Private</Badge>}
                  note={`Added ${fmtDate(d.createdAt)}`}
                />
              ))}
              {!c.documents.length && <p className="py-6 text-center text-sm text-muted">No documents</p>}
            </div>
          </Section>
          <Section title="CV versions" description="A new version is generated whenever the candidate’s details change.">
            <div className="space-y-2">
              {c.cvs.map((cv, i) => (
                <FileRow
                  key={cv.id}
                  title={`CV version ${cv.version}`}
                  file={cv.file}
                  path={cv.file ? `${base}/cvs/${cv.id}/file` : null}
                  badge={i === 0 ? <Badge tone="success" dot={false}>Latest</Badge> : cv.status !== 'READY' && <StatusBadge status={cv.status} />}
                  note={cv.error ? `Failed: ${cv.error}` : `Generated ${fmtDateTime(cv.generatedAt ?? cv.createdAt)}`}
                />
              ))}
              {!c.cvs.length && <p className="py-6 text-center text-sm text-muted">No CV yet</p>}
            </div>
          </Section>
        </div>
      )}

      {tab === 'submissions' && (
        <Card className="overflow-hidden">
          <DataTable
            columns={[
              { key: 'agency', header: 'Receiving agency', render: (s) => <span className="font-semibold text-ink">{s.demandAgency?.name}</span> },
              { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} labels={SUBMISSION_LABEL} /> },
              { key: 'submittedAt', header: 'Submitted', render: (s) => fmtDateTime(s.submittedAt) },
              { key: 'by', header: 'By', render: (s) => <span className="text-muted">{s.submittedBy?.fullName}</span> },
              { key: 'res', header: 'Reservations', align: 'right', render: (s) => fmtNumber(s.reservationsCount) },
              {
                key: 'outcome',
                header: 'Outcome',
                render: (s) =>
                  s.employment ? (
                    <span className="text-success">Hired {fmtDate(s.employment.hiredAt)}</span>
                  ) : s.decision ? (
                    <span className={cx(s.decision.type === 'REJECTED' ? 'text-error' : 'text-ink')}>
                      {humanize(s.decision.type)}
                      {s.decision.reason && ` · ${s.decision.reason}`}
                    </span>
                  ) : (
                    <span className="text-muted">{SUBMISSION_LABEL[s.status]}</span>
                  ),
              },
            ]}
            rows={c.submissions}
            rowHref={(s) => viewer.links.submission(s.id)}
            empty={<EmptyState icon={Profile2User} title="Not submitted yet" />}
          />
        </Card>
      )}

      {tab === 'activity' && (
        <Section title="Activity" description="Everything that happened to this candidate, newest first.">
          <Timeline items={activity.data?.data} links={viewer.links} showSubject={false} />
        </Section>
      )}
    </>
  );
}
