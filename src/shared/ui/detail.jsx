import { Link } from 'react-router';
import {
  ArrowLeft2, DocumentText, Eye, DocumentDownload, TickCircle, Clock, Profile2User, Send2, Timer1, CloseCircle, UserTick, Edit2,
  Airplane, ShieldTick, Back, Archive, ArchiveTick, Note, Trash, DocumentUpload, Danger, Refresh, Gallery, Link21 } from 'iconsax-react';
import { useAuthedImage } from '../hooks.js';
import { fmtDateTime, fmtRelative, fileSize, humanize, initials } from '../format.js';
import { openFile, downloadFile } from '../files.js';
import { Card, Skeleton, cx } from './core.jsx';

export function BackLink({ to, children }) {
  return (
    <Link to={to} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
      <ArrowLeft2 size={16} color="currentColor" /> {children}
    </Link>
  );
}

/** Photo from an authenticated endpoint, falling back to initials. */
export function AuthedAvatar({ path, name, size = 40, rounded = 'rounded-full' }) {
  const src = useAuthedImage(path);
  const style = { width: size, height: size };
  if (src) return <img src={src} alt="" style={style} className={cx('shrink-0 object-cover', rounded)} />;
  return (
    <span style={{ ...style, fontSize: Math.max(11, size / 2.8) }} className={cx('flex shrink-0 items-center justify-center bg-iris-50 font-bold text-iris-600', rounded)}>
      {initials(name)}
    </span>
  );
}

/** Top of a detail page: back link, photo, title, badges, meta line and actions. */
export function DetailHeader({ back, photo, title, badges, meta, actions }) {
  return (
    <div className="mb-6">
      {back}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {photo}
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2.5 text-2xl font-bold tracking-tight text-ink">
              <span className="truncate">{title}</span>
              {badges}
            </h1>
            {meta && <p className="mt-1 text-sm text-muted">{meta}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Section({ title, description, action, children, className, padded = true }) {
  return (
    <Card className={cx('overflow-hidden', className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-bold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </Card>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-16 w-1/2" />
      <div className="grid gap-6 xl:grid-cols-3">
        <Skeleton className="h-80 xl:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

/** One file: name, size, open (view in a tab) and download. */
export function FileRow({ title, file, path, viewOnly, badge, note }) {
  const isImage = file?.mimeType?.startsWith('image/');
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line p-3">
      <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-lg', isImage ? 'bg-info-soft text-info' : 'bg-iris-50 text-iris-500')}>
        {isImage ? <Gallery size={20} color="currentColor" variant="Bulk" /> : <DocumentText size={20} color="currentColor" variant="Bulk" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate text-sm font-semibold text-ink">
          {title} {badge}
        </p>
        <p className="truncate text-xs text-muted">{[file?.originalName, file && fileSize(file.sizeBytes), note].filter(Boolean).join(' · ')}</p>
      </div>
      {path && (
        <div className="flex shrink-0 gap-1">
          <button onClick={() => openFile(path)} className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink cursor-pointer" aria-label={`View ${title}`} title="View">
            <Eye size={18} color="currentColor" />
          </button>
          {!viewOnly && (
            <button onClick={() => downloadFile(path, file?.originalName)} className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink cursor-pointer" aria-label={`Download ${title}`} title="Download">
              <DocumentDownload size={18} color="currentColor" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Recruitment progress (the 11 stages from the API). */
export function Stepper({ stages }) {
  const next = stages.findIndex((s) => !s.done);
  return (
    <ol className="relative space-y-0">
      {stages.map((s, i) => {
        const state = s.done ? 'done' : i === next ? 'current' : 'todo';
        return (
          <li key={s.key} className="relative flex gap-3 pb-5 last:pb-0">
            {i < stages.length - 1 && <span className={cx('absolute top-7 left-[13px] h-[calc(100%-20px)] w-0.5', s.done ? 'bg-iris-500' : 'bg-line')} />}
            <span
              className={cx(
                'relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                state === 'done' && 'bg-iris-500 text-white',
                state === 'current' && 'border-2 border-iris-500 bg-white text-iris-600',
                state === 'todo' && 'border-2 border-line bg-white text-subtle',
              )}
            >
              {s.done ? <TickCircle size={16} color="currentColor" variant="Bold" /> : i + 1}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cx('text-sm font-semibold', state === 'todo' ? 'text-subtle' : 'text-ink')}>{s.label}</p>
              <p className="text-xs text-muted">
                {s.owner === 'SUPPLY' ? 'Supply agency' : 'Receiving agency'}
                {s.reachedAt && ` · ${fmtDateTime(s.reachedAt)}`}
                {state === 'current' && ' · next step'}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ───────────────────────────── Activity timeline ─────────────────────────────

export const EVENT = {
  CANDIDATE_CREATED: ['Candidate added', Profile2User, 'iris'],
  CANDIDATE_UPDATED: ['Candidate details updated', Edit2, 'neutral'],
  CANDIDATE_ARCHIVED: ['Candidate archived', Archive, 'neutral'],
  CANDIDATE_RESTORED: ['Candidate restored', ArchiveTick, 'neutral'],
  DOCUMENT_ADDED: ['Document added', DocumentUpload, 'neutral'],
  DOCUMENT_REPLACED: ['Document replaced', DocumentUpload, 'neutral'],
  DOCUMENT_REMOVED: ['Document removed', Trash, 'neutral'],
  CV_SUBMITTED: ['CV submitted', Send2, 'iris'],
  RESERVATION_STARTED: ['Reserved for 72 hours', Timer1, 'warning'],
  RESERVATION_RELEASED: ['Reservation released', Back, 'neutral'],
  RESERVATION_EXPIRED: ['Reservation expired', Clock, 'neutral'],
  CANDIDATE_SELECTED: ['Candidate selected', TickCircle, 'success'],
  CANDIDATE_REJECTED: ['Candidate rejected', CloseCircle, 'error'],
  SPONSOR_RECORDED: ['Sponsor recorded', Note, 'info'],
  SPONSOR_UPDATED: ['Sponsor updated', Note, 'info'],
  CONTRACT_RECORDED: ['Contract recorded', DocumentText, 'info'],
  CONTRACT_UPDATED: ['Contract updated', DocumentText, 'info'],
  HIRING_CONFIRMED: ['Hiring confirmed', UserTick, 'success'],
  PROCEDURE_UPDATED: ['Procedure updated', Refresh, 'neutral'],
  PROCEDURE_DOCUMENT_UPLOADED: ['Procedure document uploaded', DocumentUpload, 'neutral'],
  ARRIVAL_CONFIRMED: ['Arrival confirmed', Airplane, 'success'],
  ARRIVAL_NOT_ARRIVED: ['Marked as not arrived', Danger, 'error'],
  GUARANTEE_FOLLOW_UP: ['Guarantee follow-up', Note, 'neutral'],
  GUARANTEE_RETURNED: ['Returned during guarantee', Back, 'error'],
  GUARANTEE_RETURN_CORRECTED: ['Return record corrected', Edit2, 'warning'],
  GUARANTEE_COMPLETED: ['Guarantee completed', ShieldTick, 'success'],
  TRACKING_LINK_CREATED: ['Tracking link created', Link21, 'neutral'],
  TRACKING_LINK_RESET: ['Tracking link replaced', Link21, 'warning'],
};
export const eventLabel = (t) => EVENT[t]?.[0] ?? humanize(t);
const TONE = { iris: 'bg-iris-50 text-iris-500', success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', error: 'bg-error-soft text-error', info: 'bg-info-soft text-info', neutral: 'bg-[#eef0f7] text-muted' };

function payloadText(a) {
  const p = a.payload ?? {};
  switch (a.eventType) {
    case 'RESERVATION_STARTED':
      return p.expiresAt ? `Until ${fmtDateTime(p.expiresAt)}` : '';
    case 'PROCEDURE_UPDATED':
      return [humanize(p.type), p.from && p.to && `${humanize(p.from)} → ${humanize(p.to)}`].filter(Boolean).join(': ');
    case 'PROCEDURE_DOCUMENT_UPLOADED':
      return humanize(p.type);
    case 'GUARANTEE_RETURNED':
      return p.dayNumber ? `Day ${p.dayNumber} of the guarantee` : '';
    case 'GUARANTEE_RETURN_CORRECTED':
      return 'Corrected by the MyCV team';
    default:
      return [p.reason, p.notes, p.note, p.byPlatform && 'by the MyCV team'].filter((x) => typeof x === 'string' && x).join(' · ');
  }
}

/**
 * Activity list. links: { candidate(id), submission(id), employment(id) } → route, so rows can link
 * to the related record. Hide the subject column on a record's own page with showSubject={false}.
 */
export function Timeline({ items, links = {}, showSubject = true, empty = 'Nothing yet' }) {
  if (!items?.length) return <p className="py-8 text-center text-sm text-muted">{empty}</p>;
  return (
    <ol className="space-y-0">
      {items.map((a, i) => {
        const [label, Icon, tone] = EVENT[a.eventType] ?? [humanize(a.eventType), Clock, 'neutral'];
        const detail = payloadText(a);
        const target = a.employmentId && links.employment ? links.employment(a.employmentId) : a.submissionId && links.submission ? links.submission(a.submissionId) : null;
        return (
          <li key={a.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < items.length - 1 && <span className="absolute top-9 left-[17px] h-[calc(100%-28px)] w-px bg-line" />}
            <span className={cx('relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full', TONE[tone])}>
              <Icon size={17} color="currentColor" variant="Bulk" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-sm text-ink">
                {target ? (
                  <Link to={target} className="font-semibold hover:text-iris-600">
                    {label}
                  </Link>
                ) : (
                  <span className="font-semibold">{label}</span>
                )}
                {showSubject && a.candidate && (
                  <>
                    {' · '}
                    {links.candidate ? (
                      <Link to={links.candidate(a.candidate.id)} className="font-medium text-iris-600 hover:underline">
                        {a.candidate.fullName}
                      </Link>
                    ) : (
                      <span className="font-medium">{a.candidate.fullName}</span>
                    )}
                  </>
                )}
              </p>
              {detail && <p className="mt-0.5 text-sm text-muted">{detail}</p>}
              <p className="mt-0.5 text-xs text-subtle" title={fmtDateTime(a.createdAt)}>
                {[a.actor?.fullName && (a.actor.viaDashboard ? `${a.actor.fullName} (web dashboard)` : a.actor.fullName), a.agency?.name, fmtRelative(a.createdAt)].filter(Boolean).join(' · ')}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
