import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from './api.js';

/** GET with caching. `path` is relative to the dashboard's API base. */
export function useApi(path, params, options = {}) {
  return useQuery({
    queryKey: [path, params ?? {}],
    queryFn: () => api.get(path, params),
    placeholderData: keepPreviousData,
    ...options,
    enabled: Boolean(path) && (options.enabled ?? true),
  });
}

/**
 * List state (page, search, filters) kept in the URL, so it survives reloads and links can be shared.
 * Changing anything but the page goes back to page 1.
 */
export function useListParams(defaults = {}) {
  const [sp, setSp] = useSearchParams();
  const params = useMemo(() => ({ page: 1, pageSize: 20, ...defaults, ...Object.fromEntries(sp) }), [sp]); // eslint-disable-line react-hooks/exhaustive-deps
  const update = useCallback(
    (patch) =>
      setSp(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined || v === null || v === '') next.delete(k);
            else next.set(k, String(v));
          }
          if (!('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true },
      ),
    [setSp],
  );
  return [params, update];
}

/**
 * Mutation with a success toast and cache refresh.
 * invalidate: list of path prefixes whose queries should refetch.
 */
export function useAction(fn, { success, invalidate = [], onSuccess, silentError } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (data, vars) => {
      await Promise.all(invalidate.map((p) => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(p) })));
      if (success) toast.success(typeof success === 'function' ? success(data, vars) : success);
      onSuccess?.(data, vars);
    },
    onError: (err) => !silentError && toast.error(err.message),
  });
}

/** Authenticated image (the API needs the bearer token, so <img src> can't load it directly). */
export function useAuthedImage(path) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!path) return setUrl(null);
    let objectUrl;
    let alive = true;
    api
      .blobUrl(path)
      .then((u) => {
        objectUrl = u;
        if (alive) setUrl(u);
      })
      .catch(() => alive && setUrl(null));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);
  return url;
}
