"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CampaignTable } from "@/components/campaign-table";
import { NoResults, NothingInPeriod, PageHead, PeriodPicker, useResults } from "@/components/results";
import { Field } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { plural } from "@/lib/format";
import { dataRange } from "@/lib/metrics";
import { addSale, removeSale } from "@/lib/store";

export function View() {
  const { workspace, summary } = useResults();
  const [find, setFind] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  if (!summary) return <><PageHead title="Campaigns" /><NoResults /></>;

  const matches = summary.campaigns.filter((item) => item.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <>
      <PageHead title="Campaigns" summary={summary}><PeriodPicker /></PageHead>
      {summary.campaigns.length === 0 ? <NothingInPeriod leftOut={summary.leftOut} /> : (
        <>
          <div className="find">
            <Search size={16} aria-hidden />
            <input type="search" aria-label="Find a campaign" placeholder="Find a campaign" value={find} onChange={(event) => setFind(event.target.value)} />
          </div>
          <section className="card flush">
            {matches.length > 0
              ? <CampaignTable campaigns={matches} onSales={setEditing} />
              : <p className="muted pad">No campaign matches “{find.trim()}”.</p>}
          </section>
          <p className="muted small note" role="status">{matches.length} of {plural(summary.campaigns.length, "campaign")}</p>
        </>
      )}
      {editing && (
        <SalesDialog
          campaign={editing} range={dataRange(workspace.rows)!}
          entries={workspace.enteredSales.filter((sale) => sale.campaign === editing)} onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function SalesDialog({ campaign, range, entries, onClose }: {
  campaign: string; range: { from: string; to: string }; entries: { id: string; date: string; count: number }[]; onClose: () => void;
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
