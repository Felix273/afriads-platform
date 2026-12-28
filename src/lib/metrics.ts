import { addDays, daysBetween } from "./dates";
import type { EnteredSale, Period, ResultRow } from "./types";

export type Range = { from: string; to: string };

export type CampaignTotals = {
  name: string;
  channels: string[];
  spend: number;
  clicks: number;
  costPerClick: number | null;
  sales: number | null;
  /** Who supplied the sales figure, so it can be labelled honestly. */
  salesFrom: "file" | "you" | null;
  costPerSale: number | null;
  status: string | null;
};

export type Totals = {
  spend: number;
  clicks: number;
  costPerClick: number | null;
  sales: number | null;
  costPerSale: number | null;
  campaignCount: number;
  campaignsWithSales: string[];
};

export type Summary = {
  range: Range;
  campaigns: CampaignTotals[];
  totals: Totals;
  /** Rows that straddle the edge of the period. They cannot be split, so they are left out. */
  leftOut: number;
};

const ratio = (top: number, bottom: number) => (bottom > 0 ? top / bottom : null);

export function dataRange(rows: ResultRow[]): Range | null {
  if (rows.length === 0) return null;
  let from = rows[0].start;
  let to = rows[0].end;
  for (const row of rows) {
    if (row.start < from) from = row.start;
    if (row.end > to) to = row.end;
  }
  return { from, to };
}

/** Periods count back from the newest day in the data, not from today, so an older file still reads correctly. */
export function rangeFor(rows: ResultRow[], period: Period): Range | null {
  const all = dataRange(rows);
  if (!all || period === "all") return all;
  return { from: addDays(all.to, 1 - Number(period)), to: all.to };
}

export function summarise(rows: ResultRow[], entered: EnteredSale[], range: Range): Summary {
  const tracksSales = new Set(rows.filter((row) => row.sales !== null).map((row) => row.campaign));
  const groups = new Map<string, ResultRow[]>();
  let leftOut = 0;

  for (const row of rows) {
    if (row.end < range.from || row.start > range.to) continue;
    if (row.start < range.from || row.end > range.to) {
      leftOut += 1;
      continue;
    }
    groups.set(row.campaign, [...(groups.get(row.campaign) ?? []), row]);
  }

  const campaigns = [...groups].map(([name, own]): CampaignTotals => {
    const spend = own.reduce((sum, row) => sum + row.spend, 0);
    const clicks = own.reduce((sum, row) => sum + row.clicks, 0);
    let sales: number | null = null;
    let salesFrom: CampaignTotals["salesFrom"] = null;

    if (tracksSales.has(name)) {
      sales = own.reduce((sum, row) => sum + (row.sales ?? 0), 0);
      salesFrom = "file";
    } else {
      const typed = entered.filter((sale) => sale.campaign === name && sale.date >= range.from && sale.date <= range.to);
      if (typed.length > 0) {
        sales = typed.reduce((sum, sale) => sum + sale.count, 0);
        salesFrom = "you";
      }
    }

    const latest = own.reduce((a, b) => (b.end >= a.end ? b : a));
    return {
      name,
      channels: [...new Set(own.map((row) => row.channel))].sort(),
      spend,
      clicks,
      costPerClick: ratio(spend, clicks),
      sales,
      salesFrom,
      costPerSale: sales === null ? null : ratio(spend, sales),
      status: latest.status,
    };
  });
  campaigns.sort((a, b) => b.spend - a.spend);

  const spend = campaigns.reduce((sum, item) => sum + item.spend, 0);
  const clicks = campaigns.reduce((sum, item) => sum + item.clicks, 0);
  // Spending by campaigns with unknown sales must not inflate the cost of the sales we do know about.
  const known = campaigns.filter((item) => item.sales !== null);
  const sales = known.length ? known.reduce((sum, item) => sum + (item.sales ?? 0), 0) : null;
  const knownSpend = known.reduce((sum, item) => sum + item.spend, 0);

  return {
    range,
    campaigns,
    leftOut,
    totals: {
      spend,
      clicks,
      costPerClick: ratio(spend, clicks),
      sales,
      costPerSale: sales === null ? null : ratio(knownSpend, sales),
      campaignCount: campaigns.length,
      campaignsWithSales: known.map((item) => item.name).sort(),
    },
  };
}

/** Totals for the period just before, or null when the data does not cover all of it. */
export function previousTotals(rows: ResultRow[], entered: EnteredSale[], range: Range): Totals | null {
  const all = dataRange(rows);
  const length = daysBetween(range.from, range.to);
  const before = { from: addDays(range.from, -length), to: addDays(range.from, -1) };
  if (!all || all.from > before.from) return null;
  const summary = summarise(rows, entered, before);
  return summary.leftOut > 0 || summary.campaigns.length === 0 ? null : summary.totals;
}

/** Percent change, or null when there is nothing fair to compare with. */
export function change(now: number | null, before: number | null | undefined): number | null {
  if (now === null || before === null || before === undefined || before === 0) return null;
  return ((now - before) / before) * 100;
}

/** Sales figures are only comparable when the same campaigns reported them both times. */
export const sameSalesCoverage = (a: Totals, b: Totals) =>
  a.campaignsWithSales.join("\n") === b.campaignsWithSales.join("\n");

export type Bar = Range & { spend: number; clicks: number; sales: number | null };
export type Timeline = { unit: "day" | "week" | "4 weeks"; bars: Bar[] };

const MAX_BARS = 31;

/** Results over time, as days when they fit, then weeks, then stretches of four weeks.
 * Needs daily rows: a total for a month says nothing about its shape. */
export function timeline(rows: ResultRow[], entered: EnteredSale[], range: Range): Timeline | null {
  const inside = rows.filter((row) => row.end >= range.from && row.start <= range.to);
  if (inside.length === 0 || inside.some((row) => row.start !== row.end)) return null;

  // Start at the first day we have. Earlier days are unknown, and drawing them as zero would be wrong.
  const first = rows.reduce((day, row) => (row.start < day ? row.start : day), range.to);
  const days = daysBetween(first > range.from ? first : range.from, range.to);
  if (days < 2) return null;
  const [unit, size] = days <= MAX_BARS ? ["day", 1] as const : days <= MAX_BARS * 7 ? ["week", 7] as const : ["4 weeks", 28] as const;
  // Bars count back from the last day. A part week at the start would look like a false dip, so it is dropped.
  const count = Math.min(MAX_BARS, Math.floor(days / size));
  const start = addDays(range.to, 1 - count * size);
  const bars = Array.from({ length: count }, (_, i): Bar => {
    const from = addDays(start, i * size);
    return { from, to: addDays(from, size - 1), spend: 0, clicks: 0, sales: null };
  });
  const barFor = (day: string): Bar | undefined => (day < start || day > range.to ? undefined : bars[Math.floor((daysBetween(start, day) - 1) / size)]);

  // When the source tracks sales, a day without any is a real zero.
  const tracksSales = new Set(rows.filter((row) => row.sales !== null).map((row) => row.campaign));
  if (tracksSales.size > 0) for (const bar of bars) bar.sales = 0;
  for (const row of inside) {
    const bar = barFor(row.start);
    if (!bar) continue;
    bar.spend += row.spend;
    bar.clicks += row.clicks;
    if (row.sales !== null) bar.sales = (bar.sales ?? 0) + row.sales;
  }
  const names = new Set(inside.map((row) => row.campaign));
  for (const sale of entered) {
    const bar = barFor(sale.date);
    if (bar && names.has(sale.campaign) && !tracksSales.has(sale.campaign)) bar.sales = (bar.sales ?? 0) + sale.count;
  }
  return { unit, bars };
}

export type Week = { measure: "sales" | "clicks"; days: number; values: number[]; best: number | null };

/** Results for each day of the week, Monday first: averages from two weeks up, plain totals below that.
 * Sales people typed in are left out. They are often one total on one date, which would invent a best day. */
export function weekdays(rows: ResultRow[], range: Range): Week | null {
  const inside = rows.filter((row) => row.end >= range.from && row.start <= range.to);
  if (inside.length === 0 || inside.some((row) => row.start !== row.end)) return null;
  const first = rows.reduce((day, row) => (row.start < day ? row.start : day), range.to);
  const from = first > range.from ? first : range.from;
  const days = daysBetween(from, range.to);
  if (days < 7) return null;

  const measure = inside.some((row) => row.sales) ? "sales" : "clicks";
  const weekday = (iso: string) => (new Date(iso).getUTCDay() + 6) % 7;
  const sums = Array<number>(7).fill(0), counts = Array<number>(7).fill(0);
  for (let i = 0; i < days; i++) counts[weekday(addDays(from, i))] += 1;
  for (const row of inside) sums[weekday(row.start)] += row[measure] ?? 0;
  const values = sums.map((sum, i) => (days < 14 ? sum : sum / counts[i]));
  const top = Math.max(...values);
  if (top === 0) return null;
  return { measure, days, values, best: days >= 14 && values.filter((value) => value === top).length === 1 ? values.indexOf(top) : null };
}
