import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Back, CloseCircle, Edit2, Timer1, TickCircle, UserTick, Add, DocumentText } from 'iconsax-react';
import { api } from '../shared/api.js';
import { useApi } from '../shared/hooks.js';
import { fmtDate, fmtDateTime } from '../shared/format.js';
import { Button, cx } from '../shared/ui/core.jsx';
import { Input, Select, Textarea, useForm } from '../shared/ui/form.jsx';
import { Modal, useConfirm } from '../shared/ui/overlay.jsx';
import { Section } from '../shared/ui/detail.jsx';
import { FileDrop, useOp, useOps, dayOf, apiDay } from './common.jsx';

function hoursLeft(expiresAt) {
  const ms = new Date(expiresAt) - Date.now();
  if (ms <= 0) return 'expiring now';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h >= 1 ? `${h}h ${m}m left` : `${m}m left`;
}

function RejectDialog({ open, onClose, id, reasons }) {
  const f = useForm({ rejectionReasonId: '', notes: '' });
  const reject = useOp((v) => api.post(`/ops/incoming/${id}/decision`, { type: 'REJECTED', rejectionReasonId: Number(v.rejectionReasonId), ...(v.notes.trim() && { notes: v.notes.trim() }) }), {
    silentError: true,
    success: 'Candidate rejected. The CV went back to the supply agency.',
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reject this candidate?"
      description="The supply agency sees your reason, and the candidate becomes available to other agencies."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" type="submit" form="reject-form" loading={f.submitting}>
            Reject
          </Button>
        </>
      }
    >
      <form
        id="reject-form"
        noValidate
        className="space-y-4"
        onSubmit={f.submit(async (v) => {
          if (!v.rejectionReasonId) return f.setErrors({ rejectionReasonId: 'Choose a reason' });
          await reject.mutateAsync(v);
          onClose();
        })}
      >
        <Select label="Reason" required placeholder="Choose a reason" options={reasons.map((r) => ({ value: r.id, label: r.labelEn }))} {...f.bind('rejectionReasonId')} />
        <Textarea label="Notes" hint="Optional" rows={3} {...f.bind('notes')} />
      </form>
    </Modal>
  );
}

function ReleaseDialog({ open, onClose, id }) {
  const f = useForm({ reason: '' });
  const release = useOp((v) => api.post(`/ops/incoming/${id}/release`, v.reason.trim() ? { reason: v.reason.trim() } : {}), {
    silentError: true,
    success: 'Reservation ended. The CV went back to the supply agency.',
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="End the reservation early?"
      description="The CV goes back to the supply agency right away and the candidate becomes available again."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep it
          </Button>
          <Button variant="danger" type="submit" form="release-op-form" loading={f.submitting}>
            End reservation
          </Button>
        </>
      }
    >
      <form id="release-op-form" noValidate onSubmit={f.submit(async (v) => (await release.mutateAsync(v), onClose()))}>
        <Textarea label="Reason" hint="Optional. The supply agency sees it." rows={3} {...f.bind('reason')} />
      </form>
    </Modal>
  );
}

function SponsorDialog({ open, onClose, id, sponsor }) {
  const f = useForm({
    sponsorName: sponsor?.sponsorName ?? '',
    sponsorIdNumber: sponsor?.sponsorIdNumber ?? '',
    sponsorDob: dayOf(sponsor?.sponsorDob),
    contactPhone: sponsor?.contactPhone ?? '',
    notes: sponsor?.notes ?? '',
  });
  const save = useOp(
    (v) =>
      api.put(`/ops/incoming/${id}/sponsor`, {
        sponsorName: v.sponsorName.trim(),
        sponsorIdNumber: v.sponsorIdNumber.trim() || null,
        sponsorDob: v.sponsorDob ? apiDay(v.sponsorDob) : null,
        contactPhone: v.contactPhone.trim() || null,
        notes: v.notes.trim() || null,
      }),
    { silentError: true, success: 'Sponsor details saved' },
  );
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={sponsor ? 'Edit sponsor details' : 'Record the sponsor'}
      description="Only your agency sees the sponsor’s details. The supply agency only learns that this step is done."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="sponsor-form" loading={f.submitting}>
            Save
          </Button>
        </>
      }
    >
      <form id="sponsor-form" noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={f.submit(async (v) => (await save.mutateAsync(v), onClose()))}>
        <Input label="Sponsor name" required autoFocus className="sm:col-span-2" {...f.bind('sponsorName')} />
        <Input label="ID number" {...f.bind('sponsorIdNumber')} />
        <Input label="Date of birth" type="date" {...f.bind('sponsorDob')} />
        <Input label="Contact phone" type="tel" className="sm:col-span-2" {...f.bind('contactPhone')} />
        <Textarea label="Notes" rows={3} className="sm:col-span-2" {...f.bind('notes')} />
      </form>
    </Modal>
  );
}

function ContractDialog({ open, onClose, id, contract }) {
  const f = useForm({
    contractReference: contract?.contractReference ?? '',
    contractDate: dayOf(contract?.contractDate),
    position: contract?.position ?? '',
    notes: contract?.notes ?? '',
    document: contract?.document ?? null,
  });
  const save = useOp(
    (v) =>
      api.put(`/ops/incoming/${id}/contract`, {
        contractReference: v.contractReference.trim(),
        contractDate: v.contractDate ? apiDay(v.contractDate) : null,
        position: v.position.trim() || null,
        notes: v.notes.trim() || null,
        documentFileId: v.document?.id ?? null,
      }),
    { silentError: true, success: 'Contract details saved' },
  );
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={contract ? 'Edit the contract' : 'Record the contract'}
      description="The supply agency can view the contract document but not download it."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="contract-form" loading={f.submitting}>
            Save
          </Button>
        </>
      }
    >
      <form id="contract-form" noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={f.submit(async (v) => (await save.mutateAsync(v), onClose()))}>
        <Input label="Contract reference" required autoFocus {...f.bind('contractReference')} />
        <Input label="Contract date" type="date" {...f.bind('contractDate')} />
        <Input label="Position" className="sm:col-span-2" {...f.bind('position')} />
        <FileDrop label="Contract document" hint="Optional" className="sm:col-span-2" value={f.values.document} error={f.errors.documentFileId} onChange={(file) => f.set('document', file)} />
        <Textarea label="Notes" rows={3} className="sm:col-span-2" {...f.bind('notes')} />
      </form>
    </Modal>
  );
}

function StepRow({ done, title, detail, action }) {
  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-full', done ? 'bg-success-soft text-success' : 'bg-canvas text-subtle')}>
        {done ? <TickCircle size={18} color="currentColor" variant="Bold" /> : <DocumentText size={18} color="currentColor" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="truncate text-xs text-muted">{detail}</p>
      </div>
      {action}
    </div>
  );
}

/**
 * Receiving agency, on a received CV: reserve → select / reject / release → sponsor & contract → confirm hiring.
 * The buttons follow the API's own `actions` for this user, so the decision policy applies as in the app.
 */
export function SubmissionPanel({ s }) {
  const ops = useOps();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [dialog, setDialog] = useState(null);
  const show = ops.reservations || ops.hiring;
  const q = useApi(show ? `/ops/incoming/${s.id}` : null);
  const lookups = useApi(show ? '/ops/lookups' : null);
  const reserve = useOp(() => api.post(`/ops/incoming/${s.id}/reserve`), { success: 'Reserved for 72 hours. The supply agency was notified.' });
  const select = useOp(() => api.post(`/ops/incoming/${s.id}/decision`, { type: 'SELECTED' }), { success: 'Candidate selected. Next: sponsor and contract.' });
  const hire = useOp(() => api.post(`/ops/incoming/${s.id}/confirm-hiring`), {
    success: 'Hiring confirmed. The employee file is open.',
    onSuccess: (res) => navigate(`/employments/${res.employmentId}`),
  });
  if (!show || !q.data) return null;

  const d = q.data;
  const a = d.actions ?? {};
  const r = d.reservation;
  const sponsor = d.hiring?.sponsor;
  const contract = d.hiring?.contract;
  const close = () => setDialog(null);

  let body = null;
  if (d.status === 'AVAILABLE') {
    body = (
      <>
        <p className="text-sm text-muted">Reserve this CV to hold it for 72 hours while you decide. Nobody else can take it meanwhile.</p>
        {ops.reservations && a.canReserve && (
          <Button
            className="mt-4 w-full"
            icon={Timer1}
            loading={reserve.isPending}
            onClick={async () => (await confirm({ title: `Reserve ${d.candidate.fullName}?`, body: 'You’ll have 72 hours to select or reject. The supply agency is notified.', confirmLabel: 'Reserve' })) && reserve.mutate()}
          >
            Reserve for 72 hours
          </Button>
        )}
      </>
    );
  } else if (d.status === 'RESERVED') {
    body = (
      <>
        <div className="rounded-xl bg-warning-soft px-4 py-3">
          <p className="text-sm font-bold text-[#b4730a]">{r ? hoursLeft(r.expiresAt) : 'Reserved'}</p>
          <p className="text-xs text-[#b4730a]">
            {r?.reservedBy ? `Reserved by ${r.isMine ? 'you' : r.reservedBy.fullName}` : 'Reserved'} · until {r && fmtDateTime(r.expiresAt)}
          </p>
        </div>
        {ops.reservations && a.canDecide ? (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" icon={CloseCircle} onClick={() => setDialog('reject')}>
              Reject
            </Button>
            <Button
              icon={UserTick}
              loading={select.isPending}
              onClick={async () => (await confirm({ title: `Select ${d.candidate.fullName}?`, body: 'The reservation ends and you move on to the sponsor and contract. The supply agency is notified.', confirmLabel: 'Select' })) && select.mutate()}
            >
              Select
            </Button>
            {a.canRelease && (
              <Button variant="ghost" icon={Back} className="col-span-2" onClick={() => setDialog('release')}>
                End reservation early
              </Button>
            )}
          </div>
        ) : (
          ops.reservations && <p className="mt-3 text-xs text-muted">Your agency lets only the person who reserved a CV decide on it.</p>
        )}
      </>
    );
  } else if (d.status === 'SELECTED') {
    body = (
      <>
        <div className="divide-y divide-line">
          <StepRow
            done={Boolean(sponsor)}
            title="Sponsor"
            detail={sponsor ? `${sponsor.sponsorName} · ${fmtDate(sponsor.recordedAt ?? sponsor.updatedAt)}` : 'Not recorded yet'}
            action={
              ops.hiring &&
              a.canRecordHiring && (
                <Button size="sm" variant="secondary" icon={sponsor ? Edit2 : Add} onClick={() => setDialog('sponsor')}>
                  {sponsor ? 'Edit' : 'Add'}
                </Button>
              )
            }
          />
          <StepRow
            done={Boolean(contract)}
            title="Contract"
            detail={contract ? `${contract.contractReference}${contract.contractDate ? ` · ${fmtDate(contract.contractDate)}` : ''}` : 'Not recorded yet'}
            action={
              ops.hiring &&
              a.canRecordHiring && (
                <Button size="sm" variant="secondary" icon={contract ? Edit2 : Add} onClick={() => setDialog('contract')}>
                  {contract ? 'Edit' : 'Add'}
                </Button>
              )
            }
          />
        </div>
        {ops.hiring && (
          <Button
            className="mt-4 w-full"
            icon={TickCircle}
            disabled={!a.canConfirmHiring}
            loading={hire.isPending}
            onClick={async () =>
              (await confirm({ title: `Confirm hiring ${d.candidate.fullName}?`, body: 'This opens the employee file. The supply agency starts the procedures (fingerprint, medical, visa, work permit, flight ticket).', confirmLabel: 'Confirm hiring' })) && hire.mutate()
            }
          >
            Confirm hiring
          </Button>
        )}
        {ops.hiring && !a.canConfirmHiring && <p className="mt-2 text-center text-xs text-muted">Record the sponsor and the contract first.</p>}
      </>
    );
  } else {
    return null;
  }

  return (
    <Section title={d.status === 'SELECTED' ? 'Hiring records' : 'Your decision'} description={d.status === 'SELECTED' ? 'Two records, then confirm the hiring.' : undefined}>
      {body}
      {dialog === 'reject' && <RejectDialog open onClose={close} id={s.id} reasons={lookups.data?.rejectionReasons ?? []} />}
      {dialog === 'release' && <ReleaseDialog open onClose={close} id={s.id} />}
      {dialog === 'sponsor' && <SponsorDialog open onClose={close} id={s.id} sponsor={sponsor} />}
      {dialog === 'contract' && <ContractDialog open onClose={close} id={s.id} contract={contract} />}
    </Section>
  );
}
