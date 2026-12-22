import { ArrowLeft2, ArrowRight2 } from 'iconsax-react';
import { Link, useNavigate } from 'react-router';
import { Skeleton, EmptyState, ErrorState, cx } from './core.jsx';
import { fmtNumber } from '../format.js';

/**
 * columns: [{ key, header, render?(row), className?, align? }]
 * rowHref(row) makes each row a link: the first cell holds a real <Link> (keyboard, new tab,
 * middle-click) and a click anywhere else on the row opens it too (Ctrl/Cmd-click opens a new tab).
 * onRowClick(row) is the non-link variant. Actions inside cells should stopPropagation.
 * On phones only the first column, "status", "actions" and columns with mobile: true are shown;
 * the rest is one tap away on the detail page.
 */
const onPhone = (c, i) => i === 0 || c.mobile || c.key === 'status' || c.key === 'actions';
export function DataTable({ columns, rows, loading, error, onRetry, onRowClick, rowHref, empty, rowKey = (r) => r.id }) {
  const navigate = useNavigate();
  const clickable = Boolean(rowHref || onRowClick);
  const rowClick = (row) => (e) => {
    if (e.target.closest('a,button,input,select,textarea,label')) return;
    if (!rowHref) return onRowClick(row);
    if (e.ctrlKey || e.metaKey) window.open(rowHref(row), '_blank');
    else navigate(rowHref(row));
  };
  const rowAuxClick = (row) => (e) => {
    if (rowHref && e.button === 1 && !e.target.closest('a')) window.open(rowHref(row), '_blank');
  };
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line bg-[#fbfbfe]">
            {columns.map((c, i) => (
              <th
                key={c.key}
                scope="col"
                className={cx(!onPhone(c, i) && 'hidden sm:table-cell', 'px-5 py-3 text-xs font-semibold tracking-wide whitespace-nowrap text-muted uppercase', c.align === 'right' && 'text-right', c.className)}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: 6 }).map((_, i) => (
              <tr key={i} className="border-b border-line last:border-0">
                {columns.map((c, i) => (
                  <td key={c.key} className={cx(!onPhone(c, i) && 'hidden sm:table-cell', 'px-5 py-4')}>
                    <Skeleton className="h-4 w-full max-w-40" />
                  </td>
                ))}
              </tr>
            ))}
          {!loading &&
            rows?.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={clickable ? rowClick(row) : undefined}
                onAuxClick={rowHref ? rowAuxClick(row) : undefined}
                className={cx('border-b border-line transition-colors last:border-0', clickable && 'cursor-pointer hover:bg-iris-50/40')}
              >
                {columns.map((c, i) => {
                  const content = c.render ? c.render(row) : (row[c.key] ?? '—');
                  return (
                    <td key={c.key} className={cx(!onPhone(c, i) && 'hidden sm:table-cell', 'px-5 py-3.5 align-middle', c.align === 'right' && 'text-right', c.className)}>
                      {rowHref && i === 0 ? (
                        <Link to={rowHref(row)} className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-iris-400">
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
        </tbody>
      </table>
      {!loading && rows?.length === 0 && (empty ?? <EmptyState title="Nothing here yet" />)}
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.total === 0) return null;
  const { page, pageSize, total, totalPages } = meta;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const btn = 'flex size-9 items-center justify-center rounded-xl border border-line bg-white text-muted hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer';
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3">
      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-ink">{fmtNumber(from)}–{fmtNumber(to)}</span> of <span className="font-semibold text-ink">{fmtNumber(total)}</span>
      </p>
      <div className="flex items-center gap-2">
        <button className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ArrowLeft2 size={16} color="currentColor" />
        </button>
        <span className="text-xs font-semibold text-ink">
          {page} / {totalPages}
        </span>
        <button className={btn} disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ArrowRight2 size={16} color="currentColor" />
        </button>
      </div>
    </div>
  );
}

/** Toolbar row above a table: search + filters on the left, extra actions on the right. */
export function Toolbar({ children, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">{children}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
