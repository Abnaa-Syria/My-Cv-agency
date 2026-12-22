import { useMemo, useState } from 'react';
import { fmtDate } from './format.js';
import { Tabs } from './ui/core.jsx';
import { Input } from './ui/form.jsx';

const DAY = 864e5;
export const isoDay = (d) => d.toISOString().slice(0, 10);

/**
 * Report period: presets (last N days) or a custom date range. `params` is ready for the API
 * ({ from, to } as instants covering both end days); `invalid` is true while a custom range is incomplete.
 */
export function usePeriod(presets = [7, 30, 90], initial = 30) {
  const [preset, setPreset] = useState(String(initial));
  const [range, setRange] = useState({ from: isoDay(new Date(Date.now() - initial * DAY)), to: isoDay(new Date()) });
  const invalid = preset === 'custom' && (!range.from || !range.to || range.from > range.to);
  const params = useMemo(() => {
    if (preset !== 'custom') return { from: new Date(Date.now() - Number(preset) * DAY).toISOString() };
    return { from: new Date(`${range.from}T00:00:00`).toISOString(), to: new Date(`${range.to}T23:59:59.999`).toISOString() };
  }, [preset, range]);
  const tabs = [...presets.map((n) => ({ value: String(n), label: n === 365 ? 'Last 12 months' : `Last ${n} days` })), { value: 'custom', label: 'Custom' }];
  return { preset, setPreset, range, setRange, params, invalid, tabs };
}

/** Preset tabs, custom date inputs, and the resolved period from the API response. */
export function PeriodPicker({ period, resolved }) {
  const { preset, setPreset, range, setRange, invalid, tabs } = period;
  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <Tabs tabs={tabs} value={preset} onChange={setPreset} />
      {preset === 'custom' && (
        <div className="flex items-end gap-2">
          <Input label="From" type="date" value={range.from} max={range.to} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} className="w-40" />
          <Input
            label="To"
            type="date"
            value={range.to}
            min={range.from}
            max={isoDay(new Date())}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            className="w-40"
            error={invalid ? 'Check the dates' : undefined}
          />
        </div>
      )}
      {resolved && (
        <p className="pb-2 text-xs text-muted">
          {fmtDate(resolved.from)} – {fmtDate(resolved.to)}
        </p>
      )}
    </div>
  );
}

/** Client-side CSV download (UTF-8 with BOM so Excel opens Arabic names correctly). */
export function downloadCsv(filename, header, rows) {
  const esc = (v) => (/[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''));
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
