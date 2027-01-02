import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Add, CloseCircle, Trash } from 'iconsax-react';
import { api } from '../shared/api.js';
import { useApi } from '../shared/hooks.js';
import { Button, Card, ErrorState } from '../shared/ui/core.jsx';
import { Field, Input, Select, Textarea, useForm } from '../shared/ui/form.jsx';
import { BackLink, PageSkeleton } from '../shared/ui/detail.jsx';
import { useConfirm } from '../shared/ui/overlay.jsx';
import { FileDrop, useOp, dayOf, apiDay } from './common.jsx';

const OTHER = 'other';

function FormSection({ title, description, children }) {
  return (
    <Card className="p-6">
      <div className="mb-5">
        <h2 className="text-[15px] font-bold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      {children}
    </Card>
  );
}

/** Skills as removable chips; Enter or comma adds one. */
function SkillsInput({ value, onChange, error }) {
  const [text, setText] = useState('');
  const add = () => {
    const s = text.trim().replace(/,$/, '');
    if (s && !value.includes(s) && value.length < 30) onChange([...value, s.slice(0, 60)]);
    setText('');
  };
  return (
    <Field label="Skills" hint="Press Enter after each skill. Up to 30." error={error}>
      <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-2.5 py-2 focus-within:border-iris-400 focus-within:ring-4 focus-within:ring-iris-100">
        {value.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-full bg-iris-50 py-1 pr-1.5 pl-3 text-xs font-semibold text-iris-600">
            {s}
            <button type="button" aria-label={`Remove ${s}`} onClick={() => onChange(value.filter((x) => x !== s))} className="text-iris-400 hover:text-iris-700 cursor-pointer">
              <CloseCircle size={14} color="currentColor" />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => (e.target.value.endsWith(',') ? (setText(e.target.value), setTimeout(add)) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.preventDefault(), add());
            if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={add}
          placeholder={value.length ? '' : 'e.g. Industrial wiring'}
          className="min-w-32 flex-1 bg-transparent px-1 text-sm text-ink outline-none placeholder:text-subtle"
        />
      </div>
    </Field>
  );
}

/** Add a candidate (/candidates/new) or edit one (/candidates/:id/edit). Same fields and rules as the app. */
export function CandidateFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const lookups = useApi('/ops/lookups');
  const existing = useApi(editing ? `/ops/candidates/${id}` : null);

  if (lookups.error || existing.error) return <ErrorState error={lookups.error ?? existing.error} onRetry={() => (lookups.refetch(), existing.refetch())} />;
  if (lookups.isLoading || (editing && existing.isLoading)) return <PageSkeleton />;
  return <CandidateForm key={id ?? 'new'} lookups={lookups.data} candidate={existing.data} />;
}

function CandidateForm({ lookups, candidate }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const editing = Boolean(candidate);
  const knownProfession = candidate?.profession?.id && lookups.professions.some((p) => p.id === candidate.profession.id);
  const f = useForm({
    fullName: candidate?.fullName ?? '',
    nationalityId: candidate?.nationality?.id ?? '',
    residenceCountryId: candidate?.residenceCountry?.id ?? '',
    phone: candidate?.phone ?? '',
    email: candidate?.email ?? '',
    dateOfBirth: dayOf(candidate?.dateOfBirth),
    passportNumber: candidate?.passportNumber ?? '',
    professionId: candidate ? (knownProfession ? candidate.profession.id : OTHER) : '',
    professionTitle: candidate && !knownProfession ? candidate.professionTitle : '',
    yearsOfExperience: candidate?.yearsOfExperience ?? '',
    skills: candidate?.skills ?? [],
    qualifications: candidate?.qualifications ?? '',
    photo: null,
    passport: null,
  });
  const [docs, setDocs] = useState([]); // supporting documents: { key, file, type, label }
  const [dirty, setDirty] = useState(false);
  const bind = (name) => {
    const b = f.bind(name);
    return { ...b, onChange: (e) => (setDirty(true), b.onChange(e)) };
  };

  const save = useOp(
    (v) => {
      const text = (x) => (String(x ?? '').trim() ? String(x).trim() : null);
      const body = {
        fullName: v.fullName.trim(),
        nationalityId: v.nationalityId ? Number(v.nationalityId) : null,
        residenceCountryId: v.residenceCountryId ? Number(v.residenceCountryId) : null,
        phone: text(v.phone),
        email: text(v.email),
        dateOfBirth: v.dateOfBirth ? apiDay(v.dateOfBirth) : null,
        passportNumber: text(v.passportNumber),
        ...(v.professionId === OTHER ? { professionId: null, professionTitle: text(v.professionTitle) ?? undefined } : { professionId: v.professionId ? Number(v.professionId) : null }),
        ...(String(v.yearsOfExperience).trim() !== '' && { yearsOfExperience: Number(v.yearsOfExperience) }),
        skills: v.skills,
        qualifications: text(v.qualifications),
      };
      if (editing) return api.patch(`/ops/candidates/${candidate.id}`, body);
      return api.post('/ops/candidates', {
        ...body,
        photoFileId: v.photo?.id,
        passportFileId: v.passport?.id,
        ...(docs.length && { supportingDocuments: docs.map((d) => ({ fileId: d.file.id, type: d.type, ...(d.label.trim() && { label: d.label.trim() }) })) }),
      });
    },
    { silentError: true, success: editing ? 'Changes saved. The CV was updated.' : 'Candidate added and the CV generated' },
  );

  const back = editing ? `/candidates/${candidate.id}` : '/candidates';
  const cancel = async () => {
    if (dirty && !(await confirm({ title: 'Discard changes?', body: 'What you entered won’t be saved.', confirmLabel: 'Discard', danger: true }))) return;
    navigate(back);
  };
  const submit = f.submit(async (v) => {
    const missing = {};
    if (!v.fullName.trim()) missing.fullName = 'Enter the full name';
    if (!v.professionId) missing.professionId = 'Choose a profession';
    if (v.professionId === OTHER && !v.professionTitle.trim()) missing.professionTitle = 'Enter the profession';
    if (!editing && !v.photo) missing.photoFileId = 'Upload the personal photo';
    if (!editing && !v.passport) missing.passportFileId = 'Upload the passport';
    if (v.passportNumber.trim() && !v.dateOfBirth) missing.dateOfBirth = 'Enter the date of birth. It’s needed with the passport number for tracking.';
    if (Object.keys(missing).length) return f.setErrors(missing);
    const res = await save.mutateAsync(v);
    navigate(`/candidates/${res.id ?? candidate.id}`);
  });

  const countries = lookups.countries.map((c) => ({ value: c.id, label: c.nameEn }));
  const professions = [...lookups.professions.map((p) => ({ value: p.id, label: p.nameEn })), { value: OTHER, label: 'Other (type it)' }];

  return (
    <>
      <BackLink to={back}>{editing ? candidate.fullName : 'Candidates'}</BackLink>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink">{editing ? 'Edit candidate' : 'Add a candidate'}</h1>
        <p className="mt-1 text-sm text-muted">
          {editing
            ? 'Saving generates a new CV version. If the CV is with a receiving agency, they’re told it changed.'
            : 'We generate the CV from these details. The passport stays private and is never printed on the CV.'}
        </p>
      </div>

      <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <FormSection title="Personal details">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Full name" required autoFocus className="sm:col-span-2" {...bind('fullName')} />
              <Select label="Nationality" placeholder="Choose" options={countries} {...bind('nationalityId')} />
              <Select label="Country of residence" placeholder="Choose" options={countries} {...bind('residenceCountryId')} />
              <Input label="Phone" type="tel" hint="With the country code" {...bind('phone')} />
              <Input label="Email" type="email" {...bind('email')} />
              <Input label="Date of birth" type="date" max={new Date(Date.now() - 16 * 365.25 * 86400000).toISOString().slice(0, 10)} {...bind('dateOfBirth')} />
              <Input
                label="Passport number"
                autoComplete="off"
                spellCheck={false}
                hint="Private. Never on the CV. The worker uses it with the date of birth to track the application."
                {...bind('passportNumber')}
              />
            </div>
          </FormSection>

          <FormSection title="Professional profile">
            <div className="grid gap-5 sm:grid-cols-2">
              <Select label="Profession" required placeholder="Choose" options={professions} {...bind('professionId')} />
              {f.values.professionId === OTHER ? (
                <Input label="Profession title" required hint="As it should appear on the CV" {...bind('professionTitle')} />
              ) : (
                <div className="hidden sm:block" />
              )}
              <Input label="Years of experience" type="number" min={0} max={60} {...bind('yearsOfExperience')} />
              <div className="hidden sm:block" />
              <div className="sm:col-span-2">
                <SkillsInput value={f.values.skills} onChange={(v) => (setDirty(true), f.set('skills', v))} error={f.errors.skills} />
              </div>
              <Textarea label="Qualifications" rows={4} className="sm:col-span-2" hint="Degrees, certificates, courses" {...bind('qualifications')} />
            </div>
          </FormSection>
        </div>

        <div className="space-y-6">
          {!editing ? (
            <FormSection title="Documents" description="The photo is printed on the CV. Receiving agencies can view the passport but not download it.">
              <div className="space-y-5">
                <FileDrop label="Personal photo" required imagesOnly value={f.values.photo} error={f.errors.photoFileId} onChange={(v) => (setDirty(true), f.set('photo', v), f.setErrors((e) => ({ ...e, photoFileId: undefined })))} />
                <FileDrop label="Passport" required value={f.values.passport} error={f.errors.passportFileId} onChange={(v) => (setDirty(true), f.set('passport', v), f.setErrors((e) => ({ ...e, passportFileId: undefined })))} />
                <div>
                  <p className="mb-1.5 text-[13px] font-semibold text-ink">Supporting documents</p>
                  <div className="space-y-3">
                    {docs.map((d) => (
                      <div key={d.key} className="rounded-xl border border-line p-3">
                        <div className="flex items-center gap-2">
                          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{d.file.originalName}</p>
                          <button type="button" aria-label="Remove" onClick={() => setDocs((all) => all.filter((x) => x.key !== d.key))} className="text-subtle hover:text-error cursor-pointer">
                            <Trash size={16} color="currentColor" />
                          </button>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <Select
                            value={d.type}
                            onChange={(e) => setDocs((all) => all.map((x) => (x.key === d.key ? { ...x, type: e.target.value } : x)))}
                            options={[{ value: 'SUPPORTING', label: 'Supporting' }, { value: 'PASSPORT_COPY', label: 'Passport copy' }]}
                          />
                          <Input placeholder="Label (optional)" value={d.label} onChange={(e) => setDocs((all) => all.map((x) => (x.key === d.key ? { ...x, label: e.target.value } : x)))} />
                        </div>
                      </div>
                    ))}
                    {docs.length < 10 && (
                      <FileDrop compact value={null} onChange={(file) => file && (setDirty(true), setDocs((all) => [...all, { key: `${file.id}`, file, type: 'SUPPORTING', label: '' }]))} />
                    )}
                    {f.errors.supportingDocuments && <p className="text-xs font-medium text-error">{f.errors.supportingDocuments}</p>}
                  </div>
                </div>
              </div>
            </FormSection>
          ) : (
            <Card className="p-6">
              <h2 className="text-[15px] font-bold text-ink">Documents</h2>
              <p className="mt-1 text-sm text-muted">Replace the photo or passport and add or remove documents from the candidate’s Documents tab.</p>
              <Button to={`/candidates/${candidate.id}?tab=documents`} variant="secondary" size="sm" icon={Add} className="mt-4">
                Manage documents
              </Button>
            </Card>
          )}
          <div className="sticky top-6 flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={cancel}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" loading={f.submitting}>
              {editing ? 'Save changes' : 'Add candidate'}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}
