"use client";

import { FileSpreadsheet, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type DragEvent } from "react";
import { PageHead } from "@/components/results";
import { Field, Notice } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { money, number, plural } from "@/lib/format";
import { FIELDS, guessMapping, readFile, readTable, type Cell, type Mapping } from "@/lib/import";
import { dataRange } from "@/lib/metrics";
import { deleteWorkspace, loadSample, replaceResults, useWorkspace } from "@/lib/store";

type Upload = { name: string; table: Cell[][]; mapping: Mapping };
const FULL = "Your browser is out of space, so nothing was saved. Try a shorter period.";

export function View() {
  const workspace = useWorkspace()!;
  const router = useRouter();
  const [upload, setUpload] = useState<Upload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      const table = await readFile(file);
      setUpload({ name: file.name, table, mapping: guessMapping(table[0]) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not read this file.");
    }
  }
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    void choose(event.dataTransfer.files[0]);
  }

  if (upload) return <Check upload={upload} replacing={workspace.rows.length > 0} onChange={setUpload} onCancel={() => setUpload(null)} />;

  const range = dataRange(workspace.rows);
  return (
    <>
      <PageHead title="Add results" />
      {error && <Notice kind="error" title="We could not use that file">{error}</Notice>}
      {range && (
        <Notice kind="success" title={workspace.source === "sample" ? "You are looking at sample data" : `You are using ${workspace.fileName}`}>
          Results from {formatDate(range.from)} to {formatDate(range.to)}. A new file replaces them.
        </Notice>
      )}
      <div className="columns">
        <section className="card">
          <h2 className="card-title">Upload a spreadsheet</h2>
          <label className={over ? "drop over" : "drop"} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
            <FileSpreadsheet size={24} strokeWidth={1.75} aria-hidden />
            <span><strong>Choose a file</strong> or drop it here</span>
            <span className="muted small">.csv or .xlsx, up to 5 MB</span>
            <input className="sr-only" type="file" accept=".csv,.xlsx" onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
          <p className="muted small">In this preview, your file is read and kept in this browser. It is not sent anywhere.</p>
        </section>
        <section className="card">
          <h2 className="card-title">Get the file from Meta</h2>
          <ol className="steps">
            <li>Open Ads Manager and choose the Campaigns tab.</li>
            <li>Pick your dates.</li>
            <li>Under Breakdown, choose Day. Add Platform if you can.</li>
            <li>Make sure the columns include Amount spent, Link clicks and Purchases.</li>
            <li>Choose Export, then .csv or .xlsx.</li>
          </ol>
        </section>
      </div>
      {workspace.source !== "sample" && (
        <section className="card row">
          <div><h2 className="card-title">Just looking around?</h2><p className="muted">Use made-up results to see how AfriAds works.{workspace.source === "file" && " This replaces the file you added."}</p></div>
          <button className="button second" type="button" onClick={() => (loadSample() ? router.push("/overview") : setError(FULL))}>Use sample data</button>
        </section>
      )}
      <section className="card row">
        <div><h2 className="card-title">Delete this workspace</h2><p className="muted">Removes {workspace.businessName} and all its results from this browser. You cannot undo this.</p></div>
        {confirming ? (
          <div className="page-actions">
            <button className="button second" type="button" onClick={() => setConfirming(false)}>Keep it</button>
            <button className="button delete" type="button" autoFocus onClick={() => deleteWorkspace()}><Trash2 size={16} aria-hidden />Yes, delete it</button>
          </div>
        ) : <button className="button delete" type="button" onClick={() => setConfirming(true)}><Trash2 size={16} aria-hidden />Delete</button>}
      </section>
    </>
  );
}

function Check({ upload, replacing, onChange, onCancel }: { upload: Upload; replacing: boolean; onChange: (upload: Upload) => void; onCancel: () => void }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const result = useMemo(() => readTable(upload.table, upload.mapping), [upload]);
  const range = dataRange(result.rows);
  const spend = result.rows.reduce((sum, row) => sum + row.spend, 0);

  function save() {
    if (replaceResults(result.rows, upload.name)) router.push("/overview");
    else setFailed(true);
  }

  return (
    <>
      <PageHead title="Check your file" />
      <div className="columns wide-left">
        <section className="card">
          <h2 className="card-title">Which column is which?</h2>
          <p className="muted">We matched what we could from {upload.name}. Change anything that looks wrong.</p>
          <div className="mapping">
            {FIELDS.map(({ field, label, required, help }) => (
              <Field key={field} label={required ? label : `${label} (optional)`} help={help}>
                {(props) => (
                  <select {...props} value={upload.mapping[field] ?? ""} onChange={(event) => onChange({ ...upload, mapping: { ...upload.mapping, [field]: event.target.value === "" ? null : Number(event.target.value) } })}>
                    <option value="">{required ? "Choose a column" : "Not in this file"}</option>
                    {upload.table[0].map((heading, index) => <option key={index} value={index}>{String(heading ?? "").trim() || `Column ${index + 1}`}</option>)}
                  </select>
                )}
              </Field>
            ))}
          </div>
        </section>
        <section className="card stack">
          <h2 className="card-title">What we found</h2>
          {result.blocked ? <Notice kind="error" title="This file is not ready yet">{result.blocked}</Notice> : range && (
            <dl className="found">
              <div><dt>Campaigns</dt><dd>{number(new Set(result.rows.map((row) => row.campaign)).size)}</dd></div>
              <div><dt>Dates</dt><dd>{formatDate(range.from)} to {formatDate(range.to)}</dd></div>
              <div><dt>Total spend</dt><dd>{money(spend)}</dd></div>
            </dl>
          )}
          {!result.blocked && <p className="muted small">Compare the total spend with Ads Manager before you go on.</p>}
          {result.problems.length > 0 && (
            <Notice kind="warning" title={`${plural(result.problems.length, "row")} will be left out`}>
              <ul>{result.problems.slice(0, 5).map((problem) => <li key={problem.line}>Row {problem.line}: {problem.message}</li>)}</ul>
              {result.problems.length > 5 && <p>And {number(result.problems.length - 5)} more.</p>}
            </Notice>
          )}
          {!result.blocked && result.notes.map((note) => <p className="muted small" key={note}>{note}</p>)}
          {failed && <Notice kind="error" title="We could not save your results">{FULL}</Notice>}
          <div className="page-actions">
            <button className="button main" type="button" disabled={result.blocked !== null} onClick={save}>{replacing ? "Replace results" : "Add results"}</button>
            <button className="button second" type="button" onClick={onCancel}>Choose another file</button>
          </div>
        </section>
      </div>
    </>
  );
}
