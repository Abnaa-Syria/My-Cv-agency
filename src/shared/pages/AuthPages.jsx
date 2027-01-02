import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ArrowLeft2, TickCircle, Lock1, Sms } from 'iconsax-react';
import { useAuth } from '../auth.jsx';
import { api } from '../api.js';
import { config } from '../../config.js';
import { Button, Card, CardHeader, DetailList, Avatar, StatusBadge, cx } from '../ui/core.jsx';
import { Input, PasswordInput, Checkbox, useForm } from '../ui/form.jsx';

// ───────────────────────────── Layout ─────────────────────────────

function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-navy lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-indigo/40 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-48 -left-24 size-[460px] rounded-full bg-violet/25 blur-[120px]" />
        <img src="/logo-light.svg" alt="MyCV" className="relative h-16 w-auto self-start" />
        <div className="relative max-w-md">
          <p className="text-[13px] font-semibold tracking-widest text-violet uppercase">{config.appLabel}</p>
          <h1 className="mt-3 text-4xl leading-tight font-bold text-white">{config.loginHeadline}</h1>
          <p className="mt-4 text-base text-[#b9bde0]">{config.loginSubline}</p>
        </div>
        <p className="relative text-xs text-[#7d82ad]">© {new Date().getFullYear()} MyCV</p>
      </div>
      <div className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-[400px]">
          <img src="/logo.svg" alt="MyCV" className="mb-10 h-12 w-auto lg:hidden" />
          {children}
        </div>
      </div>
    </div>
  );
}

function PolicyChecklist({ password }) {
  const [policy, setPolicy] = useState(null);
  useEffect(() => {
    api.get(`${config.authBase}/password-policy`).then(setPolicy).catch(() => {});
  }, []);
  if (!policy) return null;
  const rules = [
    [`At least ${policy.minLength} characters`, password.length >= policy.minLength],
    policy.requireUpperLower && ['Upper and lower case letters', /[a-z]/.test(password) && /[A-Z]/.test(password)],
    policy.requireNumber && ['At least one number', /\d/.test(password)],
  ].filter(Boolean);
  return (
    <ul className="space-y-1.5">
      {rules.map(([label, ok]) => (
        <li key={label} className={cx('flex items-center gap-2 text-xs font-medium', ok ? 'text-success' : 'text-muted')}>
          <TickCircle size={16} color="currentColor" variant={ok ? 'Bold' : 'Linear'} />
          {label}
        </li>
      ))}
    </ul>
  );
}

// ───────────────────────────── Login ─────────────────────────────

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const f = useForm({ email: '', password: '', remember: true });
  if (status === 'signedIn') return <Navigate to="/" replace />;

  const onSubmit = f.submit(async (v) => {
    await login(v);
    navigate('/', { replace: true });
  });

  return (
    <AuthLayout>
      <h2 className="text-[28px] font-bold tracking-tight text-ink">Welcome back</h2>
      <p className="mt-2 text-sm text-muted">Log in to the {config.appLabel.toLowerCase()}.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        <Input label="Email" type="email" autoComplete="email" autoFocus required {...f.bind('email')} error={f.errors.email ?? f.errors.identifier} />
        <PasswordInput label="Password" autoComplete="current-password" required {...f.bind('password')} />
        <div className="flex items-center justify-between">
          <Checkbox label="Remember me" checked={f.values.remember} onChange={(v) => f.set('remember', v)} />
          <Link to="/forgot-password" className="text-sm font-semibold text-iris-500 hover:text-iris-600">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={f.submitting}>
          Log in
        </Button>
      </form>
      {config.trackingPath && (
        <p className="mt-8 border-t border-line pt-6 text-center text-sm text-muted">
          A worker or an employer?{' '}
          <Link to={config.trackingPath} className="font-semibold text-iris-500 hover:text-iris-600">
            Track an application
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}

// ───────────────────────────── Forgot password (email → code → new password) ─────────────────────────────

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [wait, setWait] = useState(0);
  const f = useForm({ email: '', code: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const sendCode = f.submit(async (v) => {
    const res = await api.post(`${config.authBase}/forgot-password`, { email: v.email });
    setEmail(v.email);
    setWait(res.resendAfterSeconds ?? 45);
    setStep('code');
  });
  const verify = f.submit(async (v) => {
    const res = await api.post(`${config.authBase}/verify-otp`, { email, code: v.code });
    setResetToken(res.resetToken);
    setStep('password');
  });
  const reset = f.submit(async (v) => {
    await api.post(`${config.authBase}/reset-password`, { resetToken, newPassword: v.newPassword, confirmPassword: v.confirmPassword });
    toast.success('Password updated. Log in with your new password.');
    navigate('/login', { replace: true });
  });

  return (
    <AuthLayout>
      <Link to="/login" className="mb-8 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft2 size={16} color="currentColor" /> Back to log in
      </Link>
      <span className="flex size-12 items-center justify-center rounded-2xl bg-iris-50 text-iris-500">
        {step === 'password' ? <Lock1 size={24} color="currentColor" variant="Bulk" /> : <Sms size={24} color="currentColor" variant="Bulk" />}
      </span>
      {step === 'email' && (
        <>
          <h2 className="mt-5 text-2xl font-bold text-ink">Reset your password</h2>
          <p className="mt-2 text-sm text-muted">Enter your account email and we’ll send you a verification code.</p>
          <form onSubmit={sendCode} className="mt-7 space-y-5" noValidate>
            <Input label="Email" type="email" autoFocus required {...f.bind('email')} />
            <Button type="submit" size="lg" className="w-full" loading={f.submitting}>
              Send code
            </Button>
          </form>
        </>
      )}
      {step === 'code' && (
        <>
          <h2 className="mt-5 text-2xl font-bold text-ink">Check your email</h2>
          <p className="mt-2 text-sm text-muted">
            If an account exists for <span className="font-semibold text-ink">{email}</span>, we sent it a code.
          </p>
          <form onSubmit={verify} className="mt-7 space-y-5" noValidate>
            <Input label="Verification code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={8} className="[&_input]:text-center [&_input]:text-lg [&_input]:tracking-[0.5em]" {...f.bind('code')} />
            <Button type="submit" size="lg" className="w-full" loading={f.submitting}>
              Verify
            </Button>
            <p className="text-center text-sm text-muted">
              Didn’t get it?{' '}
              {wait > 0 ? (
                <span>Resend in {wait}s</span>
              ) : (
                <button type="button" className="font-semibold text-iris-500 cursor-pointer" onClick={() => sendCode()}>
                  Resend code
                </button>
              )}
            </p>
          </form>
        </>
      )}
      {step === 'password' && (
        <>
          <h2 className="mt-5 text-2xl font-bold text-ink">Choose a new password</h2>
          <form onSubmit={reset} className="mt-7 space-y-5" noValidate>
            <PasswordInput label="New password" autoComplete="new-password" autoFocus {...f.bind('newPassword')} />
            <PolicyChecklist password={f.values.newPassword} />
            <PasswordInput label="Confirm new password" autoComplete="new-password" {...f.bind('confirmPassword')} />
            <Button type="submit" size="lg" className="w-full" loading={f.submitting}>
              Update password
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}

// ───────────────────────────── Change password ─────────────────────────────

function ChangePasswordForm({ onDone }) {
  const { changePassword } = useAuth();
  const f = useForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const onSubmit = f.submit(async (v) => {
    await changePassword(v);
    toast.success('Password updated');
    f.reset();
    onDone?.();
  });
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <PasswordInput label="Current password" autoComplete="current-password" {...f.bind('currentPassword')} />
      <PasswordInput label="New password" autoComplete="new-password" {...f.bind('newPassword')} />
      <PolicyChecklist password={f.values.newPassword} />
      <PasswordInput label="Confirm new password" autoComplete="new-password" {...f.bind('confirmPassword')} />
      <Button type="submit" loading={f.submitting}>
        Update password
      </Button>
    </form>
  );
}

/** First login with a temporary password: nothing else is reachable until it's changed. */
export function ForcePasswordChangePage() {
  const { user, logout } = useAuth();
  return (
    <AuthLayout>
      <span className="flex size-12 items-center justify-center rounded-2xl bg-iris-50 text-iris-500">
        <Lock1 size={24} color="currentColor" variant="Bulk" />
      </span>
      <h2 className="mt-5 text-2xl font-bold text-ink">Set your password</h2>
      <p className="mt-2 mb-7 text-sm text-muted">
        Hi {user?.fullName?.split(' ')[0]}, you’re using a temporary password. Choose your own to continue. Your current password is the one you received by email.
      </p>
      <ChangePasswordForm />
      <button onClick={logout} className="mt-6 text-sm font-semibold text-muted hover:text-ink cursor-pointer">
        Log out
      </button>
    </AuthLayout>
  );
}

// ───────────────────────────── Profile ─────────────────────────────

export function ProfilePage() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-ink">My profile</h1>
      <Card className="mb-6 p-6">
        <div className="mb-6 flex items-center gap-4">
          <Avatar name={user.fullName} size="lg" />
          <div>
            <p className="text-lg font-bold text-ink">{user.fullName}</p>
            <p className="text-sm text-muted">{user.email}</p>
          </div>
          <StatusBadge status={user.status} className="ml-auto" />
        </div>
        <DetailList
          items={[
            { label: 'Role', value: user.isOwner ? `${user.role?.name} (owner)` : user.role?.name },
            { label: 'Agency', value: user.agency?.name, hidden: !user.agency },
            { label: 'Permissions', value: user.isOwner ? 'All' : `${user.permissions?.length ?? 0}` },
          ]}
        />
        <p className="mt-5 text-xs text-muted">Your name, email and role are managed by an administrator.</p>
      </Card>
      <Card>
        <CardHeader title="Change password" description="You’ll stay signed in here; other sessions are signed out." />
        <div className="max-w-md p-6">
          <ChangePasswordForm />
        </div>
      </Card>
    </div>
  );
}
