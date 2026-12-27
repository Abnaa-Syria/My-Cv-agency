import { useId, useRef, useState } from 'react';
import { DocumentUpload, DocumentText, Gallery, CloseCircle } from 'iconsax-react';
import { api } from '../shared/api.js';
import { useAuth } from '../shared/auth.jsx';
import { useAction } from '../shared/hooks.js';
import { fileSize } from '../shared/format.js';
import { Spinner, cx } from '../shared/ui/core.jsx';
import { Field } from '../shared/ui/form.jsx';

/**
 * Operational work on the web: the same actions as the mobile app, served by /ops/* on the API
 * (the app's own routes, so every business rule is identical). Agency-dashboard only.
 */

export const OPS = {
  candidates: 'agency.ops.candidates',
  submissions: 'agency.ops.submissions',
  procedures: 'agency.ops.procedures',
  reservations: 'agency.ops.reservations',
  hiring: 'agency.ops.hiring',
  guarantee: 'agency.ops.guarantee',
};

/** What the signed-in dashboard user may do. */
export function useOps() {
  const { user, can } = useAuth();
  const type = user?.agency?.type;
  const supply = type === 'SUPPLY';
  const demand = type === 'DEMAND';
  return {
    supply,
    demand,
    candidates: supply && can(OPS.candidates),
    submissions: supply && can(OPS.submissions),
    procedures: supply && can(OPS.procedures),
    reservations: demand && can(OPS.reservations),
    hiring: demand && can(OPS.hiring),
    guarantee: demand && can(OPS.guarantee),
  };
}

/** Every page that shows records refreshes after an operation. */
export const OPS_INVALIDATE = ['/records', '/ops', '/overview', '/reports', '/employees'];

/** Mutation helper for operations: toasts, refreshes records and maps nothing else. */
export const useOp = (fn, opts = {}) => useAction(fn, { invalidate: OPS_INVALIDATE, ...opts });

const IMAGE_TYPES = 'image/jpeg,image/png';
const DOC_TYPES = 'image/jpeg,image/png,application/pdf';

/**
 * Upload box: sends the file to /ops/uploads right away and reports { id, originalName, mimeType, sizeBytes }.
 * value: the uploaded file (or an existing one to show), onChange(file | null).
 */
export function FileDrop({ label, hint, required, error, value, onChange, imagesOnly, className, compact }) {
  const id = useId();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [preview, setPreview] = useState(null);
  const [over, setOver] = useState(false);

  async function take(file) {
    if (!file) return;
    setLocalError(null);
    const allowed = (imagesOnly ? IMAGE_TYPES : DOC_TYPES).split(',');
    if (!allowed.includes(file.type)) return setLocalError(imagesOnly ? 'Use a JPG or PNG image' : 'Use a PDF, JPG or PNG file');
    if (file.size > 10 * 1024 * 1024) return setLocalError('The file is larger than 10 MB');
    setBusy(true);
    try {
      const uploaded = await api.upload('/ops/uploads', file);
      setPreview(file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
      onChange(uploaded);
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  const isImage = value?.mimeType?.startsWith('image/');
  return (
    <Field label={label} required={required} error={error ?? localError} hint={hint} className={className} htmlFor={id}>
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
          {preview && isImage ? (
            <img src={preview} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
          ) : (
            <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-lg', isImage ? 'bg-info-soft text-info' : 'bg-iris-50 text-iris-500')}>
              {isImage ? <Gallery size={20} color="currentColor" variant="Bulk" /> : <DocumentText size={20} color="currentColor" variant="Bulk" />}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{value.originalName}</p>
            <p className="text-xs text-muted">{value.sizeBytes ? fileSize(value.sizeBytes) : 'Uploaded'}</p>
          </div>
          <button type="button" onClick={() => input.current?.click()} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-iris-600 hover:bg-iris-50 cursor-pointer">
            Replace
          </button>
          {!required && (
            <button type="button" onClick={() => (onChange(null), setPreview(null))} aria-label="Remove file" className="text-subtle hover:text-error cursor-pointer">
              <CloseCircle size={18} color="currentColor" />
            </button>
          )}
        </div>
      ) : (
        <button
          id={id}
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => (e.preventDefault(), setOver(false), take(e.dataTransfer.files?.[0]))}
          className={cx(
            'flex w-full items-center gap-3 rounded-xl border border-dashed text-left transition-colors cursor-pointer',
            compact ? 'p-3' : 'p-4',
            over ? 'border-iris-400 bg-iris-50' : error || localError ? 'border-error bg-white' : 'border-iris-200 bg-canvas hover:border-iris-400 hover:bg-iris-50',
          )}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-iris-500 shadow-sm">
            {busy ? <Spinner className="size-4" /> : <DocumentUpload size={20} color="currentColor" variant="Bulk" />}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-ink">{busy ? 'Uploading…' : 'Click to upload or drop a file'}</span>
            <span className="block text-xs text-muted">{imagesOnly ? 'JPG or PNG' : 'PDF, JPG or PNG'} · up to 10 MB</span>
          </span>
        </button>
      )}
      <input ref={input} type="file" hidden accept={imagesOnly ? IMAGE_TYPES : DOC_TYPES} onChange={(e) => take(e.target.files?.[0])} />
    </Field>
  );
}

/** The details each post-hiring procedure records (same fields as the mobile app). [key, label, isDate] */
export const PROCEDURE_FIELDS = {
  FINGERPRINT: [['center', 'Fingerprint center'], ['appointment', 'Appointment date', true], ['reference', 'Reference number']],
  MEDICAL: [['center', 'Medical center'], ['examDate', 'Examination date', true], ['result', 'Result']],
  VISA: [['visaNumber', 'Visa number'], ['issueDate', 'Issue date', true], ['expiryDate', 'Expiry date', true]],
  WORK_PERMIT: [['permitNumber', 'Permit number'], ['issueDate', 'Issue date', true], ['expiryDate', 'Expiry date', true]],
  FLIGHT_TICKET: [['airline', 'Airline'], ['flightNumber', 'Flight number'], ['departureDate', 'Departure date', true], ['arrivalAirport', 'Arrival airport']],
};

const pad = (n) => String(n).padStart(2, '0');
const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => localDay(new Date());
export const dayOf = (v) => (v ? localDay(new Date(v)) : '');
/** A date input value as an ISO moment at local midday, so it stays on the same calendar day everywhere. */
export const apiDay = (d) => (d ? new Date(`${d}T12:00:00`).toISOString() : undefined);
/** Like apiDay, for "when it happened" dates: never later than now, never before notBefore (same as the app). */
export function apiMoment(d, notBefore) {
  if (!d) return undefined;
  let t = new Date(`${d}T12:00:00`);
  const now = new Date();
  if (t > now) t = now;
  if (notBefore && t < new Date(notBefore)) t = new Date(notBefore);
  return t.toISOString();
}
