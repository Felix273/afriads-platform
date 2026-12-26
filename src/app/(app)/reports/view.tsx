"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { NoResults, NothingInPeriod, PageHead, PeriodPicker, useResults } from "@/components/results";
import { Notice } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { costPerSale, money, number, NOT_AVAILABLE } from "@/lib/format";
import { buildReport, totalsLine } from "@/lib/report";

export function View() {
  const { workspace, summary } = useResults();
  const [state, setState] = useState<"idle" | "working" | "failed">("idle");
  if (!summary) return <><PageHead title="Reports" /><NoResults /></>;
  if (summary.campaigns.length === 0) {
    return <><PageHead title="Reports" summary={summary}><PeriodPicker /></PageHead><NothingInPeriod leftOut={summary.leftOut} /></>;
  }

  const report = buildReport(summary);
  const max = Math.max(...report.bars.map((bar) => bar.value), 0);
  const { totals, range } = summary;

  async function download() {
    setState("working");
    try {
      const { renderReport } = await import("@/lib/pdf");
      const url = URL.createObjectURL(await renderReport({ businessName: workspace.businessName, sample: workspace.source === "sample", summary: summary!, report }));
      const link = Object.assign(document.createElement("a"), { href: url, download: `afriads-report-${range.from}-to-${range.to}.pdf` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState("idle");
    } catch (error) {
      console.error(error);
      setState("failed");
    }
  }

  return (
    <>
      <PageHead title="Reports" summary={summary}>
        <PeriodPicker />
        <button className="button main" type="button" onClick={download} disabled={state === "working"}>
          <Download size={16} aria-hidden />{state === "working" ? "Making your PDF" : "Download PDF"}
        </button>
      </PageHead>
      {state === "failed" && <Notice kind="error" title="We could not make the PDF">Check your connection and try again.</Notice>}
      <article className="card report">
        <header>
          <div><h2>{report.headline}</h2><p className="muted">{report.measure}, {formatDate(range.from)} to {formatDate(range.to)}</p></div>
          <img className="on-light" src="/brand/symbol-on-light.svg" alt="" width={48} height={30} />
          <img className="on-dark" src="/brand/symbol-on-navy.svg" alt="" width={48} height={30} />
        </header>
        <ul className="bars">
          {report.bars.map((bar) => (
            <li key={bar.name}>
              <span className="bar-name">{bar.name}</span>
              <span className="bar-track"><i className={bar.best ? "best" : ""} style={{ width: `${max ? (bar.value / max) * 100 : 0}%` }} /><strong>{money(bar.value)}</strong></span>
            </li>
          ))}
        </ul>
        <dl className="report-totals">
          <div><dt>Spend</dt><dd>{money(totals.spend)}</dd></div>
          <div><dt>Clicks</dt><dd>{number(totals.clicks)}</dd></div>
          <div><dt>Sales</dt><dd>{totals.sales === null ? NOT_AVAILABLE : number(totals.sales)}</dd></div>
          <div><dt>Cost for each sale</dt><dd>{costPerSale(totals.sales, totals.costPerSale)}</dd></div>
        </dl>
        <section>
          <h3>What this means</h3>
          {report.meaning.map((line) => <p key={line}>{line}</p>)}
        </section>
        <p className="muted small">
          {totalsLine(summary)} {workspace.source === "sample" ? "Based on sample data." : `Based on ${workspace.fileName}.`}
        </p>
      </article>
    </>
  );
}
