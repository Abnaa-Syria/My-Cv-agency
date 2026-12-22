import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtNumber } from './format.js';

/**
 * Chart conventions (dataviz method):
 * - Categorical slots in fixed order: iris, orange, aqua (validated for CVD; orange/aqua are < 3:1 on white,
 *   so every chart here ships with a table view or value labels).
 * - Bars ≤ 24px, 4px rounded data-end, hairline solid grid, text in ink tokens, tooltip on hover.
 * - One series → no legend; ≥ 2 series → legend.
 */
export const SERIES = ['#5267F0', '#F47230', '#00B894'];
const INK = '#171A39';
const MUTED = '#6B6F8A';
const GRID = '#E7E8F2';

function ChartTooltip({ active, payload, label, formatLabel }) {
  if (!active || !payload?.length) return null;
  if (formatLabel && label != null) label = formatLabel(label);
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs shadow-pop">
      <p className="mb-1.5 font-semibold text-ink">{label ?? payload[0].payload.label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-muted">
          <span className="size-2 rounded-full" style={{ background: p.color ?? p.fill }} />
          {p.name}
          <span className="ml-auto pl-4 font-semibold text-ink">{fmtNumber(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

/** Single-series horizontal bars (a distribution by category). data: [{ label, value }] */
export function HBarChart({ data, name = 'Count', color = SERIES[0] }) {
  const height = Math.max(120, data.length * 40 + 16);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 44, bottom: 4, left: 4 }} barCategoryGap={8}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="label" width={130} tickLine={false} axisLine={{ stroke: '#C9CBDA' }} tick={{ fill: MUTED, fontSize: 12 }} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F3F4FE' }} />
        <Bar dataKey="value" name={name} fill={color} barSize={20} radius={[0, 4, 4, 0]} isAnimationActive={false}>
          <LabelList dataKey="value" position="right" fill={INK} fontSize={12} fontWeight={600} formatter={fmtNumber} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Grouped columns, 2–3 series. series: [{ key, name }] */
export function GroupedColumnChart({ data, series, xKey = 'label', height = 300 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: -12 }} barGap={2} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={{ stroke: '#C9CBDA' }} tick={{ fill: MUTED, fontSize: 12 }} interval={0} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: MUTED, fontSize: 12 }} tickFormatter={fmtNumber} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F3F4FE' }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: MUTED, paddingTop: 8 }} formatter={(v) => <span style={{ color: MUTED }}>{v}</span>} />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={SERIES[i]} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/**
 * Lines over time, 1–3 series. series: [{ key, name }]; xKey holds an ISO day, formatted with formatX.
 * 2px lines, dots only on hover, a crosshair tooltip, legend only for 2+ series.
 */
export function TrendChart({ data, series, xKey = 'start', formatX = (v) => v, height = 280 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={{ stroke: '#C9CBDA' }} tick={{ fill: MUTED, fontSize: 12 }} tickFormatter={formatX} minTickGap={24} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: MUTED, fontSize: 12 }} tickFormatter={fmtNumber} />
        <Tooltip content={<ChartTooltip formatLabel={formatX} />} cursor={{ stroke: '#C9CBDA', strokeWidth: 1 }} />
        {series.length > 1 && (
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: MUTED, paddingTop: 8 }} formatter={(v) => <span style={{ color: MUTED }}>{v}</span>} />
        )}
        {series.map((s, i) => (
          <Line key={s.key} type="linear" dataKey={s.key} name={s.name} stroke={SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
