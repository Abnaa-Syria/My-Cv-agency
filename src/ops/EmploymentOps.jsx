import { useState } from 'react';
import { Airplane, Edit2, Note, Back } from 'iconsax-react';
import { api } from '../shared/api.js';
import { useApi } from '../shared/hooks.js';
import { Button } from '../shared/ui/core.jsx';
import { Input, Select, Textarea, useForm } from '../shared/ui/form.jsx';
import { Modal, useConfirm } from '../shared/ui/overlay.jsx';
import { Section } from '../shared/ui/detail.jsx';
import { FileDrop, PROCEDURE_FIELDS, useOp, useOps, dayOf, apiDay, apiMoment, today } from './common.jsx';

const STATUS_OPTIONS = [
  { value: 'NOT_STARTED', label: 'Not started' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
];

function ProcedureDialog({ employmentId, p, onClose }) {
  const fields = PROCEDURE_FIELDS[p.type] ?? [];
  const details = p.details && typeof p.details === 'object' ? p.details : {};
  const f = useForm({
    status: p.status,
    statusDate: dayOf(p.statusDate),
    note: '',
    document: null,
    ...Object.fromEntries(fields.map(([key, , isDate]) => [`d_${key}`, isDate ? dayOf(details[key]) : (details[key] ?? '')])),
  });
  const save = useOp(
    async (v) => {
      const nextDetails = { ...details };
      for (const [key, , isDate] of fields) {
        const raw = String(v[`d_${key}`] ?? '').trim();
        nextDetails[key] = raw ? (isDate ? apiDay(raw) : raw) : null;
      }
      const body = {
        status: v.status,
        details: nextDetails,
        ...(v.status !== 'NOT_STARTED' && v.statusDate && { statusDate: apiDay(v.statusDate) }),
        ...(v.note.trim() && { note: v.note.trim() }),
      };
      const type = p.type.toLowerCase().replace(/_/g, '-');
      await api.patch(`/ops/employments/${employmentId}/procedures/${type}`, body);
      if (v.document) await api.post(`/ops/employments/${employmentId}/procedures/${type}/documents`, { fileId: v.document.id });
    },
    { silentError: true, success: `${p.label} updated` },
  );
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Update: ${p.label}`}
      description={p.type === 'MEDICAL' ? 'The receiving agency only sees whether the medical check is done. The report stays with you.' : 'The receiving agency sees the status, the details and the document (view only).'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="procedure-form" loading={f.submitting}>
            Save
          </Button>
        </>
      }
    >
      <form id="procedure-form" noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={f.submit(async (v) => (await save.mutateAsync(v), onClose()))}>
        <Select
          label="Status"
          options={STATUS_OPTIONS}
          {...f.bind('status')}
          onChange={(e) => {
            f.set('status', e.target.value);
            if (e.target.value !== p.status) f.set('statusDate', today());
          }}
        />
        <Input label="Status date" type="date" disabled={f.values.status === 'NOT_STARTED'} {...f.bind('statusDate')} />
        {fields.map(([key, label, isDate]) => (
          <Input key={key} label={label} type={isDate ? 'date' : 'text'} maxLength={isDate ? undefined : 500} {...f.bind(`d_${key}`)} />
        ))}
        <FileDrop
          label={p.document ? 'Replace the document' : 'Document'}
          hint={p.document ? 'The current document is kept in the history.' : 'Optional'}
          className="sm:col-span-2"
          value={f.values.document}
          onChange={(file) => f.set('document', file)}
        />
        <Textarea label="Add a note" hint="Optional. Only your agency sees notes." rows={3} className="sm:col-span-2" {...f.bind('note')} />
      </form>
    </Modal>
  );
}

/** "Update" on each procedure row (supply agency). p: the records view of the procedure. */
export function ProcedureAction({ e, p }) {
  const ops = useOps();
  const [open, setOpen] = useState(false);
  // The full procedure (details, current document) comes from the operational view.
  const full = useApi(open ? `/ops/employments/${e.id}` : null);
  if (!ops.procedures) return null;
  const proc = full.data?.procedures.find((x) => x.type === p.type);
  return (
    <>
      <Button size="sm" variant="secondary" icon={Edit2} onClick={() => setOpen(true)}>
        Update
      </Button>
      {open && proc && <ProcedureDialog employmentId={e.id} p={proc} onClose={() => setOpen(false)} />}
    </>
  );
}

function ArrivalDialog({ e, onClose }) {
  const confirm = useConfirm();
  const f = useForm({ status: 'ARRIVED', arrivedAt: today(), notes: '' });
  const save = useOp(
    (v) =>
      api.post(`/ops/employments/${e.id}/arrival`, {
        status: v.status,
        ...(v.status === 'ARRIVED' && { arrivedAt: apiMoment(v.arrivedAt, e.hiredAt) }),
        ...(v.notes.trim() && { notes: v.notes.trim() }),
      }),
    { silentError: true, success: (_d, v) => (v.status === 'ARRIVED' ? 'Arrival recorded. The 90-day guarantee started.' : 'Recorded as not arrived') },
  );
  return (
    <Modal
      open
      onClose={onClose}
      title="Record arrival"
      description="Confirming arrival starts the 90-day guarantee and can’t be undone."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="arrival-form" loading={f.submitting}>
            Save
          </Button>
        </>
      }
    >
      <form
        id="arrival-form"
        noValidate
        className="space-y-4"
        onSubmit={f.submit(async (v) => {
          if (v.status === 'ARRIVED' && !v.arrivedAt) return f.setErrors({ arrivedAt: 'Choose the arrival date' });
          if (v.status === 'ARRIVED' && !(await confirm({ title: 'Confirm the arrival?', body: 'The guarantee starts from this date. Only the platform team can correct it.', confirmLabel: 'Confirm arrival' }))) return;
          await save.mutateAsync(v);
          onClose();
        })}
      >
        <Select label="Did the worker arrive?" options={[{ value: 'ARRIVED', label: 'Yes, arrived' }, { value: 'NOT_ARRIVED', label: 'No, didn’t arrive' }]} {...f.bind('status')} />
        {f.values.status === 'ARRIVED' && <Input label="Arrival date" type="date" max={today()} min={dayOf(e.hiredAt)} required {...f.bind('arrivedAt')} />}
        <Textarea label="Notes" hint="Optional" rows={3} {...f.bind('notes')} />
      </form>
    </Modal>
  );
}

function FollowUpDialog({ e, onClose }) {
  const f = useForm({ note: '' });
  const save = useOp((v) => api.post(`/ops/employments/${e.id}/follow-ups`, { note: v.note.trim() }), { silentError: true, success: 'Follow-up added' });
  return (
    <Modal
      open
      onClose={onClose}
      title="Add a follow-up"
      description={`Day ${e.guaranteeDay ?? '—'} of the guarantee.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="followup-form" loading={f.submitting}>
            Add follow-up
          </Button>
        </>
      }
    >
      <form
        id="followup-form"
        noValidate
        onSubmit={f.submit(async (v) => {
          if (!v.note.trim()) return f.setErrors({ note: 'Write a note' });
          await save.mutateAsync(v);
          onClose();
        })}
      >
        <Textarea label="How is it going?" required rows={4} autoFocus {...f.bind('note')} />
      </form>
    </Modal>
  );
}

function ReturnDialog({ e, onClose }) {
  const confirm = useConfirm();
  const lookups = useApi('/ops/lookups');
  const reasons = lookups.data?.returnReasons ?? [];
  const f = useForm({ returnDate: today(), returnReasonId: '', reasonText: '', notes: '' });
  const other = reasons.find((r) => String(r.id) === String(f.values.returnReasonId))?.labelEn === 'Other';
  const save = useOp(
    (v) =>
      api.post(`/ops/employments/${e.id}/return`, {
        returnDate: apiMoment(v.returnDate, e.guaranteeStart),
        returnReasonId: Number(v.returnReasonId),
        ...(v.reasonText.trim() && { reasonText: v.reasonText.trim() }),
        ...(v.notes.trim() && { notes: v.notes.trim() }),
      }),
    { silentError: true, success: 'Return recorded. The supply agency was notified.' },
  );
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Record a return"
      description="Use this when the worker returns during the guarantee. It ends the guarantee."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" type="submit" form="return-form" loading={f.submitting}>
            Record return
          </Button>
        </>
      }
    >
      <form
        id="return-form"
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={f.submit(async (v) => {
          const errors = {};
          if (!v.returnDate) errors.returnDate = 'Choose the return date';
          if (!v.returnReasonId) errors.returnReasonId = 'Choose a reason';
          if (other && !v.reasonText.trim()) errors.reasonText = 'Describe the reason';
          if (Object.keys(errors).length) return f.setErrors(errors);
          if (!(await confirm({ title: 'Record the return?', body: 'This ends the guarantee and notifies the supply agency. Only the platform team can correct it.', confirmLabel: 'Record return', danger: true }))) return;
          await save.mutateAsync(v);
          onClose();
        })}
      >
        <Input label="Return date" type="date" required max={today()} min={dayOf(e.guaranteeStart)} {...f.bind('returnDate')} />
        <Select label="Reason" required placeholder="Choose a reason" options={reasons.map((r) => ({ value: r.id, label: r.labelEn }))} {...f.bind('returnReasonId')} />
        {other && <Input label="Describe the reason" required className="sm:col-span-2" maxLength={190} {...f.bind('reasonText')} />}
        <Textarea label="Notes" hint="Optional" rows={3} className="sm:col-span-2" {...f.bind('notes')} />
      </form>
    </Modal>
  );
}

/** Receiving agency, on an employee file: arrival, follow-ups and returns during the guarantee. */
export function EmploymentPanel({ e }) {
  const ops = useOps();
  const [dialog, setDialog] = useState(null);
  const q = useApi(ops.guarantee ? `/ops/employments/${e.id}` : null);
  if (!ops.guarantee || !q.data) return null;
  const a = q.data.actions ?? {};
  if (!a.canRecordArrival && !a.canAddFollowUp && !a.canRecordReturn) return null;
  const close = () => setDialog(null);
  return (
    <Section title="Next steps" description={a.canRecordArrival ? 'Record the worker’s arrival to start the 90-day guarantee.' : `Guarantee day ${e.guaranteeDay ?? '—'} of 90.`}>
      <div className="grid gap-2">
        {a.canRecordArrival && (
          <Button icon={Airplane} onClick={() => setDialog('arrival')}>
            Record arrival
          </Button>
        )}
        {a.canAddFollowUp && (
          <Button variant="secondary" icon={Note} onClick={() => setDialog('follow')}>
            Add follow-up
          </Button>
        )}
        {a.canRecordReturn && (
          <Button variant="danger-ghost" icon={Back} onClick={() => setDialog('return')}>
            Record a return
          </Button>
        )}
      </div>
      {dialog === 'arrival' && <ArrivalDialog e={e} onClose={close} />}
      {dialog === 'follow' && <FollowUpDialog e={e} onClose={close} />}
      {dialog === 'return' && <ReturnDialog e={e} onClose={close} />}
    </Section>
  );
}
