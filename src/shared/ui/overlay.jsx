import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { CloseCircle, Copy, TickCircle, Warning2 } from 'iconsax-react';
import { Button, IconButton, cx } from './core.jsx';

function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

/** Centered dialog. */
export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('relative w-full rounded-2xl bg-white shadow-pop', size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg')}>
        {title && (
          <div className="flex items-start justify-between gap-4 px-6 pt-6">
            <div>
              <h2 className="text-lg font-bold text-ink">{title}</h2>
              {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            </div>
            <IconButton icon={CloseCircle} label="Close" onClick={onClose} className="-mt-1 -mr-2" />
          </div>
        )}
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Side panel for create / edit forms. Wrap children in a <form id={formId}> and give the submit button form={formId}. */
export function Drawer({ open, onClose, title, description, children, footer, width = 'max-w-lg' }) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={title} className={cx('relative flex h-full w-full flex-col bg-white shadow-pop', width)}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          <IconButton icon={CloseCircle} label="Close" onClick={onClose} className="-mt-1 -mr-2" />
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </aside>
    </div>,
    document.body,
  );
}

// ───────────────────────────── Confirm ─────────────────────────────

const ConfirmContext = createContext(null);

/**
 * const confirm = useConfirm();
 * if (await confirm({ title, body, confirmLabel, danger })) { ... }
 */
export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const resolver = useRef(null);
  const confirm = useCallback((opts) => {
    setState(opts);
    return new Promise((resolve) => (resolver.current = resolve));
  }, []);
  const close = (result) => {
    resolver.current?.(result);
    setState(null);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(state)}
        onClose={() => close(false)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>
              {state?.confirmLabel ?? 'Confirm'}
            </Button>
          </>
        }
      >
        <div className="flex gap-4">
          <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-full', state?.danger ? 'bg-error-soft text-error' : 'bg-iris-50 text-iris-500')}>
            <Warning2 size={22} color="currentColor" variant="Bulk" />
          </span>
          <div>
            <h2 className="text-base font-bold text-ink">{state?.title}</h2>
            {state?.body && <p className="mt-1 text-sm text-muted">{state.body}</p>}
          </div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);

/** Shown once after creating an account or resetting a password. */
export function TempPasswordDialog({ data, onClose }) {
  const [copied, setCopied] = useState(false);
  if (!data) return null;
  const copy = async () => {
    await navigator.clipboard.writeText(data.password);
    setCopied(true);
    toast.success('Password copied');
  };
  return (
    <Modal open onClose={onClose} size="sm" footer={<Button onClick={onClose}>Done</Button>}>
      <div className="text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <TickCircle size={30} color="currentColor" variant="Bulk" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-ink">{data.title}</h2>
        <p className="mt-1 text-sm text-muted">
          We emailed this temporary password to <span className="font-semibold text-ink">{data.email}</span>. They’ll choose a new one when they first log in.
        </p>
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-iris-300 bg-iris-50 p-2 pl-4">
          <code className="flex-1 text-left font-mono text-base font-semibold tracking-wider text-ink">{data.password}</code>
          <Button size="sm" variant="secondary" icon={copied ? TickCircle : Copy} onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted">This password won’t be shown again.</p>
      </div>
    </Modal>
  );
}
