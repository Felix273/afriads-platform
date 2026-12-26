import { isoFromParts, toIso } from "./dates";
import type { ResultRow } from "./types";

export type Cell = string | number | boolean | Date | null | undefined;
export type Field = "campaign" | "start" | "end" | "spend" | "clicks" | "sales" | "channel" | "status";
export type Mapping = Record<Field, number | null>;

export const FIELDS: { field: Field; label: string; required: boolean; help?: string }[] = [
  { field: "campaign", label: "Campaign name", required: true },
  { field: "start", label: "Date", required: true, help: "The day, or the first day the row covers." },
  { field: "end", label: "End date", required: false, help: "Only if each row covers more than one day." },
  { field: "spend", label: "Spend", required: true },
  { field: "clicks", label: "Clicks", required: true },
  { field: "sales", label: "Sales", required: false, help: "Purchases only. “Results” can mean likes or messages." },
  { field: "channel", label: "Channel", required: false },
  { field: "status", label: "Status", required: false },
];

/** Accepted headings in order of preference. The first match wins. */
const HEADINGS: Record<Field, string[]> = {
  campaign: ["campaign name", "campaign"],
  start: ["day", "date", "reporting starts", "start date"],
  end: ["reporting ends", "end date"],
  spend: ["amount spent", "spend", "cost"],
  clicks: ["link clicks", "clicks", "clicks (all)"],
  sales: ["purchases", "website purchases", "sales"],
  channel: ["platform", "publisher platform", "channel"],
  status: ["campaign delivery", "delivery status", "status"],
};

const text = (cell: Cell) => (cell === null || cell === undefined ? "" : String(cell).trim());

/** "Amount spent (KES)" becomes { name: "amount spent", currency: "KES" }. */
function readHeading(cell: Cell) {
  const lower = text(cell).toLowerCase().replace(/\s+/g, " ");
  const match = lower.match(/^(.*?)\s*\(([a-z]{3})\)$/);
  return match && match[2] !== "all" ? { name: match[1], currency: match[2].toUpperCase() } : { name: lower, currency: null };
}

export function guessMapping(headings: Cell[]): Mapping {
  const names = headings.map((heading) => readHeading(heading).name);
  const find = (field: Field) => {
    for (const option of HEADINGS[field]) {
      const index = names.indexOf(option);
      if (index >= 0) return index;
    }
    return null;
  };
  const mapping = Object.fromEntries(FIELDS.map(({ field }) => [field, find(field)])) as Mapping;
  // A daily export also carries the whole export's start and end dates. Those are not the row's dates.
  if (mapping.start !== null && ["day", "date"].includes(names[mapping.start])) mapping.end = null;
  return mapping;
}

/** Reads a figure without guessing. Returns undefined when it is not clearly a number. */
export function readNumber(cell: Cell): number | null | undefined {
  if (typeof cell === "number") return Number.isFinite(cell) && cell >= 0 ? cell : undefined;
  const value = text(cell).replace(/^(kes|ksh)\.?\s*/i, "").replace(/\s/g, "");
  if (value === "" || value === "-" || value === "—") return null;
  if (/^\d+(\.\d+)?$/.test(value) || /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) return Number(value.replace(/,/g, ""));
  return undefined;
}

type DayOrder = "day-first" | "month-first";
const SLASHED = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/;

function readDate(cell: Cell, order: DayOrder): string | null {
  if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? null : toIso(cell);
  const value = text(cell);
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return isoFromParts(+iso[1], +iso[2], +iso[3]);
  const slashed = value.match(SLASHED);
  if (!slashed) return null;
  const [first, second, year] = slashed.slice(1).map(Number);
  return order === "day-first" ? isoFromParts(year, second, first) : isoFromParts(year, first, second);
}

/** 03/04/2026 is 3 April or 4 March. Look through the whole column for a date that settles it. */
function findDayOrder(cells: Cell[]): { order: DayOrder; certain: boolean } {
  let slashed = false;
  for (const cell of cells) {
    const match = cell instanceof Date ? null : text(cell).match(SLASHED);
    if (!match) continue;
    slashed = true;
    if (+match[1] > 12) return { order: "day-first", certain: true };
    if (+match[2] > 12) return { order: "month-first", certain: true };
  }
  return { order: "day-first", certain: !slashed };
}

const CHANNELS: Record<string, string> = {
  facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", audience_network: "Audience Network", "audience network": "Audience Network",
};

export type ImportProblem = { line: number; message: string };
export type ImportResult = {
  rows: ResultRow[];
  problems: ImportProblem[];
  notes: string[];
  /** Set when the file cannot be used at all. */
  blocked: string | null;
};

export function readTable(table: Cell[][], mapping: Mapping): ImportResult {
  const result: ImportResult = { rows: [], problems: [], notes: [], blocked: null };
  const missing = FIELDS.filter(({ field, required }) => required && mapping[field] === null);
  if (missing.length > 0) {
    result.blocked = `Choose a column for ${missing.map(({ label }) => label.toLowerCase()).join(", ")}.`;
    return result;
  }

  const [headings, ...body] = table;
  const currency = readHeading(headings[mapping.spend!]).currency;
  if (currency && currency !== "KES") {
    result.blocked = `This file is in ${currency}. AfriAds only reads Kenyan shillings (KES) for now, and we will not guess an exchange rate.`;
    return result;
  }
  if (!currency) result.notes.push("The file does not say which currency it uses. We read the spend as Kenyan shillings.");

  const at = (row: Cell[], field: Field) => (mapping[field] === null ? null : row[mapping[field]!]);
  const { order, certain } = findDayOrder(body.flatMap((row) => [at(row, "start"), at(row, "end")]));
  if (!certain) result.notes.push("Dates like 03/04/2026 were read day first, as 3 April. Check that the dates look right.");

  const merged = new Map<string, ResultRow>();
  let totalsRows = 0;

  body.forEach((row, index) => {
    const line = index + 2;
    if (row.every((cell) => text(cell) === "")) return;
    const campaign = text(at(row, "campaign"));
    // Meta adds a totals row with no campaign name. Counting it would double every figure.
    if (campaign === "") {
      totalsRows += 1;
      return;
    }

    const start = readDate(at(row, "start"), order);
    const end = mapping.end === null ? start : readDate(at(row, "end"), order);
    if (!start || !end) return void result.problems.push({ line, message: "The date is missing or not one we can read." });
    if (end < start) return void result.problems.push({ line, message: "The end date is before the start date." });

    const spend = readNumber(at(row, "spend"));
    const clicks = readNumber(at(row, "clicks"));
    const sales = mapping.sales === null ? null : readNumber(at(row, "sales"));
    if (spend === undefined || spend === null) return void result.problems.push({ line, message: "The spend is missing or not a number." });
    if (clicks === undefined) return void result.problems.push({ line, message: "The clicks are not a number." });
    if (sales === undefined) return void result.problems.push({ line, message: "The sales are not a number." });

    const rawChannel = text(at(row, "channel"));
    const channel = rawChannel === "" ? "All channels" : CHANNELS[rawChannel.toLowerCase()] ?? rawChannel;
    const next: ResultRow = {
      campaign, channel, start, end, spend,
      // Ad platforms leave a cell blank when the count is zero.
      clicks: clicks ?? 0,
      sales: mapping.sales === null ? null : sales ?? 0,
      status: text(at(row, "status")) || null,
    };
    const key = JSON.stringify([campaign, channel, start, end]);
    const seen = merged.get(key);
    if (seen) {
      seen.spend += next.spend;
      seen.clicks += next.clicks;
      seen.sales = seen.sales === null || next.sales === null ? null : seen.sales + next.sales;
    } else merged.set(key, next);
  });

  result.rows = [...merged.values()];
  if (totalsRows > 0) result.notes.push(`We skipped ${totalsRows === 1 ? "1 row" : `${totalsRows} rows`} with no campaign name, such as the totals row.`);
  if (mapping.sales === null) result.notes.push("There is no sales column, so cost for each sale will show as not available. You can add sales yourself on the Campaigns page.");
  if (result.rows.length === 0) result.blocked = "We could not read any results from this file.";
  return result;
}

/** Finds the heading row, since some exports put a title or blank lines above it. */
export function trimToHeadings(table: Cell[][]): Cell[][] {
  const index = table.slice(0, 15).findIndex((row) => {
    const mapping = guessMapping(row);
    return mapping.campaign !== null && mapping.spend !== null;
  });
  const start = index >= 0 ? index : table.findIndex((row) => row.some((cell) => text(cell) !== ""));
  return start < 0 ? [] : table.slice(start);
}

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function readFile(file: File): Promise<Cell[][]> {
  if (file.size > MAX_FILE_BYTES) throw new Error("This file is over 5 MB. Export a shorter period and try again.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  let table: Cell[][];
  if (extension === "csv") {
    const { default: Papa } = await import("papaparse");
    table = Papa.parse<string[]>(await file.text(), { skipEmptyLines: false }).data;
  } else if (extension === "xlsx") {
    const { readSheet } = await import("read-excel-file/browser");
    try {
      table = (await readSheet(file)) as Cell[][];
    } catch {
      throw new Error("We could not open this Excel file. Save it again as .xlsx or .csv and try once more.");
    }
  } else throw new Error("Choose a .csv or .xlsx file.");
  const trimmed = trimToHeadings(table);
  if (trimmed.length < 2) throw new Error("This file has no results in it. Check that you exported the right report.");
  return trimmed;
}
