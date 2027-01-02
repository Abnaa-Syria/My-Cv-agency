import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { SearchNormal1, TickCircle, Clock, ShieldTick, Building, Global, Airplane, InfoCircle, CloseCircle, Briefcase, ArrowRight2, Refresh2 } from 'iconsax-react';
import { api } from '../shared/api.js';
import { cx } from '../shared/ui/core.jsx';

/**
 * Public tracking page ("track your order"): /track and /track/:token.
 * For the worker (passport number + date of birth) and the sponsor (ID number + date of birth), with no sign-in.
 * It shows where the application stands, never who did what. English and Arabic.
 */

const T = {
  en: {
    dir: 'ltr',
    switchTo: 'العربية',
    eyebrow: 'Application tracking',
    title: 'Track your application',
    subtitle: 'Follow each step of the recruitment journey, from the CV to arrival and the guarantee period.',
    worker: 'I’m the worker',
    sponsor: 'I’m the employer',
    passport: 'Passport number',
    passportHint: 'As written in the passport',
    idNumber: 'ID number',
    idHint: 'The sponsor’s national ID or residence number',
    dob: 'Date of birth',
    dobWorker: 'The worker’s date of birth',
    dobSponsor: 'The sponsor’s date of birth',
    track: 'Track',
    required: 'Required',
    notFound: 'We couldn’t find an application with these details.',
    notFoundHint: 'Check the number and the date of birth, or contact the agency that registered the CV.',
    linkNotFound: 'This tracking link isn’t valid anymore.',
    linkNotFoundHint: 'The agency may have replaced it with a new link. Ask them for the latest one, or search below.',
    disabled: 'Tracking isn’t available right now. Please try again later.',
    tooMany: 'Too many searches. Please wait a few minutes and try again.',
    error: 'Something went wrong. Please try again.',
    results: (n) => (n === 1 ? '1 application found' : `${n} applications found`),
    trackAnother: 'Track another application',
    ref: 'Reference',
    status: 'Current status',
    journey: 'Journey',
    procedures: 'Travel procedures',
    guarantee: 'Guarantee period',
    day: (d, t) => `Day ${d} of ${t}`,
    endsOn: (d) => `Ends on ${d}`,
    agencies: 'Agencies',
    from: 'Recruitment agency (sending)',
    to: 'Recruitment agency (receiving)',
    updated: (d) => `Last update: ${d}`,
    privacy: 'For privacy, only the status is shown here. For details, contact the agency.',
    loading: 'Loading…',
    stage: {
      CANDIDATE_ADDED: 'CV registered',
      CV_SUBMITTED: 'CV sent to the employer’s agency',
      RESERVED: 'Under review by the employer',
      SELECTED: 'Selected',
      SPONSOR: 'Sponsor details recorded',
      CONTRACT: 'Contract recorded',
      HIRED: 'Hiring confirmed',
      PROCEDURES: 'Travel procedures',
      ARRIVED: 'Arrived',
      GUARANTEE: 'Guarantee period started',
      GUARANTEE_END: 'Guarantee completed',
      GUARANTEE_RETURNED: 'Returned during the guarantee',
    },
    progress: (d, t) => `${d} of ${t} done`,
    statusLabel: {
      CV_READY: ['CV registered', 'The CV is ready and will be sent to employers.'],
      CV_SENT: ['CV sent', 'The CV was sent to a recruitment agency and is waiting for review.'],
      UNDER_REVIEW: ['Under review', 'An employer is reviewing the CV.'],
      SELECTED: ['Selected', 'The worker was selected. The hiring paperwork is being completed.'],
      HIRED: ['Hiring confirmed', 'Hiring is confirmed. Travel procedures come next.'],
      PROCEDURES: ['Travel procedures in progress', 'Fingerprint, medical check, visa, work permit and flight ticket.'],
      READY_TO_TRAVEL: ['Ready to travel', 'All travel procedures are complete.'],
      IN_GUARANTEE: ['Arrived · guarantee period', 'The worker has arrived and the guarantee period is running.'],
      NOT_ARRIVED: ['Arrival not confirmed', 'Contact the agency for more information.'],
      COMPLETED: ['Completed', 'The guarantee period ended successfully.'],
      RETURNED: ['Returned', 'The worker was returned during the guarantee period.'],
      CLOSED: ['Application closed', 'This application is no longer active. Contact the agency for details.'],
    },
    proc: { FINGERPRINT: 'Fingerprint', MEDICAL: 'Medical check', VISA: 'Visa', WORK_PERMIT: 'Work permit', FLIGHT_TICKET: 'Flight ticket' },
    procStatus: { NOT_STARTED: 'Not started', IN_PROGRESS: 'In progress', COMPLETED: 'Completed' },
  },
  ar: {
    dir: 'rtl',
    switchTo: 'English',
    eyebrow: 'تتبع الطلب',
    title: 'تتبّع طلبك',
    subtitle: 'تابع كل مرحلة في رحلة الاستقدام، من السيرة الذاتية حتى الوصول وفترة الضمان.',
    worker: 'أنا العامل',
    sponsor: 'أنا صاحب العمل',
    passport: 'رقم جواز السفر',
    passportHint: 'كما هو مكتوب في جواز السفر',
    idNumber: 'رقم الهوية',
    idHint: 'رقم الهوية الوطنية أو الإقامة لصاحب العمل (الكفيل)',
    dob: 'تاريخ الميلاد',
    dobWorker: 'تاريخ ميلاد العامل',
    dobSponsor: 'تاريخ ميلاد صاحب العمل',
    track: 'تتبّع',
    required: 'مطلوب',
    notFound: 'لم نجد طلبًا بهذه البيانات.',
    notFoundHint: 'تأكد من الرقم وتاريخ الميلاد، أو تواصل مع المكتب الذي سجّل السيرة الذاتية.',
    linkNotFound: 'رابط التتبع هذا لم يعد صالحًا.',
    linkNotFoundHint: 'ربما استبدله المكتب برابط جديد. اطلب أحدث رابط، أو ابحث بالأسفل.',
    disabled: 'خدمة التتبع غير متاحة حاليًا. حاول مرة أخرى لاحقًا.',
    tooMany: 'عدد كبير من محاولات البحث. انتظر بضع دقائق ثم حاول مرة أخرى.',
    error: 'حدث خطأ. حاول مرة أخرى.',
    results: (n) => (n === 1 ? 'تم العثور على طلب واحد' : `تم العثور على ${n} طلبات`),
    trackAnother: 'تتبّع طلبًا آخر',
    ref: 'المرجع',
    status: 'الحالة الحالية',
    journey: 'مراحل الطلب',
    procedures: 'إجراءات السفر',
    guarantee: 'فترة الضمان',
    day: (d, t) => `اليوم ${d} من ${t}`,
    endsOn: (d) => `تنتهي في ${d}`,
    agencies: 'المكاتب',
    from: 'مكتب الاستقدام (المُرسِل)',
    to: 'مكتب الاستقدام (المستقبِل)',
    updated: (d) => `آخر تحديث: ${d}`,
    privacy: 'حفاظًا على الخصوصية تظهر هنا الحالة فقط. للتفاصيل تواصل مع المكتب.',
    loading: 'جارٍ التحميل…',
    stage: {
      CANDIDATE_ADDED: 'تسجيل السيرة الذاتية',
      CV_SUBMITTED: 'إرسال السيرة الذاتية لمكتب صاحب العمل',
      RESERVED: 'قيد المراجعة لدى صاحب العمل',
      SELECTED: 'تم الاختيار',
      SPONSOR: 'تسجيل بيانات الكفيل',
      CONTRACT: 'تسجيل العقد',
      HIRED: 'تأكيد التوظيف',
      PROCEDURES: 'إجراءات السفر',
      ARRIVED: 'الوصول',
      GUARANTEE: 'بدء فترة الضمان',
      GUARANTEE_END: 'انتهاء فترة الضمان',
      GUARANTEE_RETURNED: 'الإعادة خلال فترة الضمان',
    },
    progress: (d, t) => `اكتمل ${d} من ${t}`,
    statusLabel: {
      CV_READY: ['تم تسجيل السيرة الذاتية', 'السيرة الذاتية جاهزة وسيتم إرسالها لأصحاب العمل.'],
      CV_SENT: ['تم إرسال السيرة الذاتية', 'أُرسلت السيرة الذاتية إلى مكتب استقدام وهي بانتظار المراجعة.'],
      UNDER_REVIEW: ['قيد المراجعة', 'صاحب عمل يراجع السيرة الذاتية الآن.'],
      SELECTED: ['تم الاختيار', 'تم اختيار العامل، وجارٍ استكمال إجراءات التعاقد.'],
      HIRED: ['تم تأكيد التوظيف', 'تم تأكيد التوظيف، والخطوة التالية إجراءات السفر.'],
      PROCEDURES: ['جارٍ استكمال إجراءات السفر', 'البصمة، الفحص الطبي، التأشيرة، تصريح العمل وتذكرة الطيران.'],
      READY_TO_TRAVEL: ['جاهز للسفر', 'اكتملت جميع إجراءات السفر.'],
      IN_GUARANTEE: ['تم الوصول · فترة الضمان', 'وصل العامل وفترة الضمان سارية.'],
      NOT_ARRIVED: ['لم يتم تأكيد الوصول', 'تواصل مع المكتب لمزيد من المعلومات.'],
      COMPLETED: ['اكتمل بنجاح', 'انتهت فترة الضمان بنجاح.'],
      RETURNED: ['تمت الإعادة', 'تمت إعادة العامل خلال فترة الضمان.'],
      CLOSED: ['الطلب مغلق', 'هذا الطلب لم يعد نشطًا. تواصل مع المكتب للتفاصيل.'],
    },
    proc: { FINGERPRINT: 'البصمة', MEDICAL: 'الفحص الطبي', VISA: 'التأشيرة', WORK_PERMIT: 'تصريح العمل', FLIGHT_TICKET: 'تذكرة الطيران' },
    procStatus: { NOT_STARTED: 'لم يبدأ', IN_PROGRESS: 'جارٍ', COMPLETED: 'مكتمل' },
  },
};

const LANG_KEY = 'mycv.track.lang';
const STATUS_TONE = {
  CV_READY: 'iris',
  CV_SENT: 'iris',
  UNDER_REVIEW: 'warning',
  SELECTED: 'success',
  HIRED: 'success',
  PROCEDURES: 'info',
  READY_TO_TRAVEL: 'success',
  IN_GUARANTEE: 'success',
  NOT_ARRIVED: 'error',
  COMPLETED: 'success',
  RETURNED: 'error',
  CLOSED: 'neutral',
};
const TONE = {
  iris: 'bg-iris-50 text-iris-600',
  warning: 'bg-warning-soft text-[#b45309]',
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
  error: 'bg-error-soft text-error',
  neutral: 'bg-[#eef0f7] text-muted',
};

function useLang() {
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
    const html = document.documentElement;
    const prev = { dir: html.dir, lang: html.lang, title: document.title };
    html.dir = T[lang].dir;
    html.lang = lang;
    document.title = `${T[lang].title} · MyCV`;
    return () => {
      html.dir = prev.dir;
      html.lang = prev.lang;
      document.title = prev.title;
    };
  }, [lang]);
  return [lang, setLang];
}

const fmtDate = (d, lang) => (d ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d)) : null);

function messageFor(err, t, fromLink) {
  if (err?.code === 'TRACKING_DISABLED') return [t.disabled];
  if (err?.code === 'TOO_MANY_REQUESTS') return [t.tooMany];
  if (err?.status === 404) return fromLink ? [t.linkNotFound, t.linkNotFoundHint] : [t.notFound, t.notFoundHint];
  return [t.error];
}

export function TrackPage() {
  const { token } = useParams();
  const [lang, setLang] = useLang();
  const t = T[lang];
  const [state, setState] = useState(token ? { loading: true } : {}); // { loading, results, error, fromLink }

  useEffect(() => {
    if (!token) return;
    setState({ loading: true });
    api
      .get(`/api/v1/public/track/${encodeURIComponent(token)}`)
      .then((r) => setState({ results: r.results, fromLink: true }))
      .catch((error) => setState({ error, fromLink: true }));
  }, [token]);

  return (
    <div dir={t.dir} className="min-h-screen bg-canvas" style={lang === 'ar' ? { fontFamily: '"Plus Jakarta Sans Variable", "Segoe UI", Tahoma, system-ui, sans-serif' } : undefined}>
      <header className="relative overflow-hidden bg-navy pb-28">
        <div className="pointer-events-none absolute -top-40 -end-40 size-[520px] rounded-full bg-indigo/40 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-48 -start-24 size-[420px] rounded-full bg-violet/25 blur-[120px]" />
        <div className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Link to="/track">
            <img src="/logo-light.svg" alt="MyCV" className="h-10 w-auto" />
          </Link>
          <button
            type="button"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            <Global size={16} color="currentColor" />
            {t.switchTo}
          </button>
        </div>
        <div className="relative mx-auto max-w-5xl px-5 pt-8">
          <p className="text-[13px] font-semibold tracking-widest text-violet uppercase">{t.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">{t.title}</h1>
          <p className="mt-3 max-w-xl text-base text-[#b9bde0]">{t.subtitle}</p>
        </div>
      </header>

      <main className="relative mx-auto -mt-20 max-w-5xl space-y-6 px-5 pb-16">
        {token && state.results ? (
          <>
            {state.results.map((r) => (
              <TrackingCard key={r.reference + r.audience} r={r} t={t} lang={lang} />
            ))}
            <div className="text-center">
              <Link to="/track" className="inline-flex items-center gap-1.5 text-sm font-semibold text-iris-500 hover:text-iris-600">
                {t.trackAnother}
                <ArrowRight2 size={16} color="currentColor" className="rtl:rotate-180" />
              </Link>
            </div>
          </>
        ) : token && state.loading ? (
          <div className="rounded-card bg-white p-10 text-center text-muted shadow-card">{t.loading}</div>
        ) : (
          <>
            {token && state.error && <Notice lines={messageFor(state.error, t, true)} />}
            <SearchCard t={t} lang={lang} />
          </>
        )}
        <p className="flex items-center justify-center gap-2 text-center text-xs text-muted">
          <InfoCircle size={14} color="currentColor" />
          {t.privacy}
        </p>
      </main>
    </div>
  );
}

function Notice({ lines, tone = 'warning' }) {
  return (
    <div className={cx('flex gap-3 rounded-card p-4', tone === 'warning' ? 'bg-warning-soft text-[#92400e]' : 'bg-white text-ink shadow-card')}>
      <InfoCircle size={20} color="currentColor" className="mt-0.5 shrink-0" />
      <div>
        <p className="font-semibold">{lines[0]}</p>
        {lines[1] && <p className="mt-1 text-sm opacity-90">{lines[1]}</p>}
      </div>
    </div>
  );
}

function SearchCard({ t, lang }) {
  const [by, setBy] = useState('PASSPORT');
  const [number, setNumber] = useState('');
  const [dob, setDob] = useState('');
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({});

  const submit = async (e) => {
    e.preventDefault();
    const errs = { ...(number.trim().length < 4 && { number: t.required }), ...(!dob && { dob: t.required }) };
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setState({ loading: true });
    try {
      const r = await api.post('/api/v1/public/track/search', { by, number: number.trim(), dateOfBirth: dob });
      setState({ results: r.results });
    } catch (error) {
      setState({ error });
    }
  };
  const switchTo = (v) => {
    setBy(v);
    setState({});
    setErrors({});
  };
  const field = 'h-12 w-full rounded-xl border bg-white px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-subtle focus:border-iris-500 focus:ring-4 focus:ring-iris-500/10';

  return (
    <>
      <form onSubmit={submit} noValidate className="rounded-card bg-white p-5 shadow-pop sm:p-7">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#eef0f7] p-1 sm:inline-grid sm:w-auto">
          {[
            ['PASSPORT', t.worker],
            ['SPONSOR_ID', t.sponsor],
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => switchTo(v)}
              aria-pressed={by === v}
              className={cx('rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer', by === v ? 'bg-white text-ink shadow-card' : 'text-muted hover:text-ink')}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-[1.3fr_1fr_auto] sm:items-start">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink">{by === 'PASSPORT' ? t.passport : t.idNumber}</span>
            <input
              className={cx(field, errors.number ? 'border-error' : 'border-line')}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              inputMode={by === 'PASSPORT' ? 'text' : 'numeric'}
              placeholder={by === 'PASSPORT' ? 'A12345678' : '1012345678'}
            />
            <span className={cx('mt-1.5 block text-xs', errors.number ? 'font-medium text-error' : 'text-muted')}>
              {errors.number ?? (by === 'PASSPORT' ? t.passportHint : t.idHint)}
            </span>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink">{t.dob}</span>
            <input type="date" className={cx(field, errors.dob ? 'border-error' : 'border-line')} value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} />
            <span className={cx('mt-1.5 block text-xs', errors.dob ? 'font-medium text-error' : 'text-muted')}>{errors.dob ?? (by === 'PASSPORT' ? t.dobWorker : t.dobSponsor)}</span>
          </label>
          <button
            type="submit"
            disabled={state.loading}
            className="mt-0 flex h-12 items-center justify-center gap-2 rounded-xl bg-iris-500 px-7 text-[15px] font-semibold text-white hover:bg-iris-600 disabled:opacity-60 sm:mt-[26px] cursor-pointer"
          >
            {state.loading ? <Refresh2 size={18} color="currentColor" className="animate-spin" /> : <SearchNormal1 size={18} color="currentColor" />}
            {t.track}
          </button>
        </div>
      </form>

      {state.error && <Notice lines={messageFor(state.error, t, false)} />}
      {state.results && state.results.length === 0 && <Notice lines={[t.notFound, t.notFoundHint]} />}
      {state.results?.length > 0 && (
        <>
          {state.results.length > 1 && <p className="text-sm font-semibold text-muted">{t.results(state.results.length)}</p>}
          {state.results.map((r) => (
            <TrackingCard key={r.reference} r={r} t={t} lang={lang} />
          ))}
        </>
      )}
    </>
  );
}

function TrackingCard({ r, t, lang }) {
  const [label, description] = t.statusLabel[r.status] ?? [r.status, ''];
  const tone = STATUS_TONE[r.status] ?? 'neutral';
  const closed = r.status === 'CLOSED';
  return (
    <article className="overflow-hidden rounded-card bg-white shadow-pop">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5 sm:p-7">
        <div className="flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-iris-50 text-iris-500">
            <Briefcase size={24} color="currentColor" variant="Bulk" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">
              <bdi>{r.person.name}</bdi>
            </h2>
            <p className="text-sm text-muted">
              {[r.person.profession, r.person.nationality].filter(Boolean).join(' · ')}
              <span className="mx-2 text-subtle">|</span>
              <span className="whitespace-nowrap">
                {t.ref}: <bdi>{r.reference}</bdi>
              </span>
            </p>
          </div>
        </div>
        {r.updatedAt && <p className="text-xs text-muted">{t.updated(fmtDate(r.updatedAt, lang))}</p>}
      </div>

      <div className="grid gap-0 lg:grid-cols-[1fr_340px]">
        <div className="p-5 sm:p-7">
          <div className={cx('rounded-2xl p-4', TONE[tone])}>
            <p className="text-xs font-semibold tracking-wide uppercase opacity-80">{t.status}</p>
            <p className="mt-1 text-lg font-bold">{label}</p>
            {description && <p className="mt-1 text-sm opacity-90">{description}</p>}
          </div>

          <h3 className="mt-7 mb-4 text-sm font-bold text-ink">{t.journey}</h3>
          <ol className="relative">
            {r.stages.map((s, i) => {
              const last = i === r.stages.length - 1;
              const name = s.key === 'GUARANTEE_END' && s.returned ? t.stage.GUARANTEE_RETURNED : t.stage[s.key] ?? s.key;
              return (
                <li key={s.key} className="relative flex gap-4 pb-5 last:pb-0">
                  {!last && <span className={cx('absolute top-7 bottom-0 start-[13px] w-0.5', s.state === 'done' ? 'bg-success' : 'bg-line')} />}
                  <span
                    className={cx(
                      'relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full',
                      s.state === 'done' && 'bg-success text-white',
                      s.state === 'current' && 'bg-iris-500 text-white ring-4 ring-iris-100',
                      s.state === 'pending' && (closed ? 'border-2 border-line bg-[#f4f5fa] text-subtle' : 'border-2 border-line bg-white text-subtle'),
                    )}
                  >
                    {s.state === 'done' ? (
                      <TickCircle size={16} color="currentColor" variant="Bold" />
                    ) : s.state === 'current' ? (
                      <Clock size={15} color="currentColor" variant="Bold" />
                    ) : closed ? (
                      <CloseCircle size={14} color="currentColor" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-current" />
                    )}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className={cx('font-semibold', s.state === 'pending' ? 'text-muted' : 'text-ink')}>{name}</p>
                    <p className="text-xs text-muted">
                      {s.progress && t.progress(s.progress.done, s.progress.total)}
                      {s.progress && s.date && ' · '}
                      {s.date && fmtDate(s.date, lang)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <aside className="space-y-5 border-t border-line bg-[#fafbff] p-5 sm:p-7 lg:border-t-0 lg:border-s">
          {r.guarantee && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink">
                <ShieldTick size={18} color="currentColor" className="text-success" />
                {t.guarantee}
              </h3>
              <p className="text-sm font-semibold text-ink">{t.day(r.guarantee.day, r.guarantee.total)}</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                <div className={cx('h-full rounded-full', r.guarantee.outcome === 'RETURNED' ? 'bg-error' : 'bg-success')} style={{ width: `${Math.min(100, (r.guarantee.day / r.guarantee.total) * 100)}%` }} />
              </div>
              {r.guarantee.endsOn && <p className="mt-2 text-xs text-muted">{t.endsOn(fmtDate(r.guarantee.endsOn, lang))}</p>}
            </section>
          )}
          {r.procedures && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink">
                <Airplane size={18} color="currentColor" className="text-iris-500" />
                {t.procedures}
              </h3>
              <ul className="space-y-2">
                {r.procedures.map((p) => (
                  <li key={p.type} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 shadow-card">
                    <span className="text-sm font-medium text-ink">{t.proc[p.type]}</span>
                    <span
                      className={cx(
                        'rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
                        p.status === 'COMPLETED' ? TONE.success : p.status === 'IN_PROGRESS' ? TONE.info : TONE.neutral,
                      )}
                      title={p.date ? fmtDate(p.date, lang) : undefined}
                    >
                      {t.procStatus[p.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {r.agencies && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink">
                <Building size={18} color="currentColor" className="text-iris-500" />
                {t.agencies}
              </h3>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-muted">{t.from}</dt>
                  <dd className="font-semibold text-ink">
                    {r.agencies.supply.name}
                    {r.agencies.supply.country && <span className="font-normal text-muted"> · {r.agencies.supply.country}</span>}
                  </dd>
                </div>
                {r.agencies.demand && (
                  <div>
                    <dt className="text-xs text-muted">{t.to}</dt>
                    <dd className="font-semibold text-ink">
                      {r.agencies.demand.name}
                      {r.agencies.demand.country && <span className="font-normal text-muted"> · {r.agencies.demand.country}</span>}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          )}
          {!r.guarantee && !r.procedures && !r.agencies && <p className="text-sm text-muted">{t.privacy}</p>}
        </aside>
      </div>
    </article>
  );
}
