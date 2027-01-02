import { useState } from 'react';
import { Add, Archive, ArchiveTick, Edit2, Refresh, Send2, Trash } from 'iconsax-react';
import { api } from '../shared/api.js';
import { useAuth } from '../shared/auth.jsx';
import { humanize } from '../shared/format.js';
import { Button } from '../shared/ui/core.jsx';
import { Input, Select } from '../shared/ui/form.jsx';
import { Modal, useConfirm } from '../shared/ui/overlay.jsx';
import { Section } from '../shared/ui/detail.jsx';
import { FileDrop, useOp, useOps } from './common.jsx';
import { TrackingLinkButton } from './TrackingLink.jsx';

/** "Add candidate" on the candidates page. */
export function CandidatesActions() {
  const ops = useOps();
  return (
    <>
      {ops.submissions && (
        <Button to="/submissions/new" variant="secondary" icon={Send2}>
          Send CVs
        </Button>
      )}
      {ops.candidates && (
        <Button to="/candidates/new" icon={Add}>
          Add candidate
        </Button>
      )}
    </>
  );
}

/** Header actions on a candidate's page. c: the records view of the candidate. */
export function CandidateActions({ c }) {
  const ops = useOps();
  const confirm = useConfirm();
  const latest = c.cvs?.[0];
  const archive = useOp((path) => api.post(`/ops/candidates/${c.id}/${path}`), { success: (_d, p) => (p === 'archive' ? 'Candidate archived' : 'Candidate restored') });
  const regen = useOp(() => api.post(`/ops/candidates/${c.id}/cv/regenerate`), { success: (d) => `CV version ${d.version} generated` });
  if (!ops.candidates && !ops.submissions) return null;

  return (
    <>
      {ops.submissions && c.status === 'AVAILABLE' && latest?.status === 'READY' && (
        <Button to={`/submissions/new?candidate=${c.id}`} icon={Send2}>
          Send CV
        </Button>
      )}
      {ops.candidates && c.status !== 'ARCHIVED' && (
        <Button to={`/candidates/${c.id}/edit`} variant="secondary" icon={Edit2}>
          Edit
        </Button>
      )}
      {ops.candidates && c.status !== 'ARCHIVED' && <TrackingLinkButton path={`/ops/candidates/${c.id}/tracking-link`} audience="WORKER" />}
      {ops.candidates && c.status !== 'ARCHIVED' && (
        <Button variant="secondary" icon={Refresh} loading={regen.isPending} onClick={() => regen.mutate()}>
          Regenerate CV
        </Button>
      )}
      {ops.candidates && c.status === 'AVAILABLE' && (
        <Button
          variant="danger-ghost"
          icon={Archive}
          onClick={async () =>
            (await confirm({ title: `Archive ${c.fullName}?`, body: 'An archived candidate can’t be sent to agencies until you restore them.', confirmLabel: 'Archive', danger: true })) && archive.mutate('archive')
          }
        >
          Archive
        </Button>
      )}
      {ops.candidates && c.status === 'ARCHIVED' && (
        <Button variant="secondary" icon={ArchiveTick} loading={archive.isPending} onClick={() => archive.mutate('restore')}>
          Restore
        </Button>
      )}
    </>
  );
}

const DOC_LABEL = { PHOTO: 'Personal photo', PASSPORT_IMAGE: 'Passport', PASSPORT_COPY: 'Passport copy', SUPPORTING: 'Supporting document' };

function AddDocumentDialog({ open, onClose, candidateId, preset }) {
  const [file, setFile] = useState(null);
  const [type, setType] = useState(preset ?? 'SUPPORTING');
  const [label, setLabel] = useState('');
  const fixed = preset === 'PHOTO' || preset === 'PASSPORT_IMAGE';
  const add = useOp(() => api.post(`/ops/candidates/${candidateId}/documents`, { type, fileId: file.id, ...(label.trim() && { label: label.trim() }) }), {
    success: fixed ? `${DOC_LABEL[type]} replaced` : 'Document added',
    onSuccess: onClose,
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={fixed ? `Replace the ${DOC_LABEL[preset].toLowerCase()}` : 'Add a document'}
      description={preset === 'PHOTO' ? 'The CV is regenerated with the new photo.' : preset === 'PASSPORT_IMAGE' ? 'The old passport image is kept in the history.' : 'Receiving agencies can view documents but not download them.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!file} loading={add.isPending} onClick={() => add.mutate()}>
            {fixed ? 'Replace' : 'Add document'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FileDrop label="File" required imagesOnly={preset === 'PHOTO'} value={file} onChange={setFile} />
        {!fixed && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Type" value={type} onChange={(e) => setType(e.target.value)} options={[{ value: 'SUPPORTING', label: 'Supporting document' }, { value: 'PASSPORT_COPY', label: 'Passport copy' }]} />
            <Input label="Label" placeholder="Optional, e.g. Diploma" value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Documents tab: replace the photo or passport, add and remove other documents. */
export function CandidateDocumentsPanel({ c }) {
  const ops = useOps();
  const confirm = useConfirm();
  const [dialog, setDialog] = useState(null); // null | 'PHOTO' | 'PASSPORT_IMAGE' | 'SUPPORTING'
  const remove = useOp((docId) => api.delete(`/ops/candidates/${c.id}/documents/${docId}`), { success: 'Document removed' });
  if (!ops.candidates || c.status === 'ARCHIVED') return null;
  const removable = c.documents.filter((d) => d.type !== 'PHOTO' && d.type !== 'PASSPORT_IMAGE');

  return (
    <Section
      title="Manage documents"
      description="The photo and passport are required: replace them instead of removing."
      action={
        <Button size="sm" icon={Add} onClick={() => setDialog('SUPPORTING')}>
          Add document
        </Button>
      }
      className="xl:col-span-2"
    >
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={Refresh} onClick={() => setDialog('PHOTO')}>
          Replace photo
        </Button>
        <Button size="sm" variant="secondary" icon={Refresh} onClick={() => setDialog('PASSPORT_IMAGE')}>
          Replace passport
        </Button>
        {removable.map((d) => (
          <Button
            key={d.id}
            size="sm"
            variant="danger-ghost"
            icon={Trash}
            onClick={async () =>
              (await confirm({ title: `Remove “${d.label || DOC_LABEL[d.type] || humanize(d.type)}”?`, body: 'Receiving agencies will no longer see it.', confirmLabel: 'Remove', danger: true })) && remove.mutate(d.id)
            }
          >
            Remove {d.label || (DOC_LABEL[d.type] ?? humanize(d.type)).toLowerCase()}
          </Button>
        ))}
      </div>
      {dialog && <AddDocumentDialog key={dialog} open onClose={() => setDialog(null)} candidateId={c.id} preset={dialog === 'SUPPORTING' ? undefined : dialog} />}
    </Section>
  );
}

/** Who may see the page "Send CVs" at all (used by the route guard). */
export function useCanSend() {
  const { user, can } = useAuth();
  return user?.agency?.type === 'SUPPLY' && can('agency.ops.submissions');
}
