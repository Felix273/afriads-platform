"use client";

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { formatDate } from "@/lib/dates";
import { money, NOT_AVAILABLE, plural } from "@/lib/format";
import type { Bar, Range, Timeline } from "@/lib/metrics";
import { Poster, type Art } from "./poster";

export type Measure = "sales" | "clicks" | "spend";

export const barDates = (bar: Range) => (bar.from === bar.to ? formatDate(bar.from, false) : `${formatDate(bar.from, false)} to ${formatDate(bar.to, false)}`);
const words = (bar: Bar, measure: Measure) =>
  measure === "spend" ? money(bar.spend) : bar[measure] === null ? NOT_AVAILABLE : plural(bar[measure]!, measure === "sales" ? "sale" : "click");

/** A little room above the highest strip keeps its edge in view. */
const litShare = (value: number, top: number) => (top > 0 ? value / (top * 1.06) : 0);

/** The lit part of a picture, as steps that follow the values. */
export function litShape(values: number[]) {
  const top = Math.max(...values);
  const steps = values.flatMap((value, i) => [i, i + 1].map((x) => `${(x / values.length) * 100}% ${(1 - litShare(value, top)) * 100}%`));
  return `polygon(${steps.join(",")},100% 100%,0 100%)`;
}

/** The city behind and in front of the billboard. Both pictures are the same photo, so they share their size and place. */
export function Scene({ children }: { children: ReactNode }) {
  return (
    <div className="scene-box">
      <div className="scene">
        <img src="/photos/nairobi.webp" alt="" width={1400} height={1550} />
        <div className="dusk" />
        <div className="glow" />
        <div className="post left" /><div className="post right" />
        <div className="board">
          <div className="lamps" aria-hidden="true"><i /><i /><i /><i /></div>
          {children}
        </div>
        <img className="near" src="/photos/nairobi-front.webp" alt="" width={1400} height={1550} />
        <div className="foot" />
      </div>
    </div>
  );
}

/** The ad is the chart. Each strip is a day, and the picture is lit as high as that day's result. */
export function Billboard({ arts, time, measure }: { arts: Art[]; time: Timeline; measure: Measure }) {
  const [picked, setPicked] = useState<number | null>(null);
  const { bars, unit } = time;
  const count = bars.length;
  const values = bars.map((bar) => bar[measure] ?? 0);
  const outline = litShape(values);
  const top = Math.max(...values);
  const highest = values.indexOf(top);
  const now = picked ?? highest;
  const share = (index: number) => litShare(values[index], top);
  const best = picked === null && measure !== "spend" && top > 0 && values.lastIndexOf(top) === highest;
  const middle = ((now + 0.5) / count) * 100;

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setPicked(Math.max(0, Math.min(count - 1, Math.floor(((event.clientX - box.left) / box.width) * count))));
  }
  function key(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    const next = step ? now + step : event.key === "Home" ? 0 : event.key === "End" ? count - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setPicked(Math.max(0, Math.min(count - 1, next)));
  }

  return (
    <>
      <div
        className="strips" role="slider" tabIndex={0} aria-label={`Results for each ${unit}. Use the arrow keys.`}
        aria-valuemin={1} aria-valuemax={count} aria-valuenow={now + 1} aria-valuetext={`${barDates(bars[now])}: ${words(bars[now], measure)}`}
        onPointerMove={point} onPointerDown={point} onPointerLeave={(event) => { if (event.pointerType === "mouse") setPicked(null); }} onKeyDown={key}
      >
        <Poster arts={arts} className="dim" />
        <Poster arts={arts} className="lit" key={count} style={{ clipPath: outline }} />
        {bars.map((bar, i) => <i key={`${bar.from} ${count}`} className={i === now ? "strip on" : "strip"} style={{ "--k": i, "--v": `${share(i) * 100}%` } as CSSProperties} />)}
        <p className="reading" aria-hidden="true" style={{ left: `${middle}%`, top: `${(1 - share(now)) * 100}%`, "--shift": `${-middle}%` } as CSSProperties}>
          {words(bars[now], measure)}<small>{best && `Best ${unit === "4 weeks" ? "stretch" : unit}, `}{barDates(bars[now])}</small>
        </p>
      </div>
      <p className="lip"><span>{formatDate(bars[0].from, false)}</span><span>{formatDate(bars[count - 1].to, false)}</span></p>
    </>
  );
}
