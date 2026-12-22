import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { More } from 'iconsax-react';
import { Link } from 'react-router';
import { humanize, initials } from '../format.js';

export const cx = clsx;

// ───────────────────────────── Buttons ─────────────────────────────

const BTN = {
  primary: 'bg-iris-500 text-white hover:bg-iris-600 active:bg-iris-700 shadow-[0_1px_2px_rgb(82_103_240/0.3)]',
  secondary: 'bg-white text-ink border border-line hover:bg-canvas hover:border-iris-200',
  ghost: 'text-muted hover:bg-iris-50 hover:text-iris-600',
  danger: 'bg-error text-white hover:bg-[#cf3a3f]',
  'danger-ghost': 'text-error hover:bg-error-soft',
};
const SIZE = { sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg', md: 'h-10 px-4 text-sm gap-2 rounded-xl', lg: 'h-12 px-5 text-sm gap-2 rounded-xl' };

/** With `to`, renders a router link that looks like a button (never nest a <button> inside a <Link>). */
export function Button({ variant = 'primary', size = 'md', loading, icon: Icon, className, children, disabled, type = 'button', to, ...props }) {
  const classes = cx(
    'inline-flex items-center justify-center font-semibold whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-iris-100',
    BTN[variant],
    SIZE[size],
    className,
  );
  const content = (
    <>
      {loading ? <Spinner className="size-4" /> : Icon && <Icon size={size === 'sm' ? 16 : 18} color="currentColor" />}
      {children}
    </>
  );
  if (to)
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  return (
    <button type={type} disabled={disabled || loading} className={classes} {...props}>
      {content}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className, size = 18, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('inline-flex size-9 items-center justify-center rounded-xl text-muted hover:bg-iris-50 hover:text-iris-600 transition-colors cursor-pointer', className)}
      {...props}
    >
      <Icon size={size} color="currentColor" />
    </button>
  );
}

// ───────────────────────────── Feedback ─────────────────────────────

export function Spinner({ className }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-r-transparent', className ?? 'size-5')} aria-hidden />;
}

export function Skeleton({ className }) {
  return <div className={cx('animate-pulse rounded-lg bg-line/70', className)} />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-iris-50 text-iris-500">
          <Icon size={26} color="currentColor" variant="Bulk" />
        </div>
      )}
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <p className="font-semibold text-ink">Couldn’t load this</p>
      <p className="mt-1 text-sm text-muted">{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

// ───────────────────────────── Badges ─────────────────────────────

const TONE = {
  success: 'bg-success-soft text-[#16855a]',
  warning: 'bg-warning-soft text-[#b4730a]',
  error: 'bg-error-soft text-[#c93338]',
  info: 'bg-info-soft text-[#1f74cf]',
  iris: 'bg-iris-50 text-iris-600',
  neutral: 'bg-[#f0f1f6] text-muted',
};
const DOT = { success: 'bg-success', warning: 'bg-warning', error: 'bg-error', info: 'bg-info', iris: 'bg-iris-500', neutral: 'bg-subtle' };

export function Badge({ tone = 'neutral', dot = true, children, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap', TONE[tone], className)}>
      {dot && <span className={cx('size-1.5 rounded-full', DOT[tone])} />}
      {children}
    </span>
  );
}

/** Status → tone. The label is always shown, so color never carries meaning alone. */
const STATUS_TONE = {
  ACTIVE: 'success', PENDING_ACTIVATION: 'warning', SUSPENDED: 'error',
  AVAILABLE: 'info', SUBMITTED: 'info', RESERVED: 'warning', SELECTED: 'iris', HIRED: 'success',
  REJECTED: 'error', EXPIRED: 'neutral', RELEASED: 'neutral', ARCHIVED: 'neutral',
  NOT_STARTED: 'neutral', IN_PROGRESS: 'warning', COMPLETED: 'success', RETURNED: 'error',
  AWAITING: 'warning', ARRIVED: 'success', NOT_ARRIVED: 'error',
  SUPPLY: 'iris', DEMAND: 'info',
};
const STATUS_LABEL = { PENDING_ACTIVATION: 'Pending activation', SUPPLY: 'Supply', DEMAND: 'Receiving', NOT_ARRIVED: 'Not arrived' };

/** labels: optional per-domain map, e.g. SUBMISSION_LABEL (a submission's AVAILABLE reads "Waiting"). */
export const StatusBadge = ({ status, labels, className }) =>
  status ? (
    <Badge tone={STATUS_TONE[status] ?? 'neutral'} className={className}>
      {labels?.[status] ?? STATUS_LABEL[status] ?? humanize(status)}
    </Badge>
  ) : null;

// ───────────────────────────── Layout bits ─────────────────────────────

export function Card({ className, children, ...props }) {
  return (
    <div className={cx('rounded-card border border-line bg-white shadow-card', className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cx('flex items-start justify-between gap-4 border-b border-line px-5 py-4', className)}>
      <div>
        <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, actions, back }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back}
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const AVATAR_BG = ['bg-iris-100 text-iris-700', 'bg-[#f3e9ff] text-[#7c4bd6]', 'bg-success-soft text-[#16855a]', 'bg-warning-soft text-[#b4730a]', 'bg-info-soft text-[#1f74cf]'];

export function Avatar({ name, size = 'md', className }) {
  const n = [...(name ?? '')].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        size === 'sm' ? 'size-8 text-xs' : size === 'lg' ? 'size-12 text-base' : 'size-9 text-xs',
        AVATAR_BG[n % AVATAR_BG.length],
        className,
      )}
    >
      {initials(name) || '?'}
    </span>
  );
}

/** Name + secondary line, used in table cells. */
export function Identity({ name, sub, avatar = true }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {avatar && <Avatar name={name} size="sm" />}
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{name}</p>
        {sub && <p className="truncate text-xs text-muted">{sub}</p>}
      </div>
    </div>
  );
}

/** KPI tile: label, value, optional hint. A number, not a chart. */
export function StatCard({ label, value, hint, icon: Icon, tone = 'iris', loading }) {
  const ring = { iris: 'bg-iris-50 text-iris-500', success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', error: 'bg-error-soft text-error', info: 'bg-info-soft text-info' }[tone];
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon && (
          <span className={cx('flex size-9 items-center justify-center rounded-xl', ring)}>
            <Icon size={18} color="currentColor" variant="Bulk" />
          </span>
        )}
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-20" /> : <p className="mt-2 text-[28px] leading-9 font-bold tracking-tight text-ink">{value}</p>}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cx('flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#eef0f7] p-1', className)} role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            'flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer',
            value === t.value ? 'bg-white text-ink shadow-card' : 'text-muted hover:text-ink',
          )}
        >
          {t.label}
          {t.count != null && (
            <span className={cx('rounded-full px-1.5 text-[11px] leading-5', value === t.value ? 'bg-iris-50 text-iris-600' : 'bg-white/70 text-muted')}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Row actions menu ("…"). items: [{ label, icon, onClick, danger, hidden }] */
export function Menu({ items, label = 'Actions' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btn = useRef(null);
  const visible = items.filter((i) => !i.hidden);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('keydown', (e) => e.key === 'Escape' && close(), { once: true });
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  if (!visible.length) return null;
  return (
    <>
      <IconButton
        ref={btn}
        icon={More}
        label={label}
        onClick={(e) => {
          e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          setPos({ top: r.bottom + 6, left: Math.max(8, r.right - 208) });
          setOpen((o) => !o);
        }}
      />
      {open &&
        createPortal(
          <div className="fixed z-50 w-52 rounded-xl border border-line bg-white p-1.5 shadow-pop" style={pos} role="menu">
            {visible.map((item) => (
              <button
                key={item.label}
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  item.onClick();
                }}
                className={cx(
                  'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium cursor-pointer',
                  item.danger ? 'text-error hover:bg-error-soft' : 'text-ink hover:bg-canvas',
                )}
              >
                {item.icon && <item.icon size={17} color="currentColor" />}
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

/** Label / value pairs for detail panels. */
export function DetailList({ items, columns = 2 }) {
  return (
    <dl className={cx('grid gap-x-6 gap-y-4', columns === 2 ? 'sm:grid-cols-2' : columns === 3 ? 'sm:grid-cols-3' : '')}>
      {items
        .filter((i) => !i.hidden)
        .map((i) => (
          <div key={i.label} className="min-w-0">
            <dt className="text-xs font-medium text-muted">{i.label}</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-ink">{i.value ?? '—'}</dd>
          </div>
        ))}
    </dl>
  );
}
