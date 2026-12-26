"use client";

import { Bar, BarChart } from "@bklit/ui";
import type { CSSProperties } from "react";
import { money } from "@/lib/format";
import type { ReportBar } from "@/lib/report";

const NO_MARGIN = { top: 0, right: 0, bottom: 0, left: 0 };

/** The chart draws the bars. Names and values are real text beside it, so long names wrap and every value shows. */
export function CostChart({ bars }: { bars: ReportBar[] }) {
  if (bars.length === 0) return null;
  const data = bars.map((bar) => ({ name: bar.name, value: bar.value, fill: bar.best ? "var(--chart-1)" : "var(--chart-other)" }));
  // Only ever drawn in the browser. bklit does not switch bar animation off for reduced motion by itself.
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <div className="cost-chart" style={{ "--rows": bars.length } as CSSProperties}>
      <BarChart data={data} orientation="horizontal" margin={NO_MARGIN} aspectRatio="auto" className="cost-plot" barGap={0.4} animationDuration={700}>
        <Bar dataKey="value" colorKey="fill" lineCap={6} animate={!still} />
      </BarChart>
      <ul>
        {bars.map((bar) => <li key={bar.name}><span title={bar.name}>{bar.name}</span><strong>{money(bar.value)}</strong></li>)}
      </ul>
    </div>
  );
}
