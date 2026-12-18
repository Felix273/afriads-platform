import React, { useId, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const BklitChartTooltip = ({ active, payload, label, valuePrefix = '', valueSuffix = '' }) => {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-xl border border-[#2c322a] bg-[#151713] px-3 py-2 text-xs text-[#f7f7f2] shadow-lg">
      {label && <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#a0a597]">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#d1d4ca]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || 'var(--chart-1)' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-white">
              {valuePrefix}
              {Number(entry.value || 0).toLocaleString()}
              {valueSuffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const BklitSparkline = ({ data = [], dataKey = 'value', color = 'var(--chart-1)', height = 42 }) => {
  const gradientId = useId().replace(/:/g, '');
  if (!data.length) return null;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const BklitAreaChart = ({
  data = [],
  xKey = 'label',
  series = [{ key: 'value', label: 'Value', color: 'var(--chart-1)' }],
  height = 240,
  valuePrefix = '',
  valueSuffix = '',
  emptyText = 'No trend data available yet.',
}) => {
  const baseId = useId().replace(/:/g, '');

  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-xs text-[#777d70]" style={{ height }}>
        {emptyText}
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <defs>
            {series.map((s, idx) => (
              <linearGradient key={s.key} id={`${baseId}-grad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.26} />
                <stop offset="95%" stopColor={s.color} stopOpacity={0.01} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey={xKey}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--chart-label)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--chart-label)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
            width={52}
          />
          <Tooltip
            cursor={{ stroke: '#c5cec2', strokeWidth: 1, strokeDasharray: '3 3' }}
            content={<BklitChartTooltip valuePrefix={valuePrefix} valueSuffix={valueSuffix} />}
          />
          {series.map((s, idx) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2.2}
              fill={`url(#${baseId}-grad-${idx})`}
              activeDot={{ r: 4, strokeWidth: 2, stroke: '#ffffff', fill: s.color }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const BklitBarChart = ({
  data = [],
  xKey = 'label',
  bars = [{ key: 'value', label: 'Count', color: 'var(--chart-1)' }],
  height = 220,
  valuePrefix = '',
  valueSuffix = '',
  emptyText = 'No breakdown data available.',
}) => {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-xs text-[#777d70]" style={{ height }}>
        {emptyText}
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }} barCategoryGap="24%">
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey={xKey}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--chart-label)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            tick={{ fill: 'var(--chart-label)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
            width={44}
          />
          <Tooltip
            cursor={{ fill: 'rgba(47, 111, 78, 0.06)' }}
            content={<BklitChartTooltip valuePrefix={valuePrefix} valueSuffix={valueSuffix} />}
          />
          {bars.map((b) => (
            <Bar
              key={b.key}
              dataKey={b.key}
              name={b.label}
              fill={b.color}
              radius={[6, 6, 0, 0]}
              maxBarSize={38}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const BklitRingChart = ({ items = [], centerLabel = 'Total', centerValue }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const total = items.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const activeItem = hoveredIdx !== null ? items[hoveredIdx] : null;

  const size = 188;
  const center = size / 2;
  const strokeWidth = 10;
  const gap = 14;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {items.map((item, idx) => {
            const radius = center - strokeWidth / 2 - idx * gap;
            if (radius <= 16) return null;
            const circumference = 2 * Math.PI * radius;
            const maxVal = item.max || Math.max(total, 1);
            const ratio = Math.min(1, Math.max(0.04, Number(item.value || 0) / maxVal));
            const dashOffset = circumference * (1 - ratio);
            const dimmed = hoveredIdx !== null && hoveredIdx !== idx;

            return (
              <g
                key={item.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer transition-opacity duration-200"
                style={{ opacity: dimmed ? 0.28 : 1 }}
              >
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="#f1f2ed"
                  strokeWidth={strokeWidth}
                />
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </g>
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#777d70]">
            {activeItem ? activeItem.label : centerLabel}
          </span>
          <strong className="bklit-kpi-value mt-0.5 text-2xl font-bold text-[#171b16]">
            {Number(activeItem ? activeItem.value : (centerValue ?? total)).toLocaleString()}
          </strong>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {items.map((item, idx) => {
          const pct = item.max
            ? Math.round((Number(item.value || 0) / item.max) * 100)
            : total > 0
              ? Math.round((Number(item.value || 0) / total) * 100)
              : 0;
          const active = hoveredIdx === idx;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                active ? 'border-[#c5cec2] bg-[#f8f8f5]' : 'border-[#eceee8] bg-white'
              }`}
            >
              <span className="flex items-center gap-2 font-medium text-[#292f28]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.label}
              </span>
              <span className="flex items-center gap-2 font-mono">
                <strong className="text-[#171b16]">{Number(item.value || 0).toLocaleString()}</strong>
                <span className="text-[11px] text-[#777d70]">{pct}%</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
