"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { artPicker, Thumb } from "@/components/poster";
import { NoResults, NothingInPeriod, PageHead, PeriodPicker, useResults } from "@/components/results";
import { StreetScene } from "@/components/street";
import { Notice } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { costPerSale, money, number } from "@/lib/format";
import { weekdays, type Summary, type Week } from "@/lib/metrics";
import { buildReport, buildStreet, figures, totalsLine, weekWords, type Line } from "@/lib/report";
import type { Workspace } from "@/lib/types";
import "./reports.css";

export function View() {
  const { workspace, summary } = useResults();
  if (!summary) return <><PageHead title="Reports" /><NoResults /></>;
  if (summary.campaigns.length === 0) return <><PageHead title="Reports" summary={summary}><PeriodPicker /></PageHead><NothingInPeriod leftOut={summary.leftOut} /></>;
  return <Report workspace={workspace} summary={summary} />;
}

function Report({ workspace, summary }: { workspace: Workspace; summary: Summary }) {
  const [state, setState] = useState<"idle" | "working" | "failed">("idle");
  const { range, campaigns } = summary;
  const report = buildReport(summary);
  const street = buildStreet(summary);
  const week = weekdays(workspace.rows, range);
  const art = artPicker(workspace);

  async function download() {
    setState("working");
    try {
      const { renderReport } = await import("@/lib/pdf");
      const url = URL.createObjectURL(await renderReport(workspace, summary));
      Object.assign(document.createElement("a"), { href: url, download: `afriads-report-${range.from}-to-${range.to}.pdf` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState("idle");
    } catch (error) {
      console.error(error);
      setState("failed");
    }
  }

  return (
    <>
      <PageHead title="Reports">
        <PeriodPicker />
        <button className="button main" type="button" onClick={download} disabled={state === "working"}>
          <Download size={16} aria-hidden />{state === "working" ? "Making your PDF" : "Download PDF"}
        </button>
      </PageHead>
      {state === "failed" && <Notice kind="error" title="We could not make the PDF">Check your connection and try again.</Notice>}
      <StreetScene key={`${range.from} ${range.to}`} street={street} headline={report.headline} dates={`${formatDate(range.from)} to ${formatDate(range.to)}`} art={art} />
      <dl className="card report-figures">{figures(summary).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="report-pair">
        <section className="card">
          <h2 className="report-title">What this means</h2>
          <ul className="meaning">
            {report.meaning.map((line) => <li key={line.text} className={line.about ? undefined : "plain"}>{line.about && <Thumb art={art(line.about)} />}<Sentence line={line} /></li>)}
          </ul>
        </section>
        {week && <WeekCard week={week} />}
      </div>
      <section className="card">
        <h2 className="report-title">All ads</h2>
        <table className="report-table">
          <thead><tr><th scope="col">Ad</th><th scope="col" className="num">Spend</th><th scope="col" className="num">Clicks</th><th scope="col" className="num">Sales</th><th scope="col" className="num">Cost for each sale</th></tr></thead>
          <tbody>
            {campaigns.map((item) => (
              <tr key={item.name}>
                <th scope="row">{item.name}</th>
                <td className="num" data-label="Spend">{money(item.spend)}</td>
                <td className="num" data-label="Clicks">{number(item.clicks)}</td>
                <td className="num" data-label="Sales">{item.sales === null ? "Not recorded" : number(item.sales)}{item.salesFrom === "you" && ", added by you"}</td>
                <td className="num" data-label="Cost for each sale">{item.sales === null ? "Not known" : costPerSale(item.sales, item.costPerSale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="muted small">
        {street && street.more > 0 && `The billboards show ${street.boards.length} of ${campaigns.length} ads. `}{totalsLine(summary)} {workspace.source === "sample" ? "Based on sample data." : `Based on ${workspace.fileName}.`}
      </p>
    </>
  );
}

/** An amount never breaks between KES and its number. */
const keepAmounts = (text: string) => text.replace(/KES /g, "KES\u00a0");

/** The campaign's name stands out inside its sentence. */
function Sentence({ line: { about, text } }: { line: Line }) {
  const at = about ? text.indexOf(about) : -1;
  if (at < 0) return <p>{keepAmounts(text)}</p>;
  return <p>{keepAmounts(text.slice(0, at))}<b>{about}</b>{keepAmounts(text.slice(at + about!.length))}</p>;
}

function WeekCard({ week }: { week: Week }) {
  const { title, note, days } = weekWords(week);
  const top = Math.max(...week.values);
  return (
    <section className="card">
      <h2 className="report-title">{title}</h2>
      <p className="muted">{note}</p>
      <ul className="weekdays">
        {days.map((day, i) => <li key={day.name} className={i === week.best ? "best" : undefined}><b>{day.value}</b><i style={{ height: `${(week.values[i] / top) * 68}%` }} /><span aria-hidden="true">{day.name.slice(0, 3)}</span><span className="sr-only">{day.name}</span></li>)}
      </ul>
    </section>
  );
}
