"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatDate } from "@/lib/dates";
import { number } from "@/lib/format";
import type { Trend } from "@/lib/metrics";

const HEIGHT = 260;
const PAD = { top: 12, bottom: 28, left: 48 };
const COLOURS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-other)"];

/** A round step that gives about four gridlines. */
function niceStep(max: number) {
  const rough = Math.max(max, 4) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((n) => n * power).find((step) => step >= rough)!;
}

/** Pushes the names at the line ends apart so they never overlap. */
function spread(ends: number[], gap: number, bottom: number) {
  const order = ends.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  order.forEach((item, n) => { if (n > 0) item.y = Math.max(item.y, order[n - 1].y + gap); });
  const over = Math.max(0, (order.at(-1)?.y ?? 0) - bottom);
  const result: number[] = [];
  order.forEach((item) => { result[item.i] = item.y - over; });
  return result;
}

export function LineChart({ trend, label }: { trend: Trend; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const { points, series } = trend;
  const right = Math.min(130, 24 + Math.max(...series.map((s) => s.name.length)) * 7.5);
  const plot = { w: Math.max(80, width - PAD.left - right), h: HEIGHT - PAD.top - PAD.bottom };
  const step = niceStep(Math.max(...series.flatMap((s) => s.values)));
  const top = Math.max(step, Math.ceil(Math.max(...series.flatMap((s) => s.values)) / step) * step);
  const x = (i: number) => PAD.left + (points.length === 1 ? plot.w / 2 : (i / (points.length - 1)) * plot.w);
  const y = (value: number) => PAD.top + plot.h - (value / top) * plot.h;
  const last = points.length - 1;
  const ticks = width < 480 ? [0, last] : [0, Math.round(last / 2), last];
  const nameAt = spread(series.map((s) => y(s.values[last])), 18, PAD.top + plot.h);
  const pointName = (i: number) =>
    trend.unit === "day" ? formatDate(points[i].to, false) : `${formatDate(points[i].from, false)} to ${formatDate(points[i].to, false)}`;

  function follow(event: PointerEvent<SVGSVGElement>) {
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left - PAD.left;
    setActive(Math.min(last, Math.max(0, Math.round((at / plot.w) * last))));
  }
  function step1(event: KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move) {
      event.preventDefault();
      setActive((now) => Math.min(last, Math.max(0, (now ?? last) + move)));
    } else if (event.key === "Escape") setActive(null);
  }

  return (
    <div className="chart" ref={box}>
      <svg
        width={width} height={HEIGHT} role="img" tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to read each ${trend.unit}, or open the table below.`}
        onPointerMove={follow} onPointerDown={follow} onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((now) => now ?? last)} onBlur={() => setActive(null)} onKeyDown={step1}
      >
        {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={PAD.left + plot.w} y1={y(value)} y2={y(value)} stroke="var(--border)" />
            <text x={PAD.left - 10} y={y(value) + 4} textAnchor="end">{number(value)}</text>
          </g>
        ))}
        {ticks.map((i) => (
          <text key={i} x={x(i)} y={HEIGHT - 6} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}>{formatDate(points[i].to, false)}</text>
        ))}
        {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plot.h} stroke="var(--text-muted)" />}
        {series.map((s, n) => (
          <g key={s.name}>
            <polyline fill="none" stroke={COLOURS[n]} strokeWidth="2" strokeLinejoin="round" points={s.values.map((value, i) => `${x(i)},${y(value)}`).join(" ")} />
            <circle cx={x(active ?? last)} cy={y(s.values[active ?? last])} r="5" fill={COLOURS[n]} stroke="var(--surface)" strokeWidth="2" />
            <text className="series-name" x={x(last) + 12} y={nameAt[n] + 4}>{s.name}</text>
          </g>
        ))}
      </svg>
      {active !== null && (
        <div className="tooltip" role="status" style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}>
          <p>{pointName(active)}</p>
          {series.map((s, n) => (
            <p key={s.name}><i style={{ background: COLOURS[n] }} /><strong>{number(s.values[active])}</strong> {s.name}</p>
          ))}
        </div>
      )}
      <details className="table-view">
        <summary>Show as a table</summary>
        <div className="scroll">
          <table>
            <thead><tr><th scope="col">{trend.unit === "day" ? "Day" : "Week"}</th>{series.map((s) => <th scope="col" className="num" key={s.name}>{s.name}</th>)}</tr></thead>
            <tbody>
              {points.map((point, i) => (
                <tr key={point.to}><th scope="row">{pointName(i)}</th>{series.map((s) => <td className="num" key={s.name}>{number(s.values[i])}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
