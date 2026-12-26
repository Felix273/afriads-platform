"use client";

import { Area, AreaChart, ChartTooltip, Grid, XAxis, YAxis } from "@bklit/ui";
import { curveMonotoneX } from "d3-shape";
import { useMemo } from "react";
import { formatDate } from "@/lib/dates";
import { money, number } from "@/lib/format";
import type { Trend } from "@/lib/metrics";

const COLOURS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-other)"];
const MARGIN = { top: 12, right: 22, bottom: 32, left: 52 };

/** Channels stacked, so the top edge is the total. */
export function TrendChart({ trend, measure }: { trend: Trend; measure: "clicks" | "spend" }) {
  const { points, series, unit } = trend;
  const show = measure === "spend" ? money : number;
  // Local midnight, because the chart library works in the reader's own time zone.
  const data = useMemo(() => points.map((point, i) => ({
    date: new Date(`${point.to}T00:00:00`),
    ...Object.fromEntries(series.map((s, n) => [`s${n}`, s.values[i]])),
  })), [points, series]);
  const names = points.map((point) => (unit === "day" ? formatDate(point.to, false) : `${formatDate(point.from, false)} to ${formatDate(point.to, false)}`));
  const ends = points.map((point) => formatDate(point.to, false));
  const total = (i: number) => series.reduce((sum, s) => sum + s.values[i], 0);

  return (
    <div className="trend">
      <ul className="legend">
        {series.map((s, n) => (
          <li key={s.name}><i style={{ background: COLOURS[n] }} />{s.name} <strong>{show(s.values.reduce((sum, value) => sum + value, 0))}</strong></li>
        ))}
      </ul>
      <AreaChart data={data} stacked margin={MARGIN} aspectRatio="auto" className="trend-plot" style={{ touchAction: "pan-y" }} animationDuration={700}>
        <Grid horizontal numTicksRows={4} strokeDasharray="0" fadeHorizontal={false} />
        {series.map((s, n) => (
          <Area key={s.name} dataKey={`s${n}`} fill={COLOURS[n]} fillOpacity={1} gradientToOpacity={1} stroke="var(--surface)" strokeWidth={2} curve={curveMonotoneX} showHighlight={false} />
        ))}
        <YAxis numTicks={4} formatValue={number} />
        <XAxis numTicks={4} labels={ends} />
        <ChartTooltip
          showDatePill={false} showDots={false} damping={0}
          content={({ index }) => (
            <div className="tooltip">
              <p>{names[index]}</p>
              {series.map((s, n) => <p key={s.name}><i style={{ background: COLOURS[n] }} />{s.name}<strong>{show(s.values[index])}</strong></p>)}
              {series.length > 1 && <p className="total">Total<strong>{show(total(index))}</strong></p>}
            </div>
          )}
        />
      </AreaChart>
      <details className="table-view">
        <summary>Show as a table</summary>
        <div className="scroll">
          <table>
            <thead><tr><th scope="col">{unit === "day" ? "Day" : "Week"}</th>{series.map((s) => <th scope="col" className="num" key={s.name}>{s.name}</th>)}</tr></thead>
            <tbody>
              {names.map((name, i) => (
                <tr key={name}><th scope="row">{name}</th>{series.map((s) => <td className="num" key={s.name}>{show(s.values[i])}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
