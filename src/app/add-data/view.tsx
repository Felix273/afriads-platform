"use client";

import { ExternalLink, FileSpreadsheet, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { PageHead } from "@/components/results";
import { Board, City } from "@/components/street";
import { Field, Notice } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { money, number, plural } from "@/lib/format";
import { FIELDS, guessMapping, readFile, readTable, type Cell, type Mapping } from "@/lib/import";
import { dataRange } from "@/lib/metrics";
import { deleteWorkspace, loadSample, replaceResults, useWorkspace } from "@/lib/store";
import type { ResultRow, Workspace } from "@/lib/types";
import "./add-data.css";

type Upload = { id: string; name: string; table: Cell[][]; mapping: Mapping };
const FULL = "Your browser is out of space, so nothing was saved. Try a shorter period.";

export function View() {
  const workspace = useWorkspace()!;
  const router = useRouter();
  const [upload, setUpload] = useState<Upload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [over, setOver] = useState(false);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    setReading(true);
    try {
      const table = await readFile(file);
      setUpload({ id: crypto.randomUUID(), name: file.name, table, mapping: guessMapping(table[0]) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not read this file.");
    }
    setReading(false);
  }
  // The whole page takes the file, so a near miss does not make the browser open it instead.
  function dragOver(event: DragEvent) {
    event.preventDefault();
    setOver(true);
  }
  function dragLeave(event: DragEvent) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
  }
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    void choose(event.dataTransfer.files[0]);
  }

  const drag = { className: "stack", onDragOver: dragOver, onDragLeave: dragLeave, onDrop: drop };
  if (upload) return <div {...drag}>{error && <Notice kind="error" title="We could not use that file">{error}</Notice>}<Check key={upload.id} upload={upload} workspace={workspace} onChange={setUpload} onCancel={() => setUpload(null)} /></div>;

  const { source } = workspace;
  const range = dataRange(workspace.rows);
  const dates = range && `${formatDate(range.from)} to ${formatDate(range.to)}`;
  const sample = () => (loadSample() ? router.push("/overview") : setError(FULL));
  return (
    <div {...drag}>
      <PageHead title="Add results" />
      {error && <Notice kind="error" title="We could not use that file">{error}</Notice>}
      <City label="Add your results" className="res">
        <div className="res-row">
          <div>
            <h2>{source === "file" ? "Your results are up" : source === "sample" ? "Now try it with your own ads" : "Let’s see what your ads bring in"}</h2>
            <p className="street-sub">
              {source === "file" ? "Add a newer file any time. It replaces this one, and sales you added yourself stay."
                : source === "sample" ? "You are looking at made-up results. Add your own file and they make way for the real thing."
                : `Welcome, ${workspace.businessName}. Bring one file from Meta, and we show you what each sale cost.`}
            </p>
            <div className="res-choices">
              <label className="button main large">
                {source === "file" ? "Choose a newer file" : "Choose a file"}
                <input className="sr-only" id="results-file" type="file" accept=".csv,.xlsx" onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }} />
              </label>
              {source === null && <button className="button large" type="button" onClick={sample}>Look around first</button>}
              {source !== null && <Link className="button large" href="/overview">See the overview</Link>}
            </div>
            <p className="res-safe">In this preview, your file stays in this browser. It is not sent anywhere.</p>
          </div>
          <div className={source === "file" ? "sign best" : "sign"}>
            <Board name={workspace.fileName ?? (source === "sample" ? "Sample data" : workspace.businessName)} note={dates ?? "Waiting for your results"}>
              <label className={`sign-face res-face${over ? " over" : source === "file" ? " full" : ""}`} htmlFor="results-file">
                {source === "file" && !over && !reading
                  ? <><small>Total spend</small><b>{money(workspace.rows.reduce((sum, row) => sum + row.spend, 0))}</b></>
                  : <FileSpreadsheet size={32} strokeWidth={1.5} aria-hidden />}
                <span role="status">{reading ? "Reading your file" : over ? "Let go to add it" : source === "file" ? "" : "Your file goes here"}</span>
                <small>{source === "file" && "Newer file: "}.csv or .xlsx, up to 5 MB</small>
              </label>
            </Board>
          </div>
        </div>
      </City>

      <section className="card res-how">
        <header>
          <div><h2>Get your file from Meta</h2><p className="muted">This is easier on a computer.</p></div>
          <a className="button second" href="https://adsmanager.facebook.com/" target="_blank" rel="noreferrer">Open Ads Manager<ExternalLink size={16} aria-hidden /><span className="sr-only"> in a new tab</span></a>
        </header>
        <ol>
          <li><h3>Choose what to show</h3><p>Open the Campaigns tab and pick your dates. Under Breakdown, choose Day. Add Platform if you can.</p></li>
          <li><h3>Check the columns</h3><p>Your table needs these three.</p><ul><li>Amount spent</li><li>Link clicks</li><li>Purchases</li></ul></li>
          <li><h3>Export it</h3><p>Choose Export, then .csv or .xlsx. Bring that file back here.</p></li>
        </ol>
        <p className="muted small">Ads somewhere else? Any spreadsheet works if it has the campaign, date, spend and clicks, in Kenyan shillings.</p>
      </section>

      {source === null && <p className="res-none">No ads yet? <Link href="/create">Create an ad</Link></p>}
      {source === "file" && (
        <section className="card row">
          <div><h2 className="card-title">Want the example back?</h2><p className="muted">Made-up results show how AfriAds works. They replace the file you added.</p></div>
          <button className="button second" type="button" onClick={sample}>Use sample data</button>
        </section>
      )}
      <Delete name={workspace.businessName} />
    </div>
  );
}

function Delete({ name }: { name: string }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="card row">
      <div><h2 className="card-title">Delete this workspace</h2><p className="muted">Removes {name} and all its results from this browser. You cannot undo this.</p></div>
      {confirming ? (
        <div className="page-actions">
          <button className="button second" type="button" onClick={() => setConfirming(false)}>Keep it</button>
          <button className="button delete" type="button" autoFocus onClick={() => deleteWorkspace()}><Trash2 size={16} aria-hidden />Yes, delete it</button>
        </div>
      ) : <button className="button delete" type="button" onClick={() => setConfirming(true)}><Trash2 size={16} aria-hidden />Delete</button>}
    </section>
  );
}

/** Each ad's money and sales, biggest first, so people can compare them with Ads Manager. */
function byAd(rows: ResultRow[]) {
  const ads = new Map<string, { spend: number; sales: number | null }>();
  for (const row of rows) {
    const ad = ads.get(row.campaign) ?? { spend: 0, sales: null };
    ads.set(row.campaign, { spend: ad.spend + row.spend, sales: row.sales === null ? ad.sales : (ad.sales ?? 0) + row.sales });
  }
  return [...ads].map(([name, ad]) => ({ name, ...ad })).sort((a, b) => b.spend - a.spend);
}

const SHOWN = 6;
const shownCell = (cell: Cell) => (cell instanceof Date ? formatDate(cell.toISOString().slice(0, 10)) : String(cell ?? "").trim());

function Check({ upload, workspace, onChange, onCancel }: { upload: Upload; workspace: Workspace; onChange: (upload: Upload) => void; onCancel: () => void }) {
  const router = useRouter();
  const title = useRef<HTMLHeadingElement>(null);
  const [failed, setFailed] = useState(false);
  const result = useMemo(() => readTable(upload.table, upload.mapping), [upload]);
  const [open] = useState(result.blocked !== null);
  const range = dataRange(result.rows);
  const ads = byAd(result.rows);
  const spend = result.rows.reduce((sum, row) => sum + row.spend, 0);
  const ready = result.blocked === null && range !== null;
  const replacing = workspace.rows.length > 0;

  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, []);

  function save() {
    if (replaceResults(result.rows, upload.name)) router.push("/overview");
    else setFailed(true);
  }

  return (
    <>
      <PageHead title="Check your file" />
      <City label="What we found" className="res">
        <div className="res-row">
          <div>
            <h2 ref={title} tabIndex={-1}>{ready ? `We found ${plural(ads.length, "ad")}` : "This file is not ready yet"}</h2>
            <p className="street-sub">{ready ? "Compare the total with Ads Manager. If it matches, you are ready." : result.blocked}</p>
            <div className="res-choices">
              <button className="button main large" type="button" disabled={!ready} onClick={save}>{replacing ? "Replace results" : "Add results"}</button>
              <button className="button large" type="button" onClick={onCancel}>Choose another file</button>
            </div>
            {ready && replacing && <p className="res-safe">{workspace.source === "sample" ? "The sample data goes away." : `This replaces ${workspace.fileName}. Sales you added yourself stay.`}</p>}
          </div>
          <div className={ready ? "sign best" : "sign"}>
            <Board name={upload.name} note={ready ? `${formatDate(range.from)} to ${formatDate(range.to)}` : "Not added yet"}>
              {ready
                ? <div className="sign-face res-face full"><small>Total spend</small><b>{money(spend)}</b></div>
                : <div className="sign-face res-face"><FileSpreadsheet size={32} strokeWidth={1.5} aria-hidden /><span>Nothing to show yet</span></div>}
            </Board>
          </div>
        </div>
      </City>
      {failed && <Notice kind="error" title="We could not save your results">{FULL}</Notice>}
      {result.problems.length > 0 && (
        <Notice kind="warning" title={`${plural(result.problems.length, "row")} will be left out`}>
          <ul>{result.problems.slice(0, 5).map((problem) => <li key={problem.line}>Row {problem.line}: {problem.message}</li>)}</ul>
          {result.problems.length > 5 && <p>And {number(result.problems.length - 5)} more.</p>}
        </Notice>
      )}
      {ready && (
        <section className="card">
          <h2 className="card-title">Do these look right?</h2>
          <table>
            <thead><tr><th>Ad</th><th className="num">Spend</th><th className="num">Sales</th></tr></thead>
            <tbody>{ads.slice(0, SHOWN).map((ad) => <tr key={ad.name}><th scope="row">{ad.name}</th><td className="num">{money(ad.spend)}</td><td className="num">{ad.sales === null ? "Not in file" : number(ad.sales)}</td></tr>)}</tbody>
          </table>
          {ads.length > SHOWN && <p className="muted small res-more">And {plural(ads.length - SHOWN, "more ad", "more ads")}.</p>}
          {result.notes.map((note) => <p className="muted small res-more" key={note}>{note}</p>)}
        </section>
      )}
      <details className="card res-columns" open={open}>
        <summary>Which column is which?</summary>
        <p className="muted">We matched what we could. Change anything that looks wrong.</p>
        <div>
          {FIELDS.map(({ field, label, required, help }) => {
            const column = upload.mapping[field];
            const first = column === null ? "" : shownCell(upload.table.slice(1).find((row) => shownCell(row[column]) !== "")?.[column]);
            return (
              <Field key={field} label={required ? label : `${label} (optional)`} help={first ? `First one: ${first.length > 40 ? `${first.slice(0, 40)}…` : first}` : help}>
                {(props) => (
                  <select {...props} value={column ?? ""} onChange={(event) => onChange({ ...upload, mapping: { ...upload.mapping, [field]: event.target.value === "" ? null : Number(event.target.value) } })}>
                    <option value="">{required ? "Choose a column" : "Not in this file"}</option>
                    {upload.table[0].map((heading, index) => <option key={index} value={index}>{String(heading ?? "").trim() || `Column ${index + 1}`}</option>)}
                  </select>
                )}
              </Field>
            );
          })}
        </div>
      </details>
    </>
  );
}
