"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { barDates, litShape } from "@/components/billboard";
import { PictureButton } from "@/components/picture-button";
import { artPicker, Poster, type Art } from "@/components/poster";
import { NoResults, NothingInPeriod, PageHead, PeriodPicker, useChosenAd, useResults } from "@/components/results";
import { City, Sign } from "@/components/street";
import { Field, Status } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { money, number, plural } from "@/lib/format";
import { dataRange, timeline, type CampaignTotals, type Summary, type Timeline } from "@/lib/metrics";
import { buildReport } from "@/lib/report";
import { addSale, removeSale } from "@/lib/store";
import type { Workspace } from "@/lib/types";
import "./campaigns.css";

const running = (item: CampaignTotals) => /^active$/i.test(item.status ?? "");
const FILTERS: [string, (item: CampaignTotals) => boolean][] = [
  ["All ads", () => true],
  ["Active", running],
  ["Not running", (item) => item.status !== null && !running(item)],
  ["Need sales", (item) => item.sales === null],
];

export function View() {
  const { workspace, summary } = useResults();
  const [editing, setEditing] = useState<string | null>(null);
  if (!summary) return <><PageHead title="Campaigns" /><NoResults /></>;
  return (
    <>
      <PageHead title="Campaigns" summary={summary}><PeriodPicker /></PageHead>
      {summary.campaigns.length === 0 ? <NothingInPeriod leftOut={summary.leftOut} /> : <Ads workspace={workspace} summary={summary} onSales={setEditing} />}
      {editing && (
        <SalesDialog
          campaign={editing} result={summary.campaigns.find((item) => item.name === editing)} range={dataRange(workspace.rows)!}
          entries={workspace.enteredSales.filter((sale) => sale.campaign === editing)} onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function Ads({ workspace, summary, onSales }: { workspace: Workspace; summary: Summary; onSales: (name: string) => void }) {
  const [filter, setFilter] = useState(0);
  const [find, setFind] = useState("");
  const { campaigns } = summary;
  const art = artPicker(workspace);
  const { measure, bars } = buildReport(summary);
  const cheapest = measure === "Cost for each sale" && bars.length > 1 && !bars[1].best ? bars[0].name : null;
  const counts = FILTERS.map(([, test]) => campaigns.filter(test).length);
  // A filter can empty itself, for example when the last missing sales are added.
  const chosen = counts[filter] > 0 ? filter : 0;
  const shown = campaigns.filter(FILTERS[chosen][1]).filter((item) => item.name.toLowerCase().includes(find.trim().toLowerCase()));

  return (
    <>
      <Next campaigns={campaigns} cheapest={cheapest} art={art} onSales={onSales} />
      <div className="camp-tools">
        <div className="camp-filters" role="group" aria-label="Show">
          {FILTERS.map(([label], i) => counts[i] > 0 && <button key={label} type="button" aria-pressed={i === chosen} onClick={() => setFilter(i)}>{label} <span>{number(counts[i])}</span></button>)}
        </div>
        <div className="find">
          <Search size={16} aria-hidden />
          <input type="search" aria-label="Find an ad" placeholder="Find an ad" value={find} onChange={(event) => setFind(event.target.value)} />
        </div>
      </div>
      <p className="sr-only" role="status">{number(shown.length)} of {plural(campaigns.length, "ad")}</p>
      {shown.length === 0 && <p className="card muted">No ad here matches “{find.trim()}”.</p>}
      <p className="muted small camp-key">The light on each ad follows its own sales over time.</p>
      <ul className="camp-cards">
        {shown.map((item) => (
          <AdCard
            key={item.name} item={item} art={art(item.name)} cheapest={item.name === cheapest} onSales={() => onSales(item.name)}
            time={timeline(workspace.rows.filter((row) => row.campaign === item.name), workspace.enteredSales, summary.range)}
          />
        ))}
      </ul>
    </>
  );
}

/** The one thing worth doing now: add missing sales, or do more of what works. */
function Next({ campaigns, cheapest, art, onSales }: { campaigns: CampaignTotals[]; cheapest: string | null; art: (name: string) => Art; onSales: (name: string) => void }) {
  const missing = campaigns.filter((item) => item.sales === null);
  const best = campaigns.find((item) => item.name === cheapest);
  const item = missing[0] ?? best;
  if (!item) return null;
  return (
    <City label="What to do next" className="next">
      <div className="next-row">
        <div>
          <h2>{missing.length > 0 ? `Did ${item.name} pay for itself?` : `${item.name} brings your cheapest sales`}</h2>
          <p className="street-sub">
            {missing.length > 0
              ? `It spent ${money(item.spend)} and brought ${plural(item.clicks, "click")}. Add its sales to find out.${missing.length > 1 ? ` ${plural(missing.length - 1, "more ad needs", "more ads need")} sales too.` : ""}`
              : `Each one cost ${money(item.costPerSale!)}. Think about moving some money to it.`}
          </p>
          {missing.length > 0
            ? <button type="button" className="button main" onClick={() => onSales(item.name)}>Add its sales</button>
            : <Link className="button main" href="/create">Create a similar ad</Link>}
        </div>
        <ul className="next-sign">
          <Sign name={item.name} note={`${money(item.spend)} spent`} lit={missing.length > 0 ? 0 : 1} best={missing.length === 0} art={art(item.name)} words={item.sales === null ? null : plural(item.sales, "sale")} />
        </ul>
      </div>
    </City>
  );
}

function AdCard({ item, art, time: daily, cheapest, onSales }: { item: CampaignTotals; art: Art; time: Timeline | null; cheapest: boolean; onSales: () => void }) {
  const router = useRouter();
  const [, setChosen] = useChosenAd();
  // Typed sales are often one total on one date, which says nothing about each day.
  const time = item.salesFrom === "you" ? null : daily;
  const values = time?.bars.map((bar) => bar.sales ?? 0) ?? [];
  const top = Math.max(0, ...values);
  const best = time && top > 0 && values.indexOf(top) === values.lastIndexOf(top) ? time.bars[values.indexOf(top)] : null;
  const unknown = item.sales === null;
  return (
    <li className="card camp-card">
      <div className={unknown ? "camp-face unknown" : "camp-face"}>
        <Poster arts={[art]} className="dim" />
        {!unknown && item.sales! > 0 && <Poster arts={[art]} className="lit" style={time ? { clipPath: litShape(values) } : undefined} />}
        {unknown && <button type="button" className="button main" onClick={onSales}>Add sales<span className="sr-only"> for {item.name}</span></button>}
      </div>
      <div className="camp-body">
        <div className="camp-title"><h2>{item.name}</h2>{item.status && <Status value={item.status} />}</div>
        <p className="muted small">
          {unknown ? "Sales are not recorded, so this ad stays dark." : item.salesFrom === "you" ? "Sales added by you" : best ? `Best ${time!.unit === "4 weeks" ? "stretch" : time!.unit}: ${plural(top, "sale")}, ${barDates(best)}` : item.sales === 0 ? "No sales yet" : item.channels.join(" and ")}
        </p>
        <dl>
          <div><dt>Spend</dt><dd>{money(item.spend)}</dd></div>
          {unknown && <div><dt>Clicks</dt><dd>{number(item.clicks)}</dd></div>}
          <div><dt>Sales</dt><dd>{unknown ? "Unknown" : number(item.sales!)}</dd></div>
          {!unknown && <div><dt>Each sale</dt><dd>{item.costPerSale === null ? "None yet" : cheapest ? <mark>{money(item.costPerSale)}</mark> : money(item.costPerSale)}</dd></div>}
        </dl>
        <div className="camp-actions">
          <button type="button" className="link" onClick={() => { setChosen(item.name); router.push("/overview"); }}>See results<span className="sr-only"> for {item.name}</span></button>
          {item.salesFrom === "you" && <button type="button" className="link" onClick={onSales}>Change sales<span className="sr-only"> for {item.name}</span></button>}
          <PictureButton campaign={item.name} has={art.src !== null} />
        </div>
      </div>
    </li>
  );
}

function SalesDialog({ campaign, result, range, entries, onClose }: {
  campaign: string; result: CampaignTotals | undefined; range: { from: string; to: string }; entries: { id: string; date: string; count: number }[]; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [errors, setErrors] = useState<{ count?: string; date?: string }>({});
  useEffect(() => dialog.current?.showModal(), []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const count = Number(data.get("count"));
    const date = String(data.get("date"));
    const next: typeof errors = {};
    if (!data.get("count") || !Number.isInteger(count) || count < 0 || count > 1_000_000) next.count = "Enter a whole number, 0 or more.";
    if (!date || date < range.from || date > range.to) next.date = `Choose a date from ${formatDate(range.from)} to ${formatDate(range.to)}.`;
    if (!next.count && !next.date && !addSale({ campaign, date, count })) next.count = "Your browser is out of space, so this was not saved.";
    setErrors(next);
    if (!next.count && !next.date) {
      form.reset();
      form.querySelector<HTMLInputElement>("[name=count]")?.focus();
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="sales-title">
      <h2 id="sales-title">Add sales for {campaign}</h2>
      <p className="muted">Count the sales you know came from this campaign.</p>
      <form className="sales-form" onSubmit={submit} noValidate>
        <Field label="Number of sales" error={errors.count}>{(props) => <input {...props} name="count" type="number" min={0} step={1} inputMode="numeric" />}</Field>
        <Field label="Date" error={errors.date}>{(props) => <input {...props} name="date" type="date" min={range.from} max={range.to} defaultValue={range.to} />}</Field>
        <button className="button main" type="submit">Add sales</button>
      </form>
      {entries.length > 0 && result?.costPerSale != null && (
        <p className="sales-result" role="status">With {plural(result.sales!, "sale")}, each one cost <b>{money(result.costPerSale)}</b>.</p>
      )}
      {entries.length > 0 && (
        <ul className="entries">
          {[...entries].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => (
            <li key={entry.id}>
              <span><strong>{plural(entry.count, "sale")}</strong> on {formatDate(entry.date)}</span>
              <button type="button" className="link" onClick={() => removeSale(entry.id)}>Remove<span className="sr-only"> {plural(entry.count, "sale")} on {formatDate(entry.date)}</span></button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="button second" onClick={() => dialog.current?.close()}>Done</button>
    </dialog>
  );
}
