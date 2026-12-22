import { useCallback, useEffect, useId, useState } from 'react';
import { toast } from 'sonner';
import { Eye, EyeSlash, SearchNormal1, CloseCircle } from 'iconsax-react';
import { cx } from './core.jsx';
import { fieldErrors } from '../api.js';

const control =
  'w-full rounded-xl border bg-white px-3.5 text-sm text-ink placeholder:text-subtle transition-colors outline-none focus:border-iris-400 focus:ring-4 focus:ring-iris-100 disabled:bg-canvas disabled:text-muted';

export function Field({ label, error, hint, required, children, className, htmlFor }) {
  return (
    <div className={cx('min-w-0', className)}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-ink">
          {label}
          {required && <span className="ml-0.5 text-error">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-error">{error}</p> : hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Input({ label, error, hint, required, className, ...props }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <input id={id} className={cx(control, 'h-11', error ? 'border-error' : 'border-line')} aria-invalid={Boolean(error)} {...props} />
    </Field>
  );
}

export function PasswordInput({ label, error, hint, required, className, ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const Icon = show ? EyeSlash : Eye;
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} className={cx(control, 'h-11 pr-11', error ? 'border-error' : 'border-line')} {...props} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-subtle hover:text-ink cursor-pointer"
        >
          <Icon size={18} color="currentColor" />
        </button>
      </div>
    </Field>
  );
}

export function Textarea({ label, error, hint, required, className, rows = 3, ...props }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <textarea id={id} rows={rows} className={cx(control, 'py-2.5', error ? 'border-error' : 'border-line')} {...props} />
    </Field>
  );
}

/** options: [{ value, label }] */
export function Select({ label, error, hint, required, className, options, placeholder, ...props }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <select
        id={id}
        className={cx(
          control,
          'h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 fill=%27none%27 viewBox=%270 0 24 24%27%3E%3Cpath stroke=%27%236B6F8A%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27 stroke-width=%271.5%27 d=%27m19.92 8.95-6.52 6.52c-.77.77-2.03.77-2.8 0L4.08 8.95%27/%3E%3C/svg%3E")] bg-[length:16px] bg-[right_14px_center] bg-no-repeat pr-10',
          error ? 'border-error' : 'border-line',
        )}
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Checkbox({ label, description, checked, onChange, disabled, className }) {
  return (
    <label className={cx('flex items-start gap-3', disabled ? 'opacity-60' : 'cursor-pointer', className)}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-[18px] shrink-0 accent-iris-500"
      />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
    </label>
  );
}

export function Switch({ checked, onChange, label, description, disabled }) {
  return (
    <label className={cx('flex items-center justify-between gap-4', disabled ? 'opacity-60' : 'cursor-pointer')}>
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer', checked ? 'bg-iris-500' : 'bg-line')}
      >
        <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  );
}

/** Search box that reports its value after a short pause. */
export function SearchInput({ value, onChange, placeholder = 'Search', className }) {
  const [text, setText] = useState(value ?? '');
  useEffect(() => setText(value ?? ''), [value]);
  useEffect(() => {
    if (text === (value ?? '')) return;
    const t = setTimeout(() => onChange(text), 300);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={cx('relative w-full sm:w-72', className)}>
      <SearchNormal1 size={17} color="currentColor" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className={cx(control, 'h-10 border-line pl-10', text && 'pr-9')}
        aria-label={placeholder}
      />
      {text && (
        <button type="button" onClick={() => setText('')} aria-label="Clear search" className="absolute top-1/2 right-2.5 -translate-y-1/2 text-subtle hover:text-ink cursor-pointer">
          <CloseCircle size={17} color="currentColor" />
        </button>
      )}
    </div>
  );
}

/** Compact filter dropdown for toolbars. */
export function FilterSelect({ value, onChange, options, allLabel = 'All', label }) {
  return (
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || undefined)}
      aria-label={label}
      className="h-10 max-w-full rounded-xl border border-line bg-white px-3 pr-8 text-sm font-medium text-ink outline-none focus:border-iris-400 focus:ring-4 focus:ring-iris-100 cursor-pointer"
    >
      <option value="">{label ? `${label}: ${allLabel}` : allLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {label ? `${label}: ${o.label}` : o.label}
        </option>
      ))}
    </select>
  );
}

/**
 * Tiny form state helper. bind('name') wires value/onChange/error onto an input.
 * submit(fn) runs fn(values), maps 422 field errors from the API onto fields, and toasts other errors.
 */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = useCallback((name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }, []);

  const bind = (name) => ({
    name,
    value: values[name] ?? '',
    error: errors[name],
    onChange: (e) => set(name, e?.target ? e.target.value : e),
  });

  const submit = (fn) => async (e) => {
    e?.preventDefault?.();
    setSubmitting(true);
    try {
      return await fn(values);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      if (!Object.keys(fe).length || err.code !== 'VALIDATION_ERROR') toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValues, set, errors, setErrors, bind, submit, submitting, reset: () => (setValues(initial), setErrors({})) };
}

/** A labelled from–to date filter that sits in a toolbar beside FilterSelects (same height). */
export function FilterDateRange({ label, from, to, onChange }) {
  const input = 'h-full min-w-0 flex-1 bg-transparent px-1 text-sm text-ink outline-none cursor-pointer sm:flex-none';
  return (
    <div className="flex h-10 w-full items-center gap-1 rounded-xl sm:w-auto border border-line bg-white pl-3 pr-2 focus-within:border-iris-400 focus-within:ring-4 focus-within:ring-iris-100">
      <span className="mr-1 text-sm font-medium whitespace-nowrap text-muted">{label}</span>
      <input type="date" aria-label={`${label} from`} value={from ?? ''} max={to || undefined} onChange={(e) => onChange({ from: e.target.value || undefined, to })} className={input} />
      <span className="text-subtle" aria-hidden="true">–</span>
      <input type="date" aria-label={`${label} to`} value={to ?? ''} min={from || undefined} onChange={(e) => onChange({ from, to: e.target.value || undefined })} className={input} />
    </div>
  );
}
