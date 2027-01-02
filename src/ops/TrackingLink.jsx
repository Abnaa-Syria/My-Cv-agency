import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Copy, ExportSquare, Link21, Refresh, Whatsapp } from 'iconsax-react';
import { api } from '../shared/api.js';
import { Button } from '../shared/ui/core.jsx';
import { Modal, useConfirm } from '../shared/ui/overlay.jsx';

/**
 * "Tracking link": a public page where someone outside the platform follows progress without signing in.
 * audience WORKER → the supply agency sends it to the worker (follows their current application).
 * audience SPONSOR → the receiving agency sends it to the employer (this CV only).
 * path: the ops endpoint that returns { url } (it creates the link on first use).
 */
const COPY = {
  WORKER: {
    title: 'Tracking link for the worker',
    description: 'Send it to the worker. They see where their application stands, without names, notes or documents.',
    message: (url) =>
      `يمكنك متابعة حالة طلبك من خلال هذا الرابط:\n${url}\n\nYou can follow your application here:\n${url}\n\nأو ابحث برقم جواز السفر وتاريخ الميلاد على صفحة التتبع.`,
  },
  SPONSOR: {
    title: 'Tracking link for the employer',
    description: 'Send it to the sponsor. They see the hiring, travel procedures and guarantee status for this worker only.',
    message: (url) =>
      `يمكنك متابعة حالة طلب الاستقدام من خلال هذا الرابط:\n${url}\n\nYou can follow the recruitment here:\n${url}\n\nأو ابحث برقم الهوية وتاريخ الميلاد على صفحة التتبع.`,
  },
};

export function TrackingLinkButton({ path, audience, variant = 'secondary' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} icon={Link21} onClick={() => setOpen(true)}>
        Tracking link
      </Button>
      {open && <TrackingLinkDialog path={path} audience={audience} onClose={() => setOpen(false)} />}
    </>
  );
}

function TrackingLinkDialog({ path, audience, onClose }) {
  const confirm = useConfirm();
  const [state, setState] = useState({ loading: true });
  const copy = COPY[audience];

  const load = async (regenerate = false) => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const r = await api.post(path, regenerate ? { regenerate: true } : {});
      setState({ url: r.url });
      if (regenerate) toast.success('New link created. The old one no longer works.');
    } catch (error) {
      setState({ error });
    }
  };
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const copyText = async (text, done) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error('Couldn’t copy. Select the link and copy it.');
    }
  };
  const replace = async () => {
    const ok = await confirm({
      title: 'Replace the tracking link?',
      body: 'The current link stops working straight away. Use this if it was sent to the wrong person.',
      confirmLabel: 'Replace link',
      danger: true,
    });
    if (ok) load(true);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={copy.title}
      description={copy.description}
      footer={
        <>
          <Button variant="ghost" icon={Refresh} onClick={replace} disabled={!state.url || state.loading}>
            Replace link
          </Button>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      {state.error ? (
        <p className="rounded-xl bg-error-soft px-4 py-3 text-sm font-medium text-error">{state.error.message}</p>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              readOnly
              value={state.url ?? 'Creating the link…'}
              onFocus={(e) => e.target.select()}
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none"
              dir="ltr"
            />
            <Button variant="secondary" icon={Copy} disabled={!state.url} onClick={() => copyText(state.url, 'Link copied')}>
              Copy
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={Whatsapp}
              disabled={!state.url}
              onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(copy.message(state.url))}`, '_blank', 'noopener')}
            >
              Share on WhatsApp
            </Button>
            <Button variant="secondary" icon={Copy} disabled={!state.url} onClick={() => copyText(copy.message(state.url), 'Message copied')}>
              Copy message
            </Button>
            <Button variant="ghost" icon={ExportSquare} disabled={!state.url} onClick={() => window.open(state.url, '_blank', 'noopener')}>
              Open
            </Button>
          </div>
          <p className="text-xs text-muted">
            {audience === 'WORKER'
              ? 'The worker can also search on the tracking page with their passport number and date of birth.'
              : 'The sponsor can also search on the tracking page with their ID number and date of birth, as recorded in the sponsor details.'}
          </p>
        </div>
      )}
    </Modal>
  );
}

/** Side panel on CV and employee-file pages: share progress with the worker or the sponsor. */
export function TrackingPanel({ audience, path }) {
  return (
    <section className="rounded-card border border-line bg-white p-5 shadow-card">
      <h3 className="text-sm font-bold text-ink">Share progress</h3>
      <p className="mt-1 text-sm text-muted">
        {audience === 'WORKER'
          ? 'Give the worker a link to follow their application. No sign-in needed.'
          : 'Give the employer a link to follow this worker’s hiring, travel and guarantee. No sign-in needed.'}
      </p>
      <div className="mt-4">
        <TrackingLinkButton path={path} audience={audience} />
      </div>
    </section>
  );
}
