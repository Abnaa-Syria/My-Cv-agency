import { config } from '../config.js';

/**
 * API client for the dashboards.
 * - Access token (15 min) is attached to every request; on 401 the refresh token is rotated once
 *   and the request retried. Parallel 401s share one refresh.
 * - Tokens live in localStorage ("Remember me") or sessionStorage (until the tab closes).
 *   TODO(security): move the refresh token to an httpOnly cookie when the API supports it.
 * - Errors are thrown as ApiError with the API's stable { code, message, details }.
 */

const KEY = `${config.storagePrefix}.session`;

export class ApiError extends Error {
  constructor(status, { code = 'ERROR', message = 'Something went wrong', details } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let session = null; // { accessToken, refreshToken, remember }
const listeners = new Set();

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}
session = read();

export const getSession = () => session;
export const onSessionChange = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export function setSession(next) {
  session = next;
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  if (next) (next.remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(next));
  listeners.forEach((fn) => fn(next));
}

let refreshing = null;
async function refreshTokens() {
  if (!session?.refreshToken) throw new ApiError(401, { code: 'UNAUTHORIZED', message: 'Please log in again' });
  refreshing ??= fetch(`${config.authBase}/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
  })
    .then(async (res) => {
      if (!res.ok) {
        setSession(null);
        throw new ApiError(401, { code: 'SESSION_EXPIRED', message: 'Your session has ended. Please log in again.' });
      }
      const t = await res.json();
      setSession({ ...session, accessToken: t.accessToken, refreshToken: t.refreshToken });
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

function buildUrl(path, params) {
  const url = new URL(path.startsWith('/api') ? path : `${config.apiBase}${path}`, window.location.origin);
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  }
  return url.pathname + url.search;
}

async function send(method, path, { body, params, raw = false, retry = true } = {}) {
  const headers = {};
  if (session?.accessToken) headers.Authorization = `Bearer ${session.accessToken}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(buildUrl(path, params), { method, headers, body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Can’t reach the server. Check your connection and try again.' });
  }

  if (res.status === 401 && retry && session?.refreshToken && !path.includes('/auth/login')) {
    await refreshTokens();
    return send(method, path, { body, params, raw, retry: false });
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new ApiError(res.status, data.error);
    if (err.code === 'PASSWORD_CHANGE_REQUIRED') window.dispatchEvent(new CustomEvent('mycv:password-change-required'));
    if (res.status === 401) setSession(null);
    throw err;
  }
  if (raw) return res;
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  get: (path, params) => send('GET', path, { params }),
  post: (path, body) => send('POST', path, { body }),
  put: (path, body) => send('PUT', path, { body }),
  patch: (path, body) => send('PATCH', path, { body }),
  delete: (path) => send('DELETE', path),
  /** Authenticated file fetch → object URL (for <img> and previews). Revoke it when done. */
  blobUrl: async (path) => URL.createObjectURL(await (await send('GET', path, { raw: true })).blob()),
  upload: (path, file) => {
    const form = new FormData();
    form.append('file', file);
    return send('POST', path, { body: form });
  },
};

/** Field errors from a 422 response, as { field: 'message' }. */
export function fieldErrors(err) {
  if (!(err instanceof ApiError) || !err.details || typeof err.details !== 'object') return {};
  // Conflicts name one field: { field: 'email' } → { email: 'This email is already used…' }
  if (typeof err.details.field === 'string') return { [err.details.field]: err.message };
  return Object.fromEntries(
    Object.entries(err.details)
      .filter(([, v]) => Array.isArray(v) || typeof v === 'string')
      .map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
}
