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

export type Trend = {
  unit: "day" | "week";
  points: Range[];
  series: { name: string; values: number[] }[];
};

const MAX_WEEKS = 12;
const OTHER = "Other";

/** Clicks or spend over time by channel. Channels keep the same order, and so the same colour, for both.
 * Needs daily rows: a total for a month says nothing about its shape. */
export function channelTrend(rows: ResultRow[], range: Range, measure: "clicks" | "spend" = "clicks"): Trend | null {
  const inside = rows.filter((row) => row.end >= range.from && row.start <= range.to);
  if (inside.length === 0 || inside.some((row) => row.start !== row.end)) return null;

  // Start at the first day we have. Earlier days are unknown, and drawing them as zero would be wrong.
  const first = rows.reduce((day, row) => (row.start < day ? row.start : day), range.to);
  const days = daysBetween(first > range.from ? first : range.from, range.to);
  if (days < 2) return null;
  const unit = days <= 31 ? "day" : "week";
  const size = unit === "day" ? 1 : 7;
  // Weeks count back from the last day. A part week at the start would look like a false dip, so it is dropped.
  const count = unit === "day" ? days : Math.min(MAX_WEEKS, Math.floor(days / 7));
  const points = Array.from({ length: count }, (_, i) => {
    const to = addDays(range.to, -size * (count - 1 - i));
    return { from: addDays(to, 1 - size), to };
  });

  const volume = new Map<string, number>();
  for (const row of rows) volume.set(row.channel, (volume.get(row.channel) ?? 0) + row.clicks);
  const names = [...volume].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  const shown = names.length > 3 ? names.slice(0, 3) : names;
  const labels = names.length > 3 ? [...shown, OTHER] : shown;

  const values = new Map(labels.map((label) => [label, points.map(() => 0)]));
  for (const row of inside) {
    const index = count - 1 - Math.floor((daysBetween(row.start, range.to) - 1) / size);
    if (index < 0) continue;
    values.get(shown.includes(row.channel) ? row.channel : OTHER)![index] += row[measure];
  }
  return { unit, points, series: labels.map((name) => ({ name, values: values.get(name)! })) };
}
