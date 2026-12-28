"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { formatDate } from "@/lib/dates";
import { rangeFor, summarise, type Summary } from "@/lib/metrics";
import { loadSample, useWorkspace } from "@/lib/store";
import type { Period, Workspace } from "@/lib/types";

const PeriodContext = createContext<[Period, (period: Period) => void]>(["28", () => {}]);
const ChosenContext = createContext<[string | null, (name: string | null) => void]>([null, () => {}]);

/** Lives in the shell, so the period and the open ad stay the same from page to page. */
export function PeriodProvider({ children }: { children: ReactNode }) {
  const state = useState<Period>("28");
  const chosen = useState<string | null>(null);
  return <PeriodContext value={state}><ChosenContext value={chosen}>{children}</ChosenContext></PeriodContext>;
}

/** The ad that is open on the Overview, or null for all of them. */
export const useChosenAd = () => useContext(ChosenContext);

export function useResults(): { workspace: Workspace; summary: Summary | null } {
  const workspace = useWorkspace()!; // The shell only renders pages once a workspace exists.
  const [period] = useContext(PeriodContext);
  const summary = useMemo(() => {
    const range = rangeFor(workspace.rows, period);
    return range && summarise(workspace.rows, workspace.enteredSales, range);
  }, [workspace, period]);
  return { workspace, summary };
}

const PERIODS: [Period, string][] = [["7", "Last 7 days"], ["28", "Last 28 days"], ["all", "All dates"]];

export function PeriodPicker() {
  const [period, setPeriod] = useContext(PeriodContext);
  return (
    <select className="period" aria-label="Period" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
      {PERIODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  );
}

export function PageHead({ title, children, summary }: { title: string; children?: ReactNode; summary?: Summary | null }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {summary && <p className="muted small">{formatDate(summary.range.from)} to {formatDate(summary.range.to)}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

export function NoResults() {
  const router = useRouter();
  return (
    <section className="card empty">
      <h2>See what your ads bring in</h2>
      <p className="muted">Already running ads on Facebook or Instagram? Add their results, and we will show you what each sale cost. You can also look around with made-up results first.</p>
      <div className="page-actions">
        <Link className="button main" href="/add-data">Add results</Link>
        <button className="button second" type="button" onClick={() => { if (!loadSample()) router.push("/add-data"); }}>Look around first</button>
      </div>
      <p>No ads yet? <Link href="/create">Create an ad</Link></p>
    </section>
  );
}

/** When every row covers a long stretch, a short period can hold none of them. */
export function NothingInPeriod({ leftOut }: { leftOut: number }) {
  return (
    <section className="card empty">
      <h2>No results fit inside this period</h2>
      <p className="muted">
        {leftOut > 0
          ? "Each row in your file covers a longer stretch of time, and we cannot split it. Choose “All dates”, or export again with a daily breakdown."
          : "Choose a longer period."}
      </p>
    </section>
  );
}
