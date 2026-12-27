import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Building, Profile2User, Send2, TickCircle } from 'iconsax-react';
import { api } from '../shared/api.js';
import { useApi } from '../shared/hooks.js';
import { Badge, Button, Card, EmptyState, ErrorState, cx } from '../shared/ui/core.jsx';
import { FilterSelect, SearchInput } from '../shared/ui/form.jsx';
import { AuthedAvatar, BackLink } from '../shared/ui/detail.jsx';
import { Modal } from '../shared/ui/overlay.jsx';
import { useOp } from './common.jsx';

const MAX = 50;
const SKIP_REASON = {
  CV_NOT_READY: 'The CV isn’t ready yet',
  NOT_AVAILABLE: 'Not available (already sent or archived)',
  CANDIDATE_NOT_AVAILABLE: 'Not available (already sent or archived)',
  NOT_FOUND: 'Not found',
};

function Step({ n, title, done, children, aside }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex items-center gap-3">
          <span className={cx('flex size-7 items-center justify-center rounded-full text-xs font-bold', done ? 'bg-success text-white' : 'bg-iris-50 text-iris-600')}>
            {done ? <TickCircle size={16} color="currentColor" variant="Bold" /> : n}
          </span>
          <h2 className="text-[15px] font-bold text-ink">{title}</h2>
        </div>
        {aside}
      </div>
      {children}
    </Card>
  );
}

/** Send one or more available candidates to one receiving agency (single or bulk, like the app). */
export function SendCvsPage() {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const preset = sp.get('candidate');
  const [agencyId, setAgencyId] = useState(null);
  const [selected, setSelected] = useState(() => new Set(preset ? [Number(preset)] : []));
  const [agencyQ, setAgencyQ] = useState({ search: '', countryId: '' });
  const [candQ, setCandQ] = useState('');
  const [result, setResult] = useState(null);

  const countries = useApi('/ops/agencies/countries');
  const agencies = useApi('/ops/agencies', { pageSize: 100, search: agencyQ.search, countryId: agencyQ.countryId });
  const candidates = useApi('/ops/candidates', { status: 'AVAILABLE', pageSize: 100, search: candQ });
  const presetCandidate = useApi(preset ? `/ops/candidates/${preset}` : null);

  const agency = agencies.data?.data.find((a) => a.id === agencyId);
  const rows = useMemo(() => {
    const list = candidates.data?.data ?? [];
    const p = presetCandidate.data;
    return p && p.status === 'AVAILABLE' && !list.some((c) => c.id === p.id) ? [p, ...list] : list;
  }, [candidates.data, presetCandidate.data]);

  const send = useOp(() => api.post('/ops/submissions', { demandAgencyId: agencyId, candidateIds: [...selected] }), {
    silentError: false,
    onSuccess: (res) => setResult(res),
  });

  const toggle = (id) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else if (next.size < MAX) next.add(id);
      return next;
    });
  const allShown = rows.length > 0 && rows.every((c) => selected.has(c.id));

  return (
    <>
      <BackLink to="/submissions">Submitted CVs</BackLink>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Send CVs</h1>
          <p className="mt-1 text-sm text-muted">Choose a receiving agency, then the candidates to send. They can reserve each CV for 72 hours.</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Step
            n={1}
            title="Receiving agency"
            done={Boolean(agency)}
            aside={
              <div className="flex flex-wrap gap-2">
                <SearchInput value={agencyQ.search} onChange={(search) => setAgencyQ((q) => ({ ...q, search }))} placeholder="Agency name" className="sm:w-56" />
                <FilterSelect
                  label="Country"
                  value={agencyQ.countryId}
                  onChange={(countryId) => setAgencyQ((q) => ({ ...q, countryId: countryId ?? '' }))}
                  options={(countries.data?.data ?? []).map((c) => ({ value: c.id, label: c.nameEn }))}
                />
              </div>
            }
          >
            {agencies.error ? (
              <ErrorState error={agencies.error} onRetry={agencies.refetch} />
            ) : (agencies.data?.data ?? []).length === 0 && !agencies.isLoading ? (
              <EmptyState icon={Building} title="No receiving agencies found" description="Only active agencies that MyCV allowed to receive CVs appear here." />
            ) : (
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                {(agencies.data?.data ?? []).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAgencyId(a.id)}
                    className={cx(
                      'flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer',
                      a.id === agencyId ? 'border-iris-500 bg-iris-50 ring-4 ring-iris-100' : 'border-line hover:border-iris-300',
                    )}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-iris-500 shadow-sm">
                      <Building size={20} color="currentColor" variant="Bulk" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{a.name}</span>
                      <span className="block truncate text-xs text-muted">{[a.city, a.country?.nameEn].filter(Boolean).join(', ')} · {a.reference}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Step>

          <Step
            n={2}
            title="Candidates"
            done={selected.size > 0}
            aside={<SearchInput value={candQ} onChange={setCandQ} placeholder="Name, code or profession" className="sm:w-64" />}
          >
            {candidates.error ? (
              <ErrorState error={candidates.error} onRetry={candidates.refetch} />
            ) : rows.length === 0 && !candidates.isLoading ? (
              <EmptyState icon={Profile2User} title="No available candidates" description="Only available candidates can be sent. Candidates already with an agency come back when it ends." />
            ) : (
              <div>
                <label className="flex items-center gap-3 border-b border-line px-5 py-3 text-xs font-semibold text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    className="size-[18px] accent-iris-500"
                    checked={allShown}
                    onChange={() => setSelected((s) => (allShown ? new Set([...s].filter((id) => !rows.some((c) => c.id === id))) : new Set([...s, ...rows.map((c) => c.id)].slice(0, MAX))))}
                  />
                  Select all shown
                </label>
                <div className="max-h-[520px] divide-y divide-line overflow-y-auto">
                  {rows.map((c) => (
                    <label key={c.id} className={cx('flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-canvas', selected.has(c.id) && 'bg-iris-50/60')}>
                      <input type="checkbox" className="size-[18px] accent-iris-500" checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
                      <AuthedAvatar path={c.photoDocumentId ? `/ops/candidates/${c.id}/documents/${c.photoDocumentId}/file` : null} name={c.fullName} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{c.fullName}</span>
                        <span className="block truncate text-xs text-muted">
                          {c.code} · {c.professionTitle} · {c.yearsOfExperience} yrs{c.nationality ? ` · ${c.nationality.nameEn}` : ''}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </Step>
        </div>

        <div>
          <Card className="sticky top-6 p-5">
            <h2 className="text-[15px] font-bold text-ink">Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Send to</dt>
                <dd className="text-right font-semibold text-ink">{agency?.name ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Candidates</dt>
                <dd className="font-semibold text-ink">
                  {selected.size}
                  {selected.size >= MAX && <span className="ml-1 text-xs font-normal text-muted">(max {MAX})</span>}
                </dd>
              </div>
            </dl>
            <Button className="mt-5 w-full" icon={Send2} disabled={!agencyId || !selected.size} loading={send.isPending} onClick={() => send.mutate()}>
              Send {selected.size > 1 ? `${selected.size} CVs` : 'CV'}
            </Button>
            <p className="mt-3 text-xs text-muted">The agency’s team is notified right away. You’ll see what they do with each CV under Submitted CVs.</p>
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(result)}
        onClose={() => navigate('/submissions')}
        title={`${result?.submitted.length ?? 0} CV${result?.submitted.length === 1 ? '' : 's'} sent to ${agency?.name ?? 'the agency'}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => (setResult(null), setSelected(new Set()))}>
              Send more
            </Button>
            <Button onClick={() => navigate('/submissions')}>Go to Submitted CVs</Button>
          </>
        }
      >
        {result?.skipped?.length ? (
          <div>
            <p className="text-sm text-muted">These weren’t sent:</p>
            <ul className="mt-2 space-y-1.5">
              {result.skipped.map((s) => {
                const c = rows.find((x) => x.id === s.candidateId);
                return (
                  <li key={s.candidateId} className="flex items-center justify-between gap-3 rounded-lg bg-canvas px-3 py-2 text-sm">
                    <span className="font-semibold text-ink">{c?.fullName ?? s.fullName ?? `#${s.candidateId}`}</span>
                    <Badge tone="warning" dot={false}>{SKIP_REASON[s.reason] ?? s.reason}</Badge>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-muted">Every selected CV was sent.</p>
        )}
      </Modal>
    </>
  );
}
