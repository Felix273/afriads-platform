import { describe, expect, it } from "vitest";
import { change, previousTotals, rangeFor, sameSalesCoverage, summarise, timeline, type Bar } from "./metrics";
import { buildReport, nextStep } from "./report";
import { sampleRows } from "./sample";
import type { ResultRow } from "./types";

const row = (over: Partial<ResultRow>): ResultRow => ({
  campaign: "A", channel: "Facebook", start: "2026-12-01", end: over.start ?? "2026-12-01", spend: 100, clicks: 10, sales: 1, status: null, ...over,
});
const all = { from: "2026-12-01", to: "2026-12-31" };

describe("summarise", () => {
  it("keeps spend with unknown sales out of the cost for each sale", () => {
    const { totals } = summarise([row({ spend: 500, sales: 5 }), row({ campaign: "B", spend: 9000, sales: null })], [], all);
    expect(totals.spend).toBe(9500);
    expect(totals.costPerSale).toBe(100);
    expect(totals.campaignsWithSales).toEqual(["A"]);
  });

  it("tells zero sales apart from unknown sales", () => {
    const { campaigns } = summarise([row({ sales: 0 }), row({ campaign: "B", sales: null })], [], all);
    expect(campaigns.map((c) => [c.name, c.sales, c.costPerSale])).toEqual([["A", 0, null], ["B", null, null]]);
  });

  it("uses typed sales only for campaigns that do not track them, and only inside the period", () => {
    const entered = [
      { id: "1", campaign: "A", date: "2026-12-02", count: 50 },
      { id: "2", campaign: "B", date: "2026-12-02", count: 4 },
      { id: "3", campaign: "B", date: "2027-01-02", count: 9 },
    ];
    const { campaigns } = summarise([row({}), row({ campaign: "B", sales: null })], entered, all);
    expect(campaigns.map((c) => [c.sales, c.salesFrom])).toEqual([[1, "file"], [4, "you"]]);
  });

  it("leaves out rows that straddle the period and says how many", () => {
    const summary = summarise([row({}), row({ start: "2026-11-20", end: "2026-12-05" })], [], all);
    expect(summary.leftOut).toBe(1);
    expect(summary.totals.spend).toBe(100);
  });
});

describe("comparing periods", () => {
  const rows = sampleRows();

  it("counts back from the newest day in the data", () => {
    expect(rangeFor(rows, "7")).toEqual({ from: "2026-12-18", to: "2026-12-24" });
  });

  it("gives no comparison when the earlier period is not fully covered", () => {
    expect(previousTotals(rows, [], rangeFor(rows, "28")!)).not.toBeNull();
    expect(previousTotals(rows, [], rangeFor(rows, "all")!)).toBeNull();
    expect(previousTotals([row({}), row({ start: "2026-12-08" })], [], { from: "2026-12-07", to: "2026-12-13" })).toBeNull();
  });

  it("handles missing and zero baselines", () => {
    expect(change(110, 100)).toBeCloseTo(10);
    expect(change(5, 0)).toBeNull();
    expect(change(null, 5)).toBeNull();
  });

  it("spots a different set of campaigns reporting sales", () => {
    const one = summarise([row({})], [], all).totals;
    const two = summarise([row({}), row({ campaign: "B" })], [], all).totals;
    expect(sameSalesCoverage(one, two)).toBe(false);
  });
});

describe("timeline", () => {
  const rows = sampleRows();
  const add = (pick: (bar: Bar) => number | null, bars: Bar[]) => bars.reduce((sum, bar) => sum + (pick(bar) ?? 0), 0);

  it("adds up to the summary for daily periods", () => {
    const range = rangeFor(rows, "28")!;
    const time = timeline(rows, [], range)!;
    const { totals } = summarise(rows, [], range);
    expect(time.bars).toHaveLength(28);
    expect([add((b) => b.spend, time.bars), add((b) => b.clicks, time.bars), add((b) => b.sales, time.bars)]).toEqual([totals.spend, totals.clicks, totals.sales]);
  });

  it("uses whole weeks, then stretches of four weeks, for long periods", () => {
    const time = timeline(rows, [], rangeFor(rows, "all")!)!;
    expect([time.unit, time.bars.length]).toEqual(["week", 12]);
    expect(time.bars.at(-1)).toMatchObject({ from: "2026-12-18", to: "2026-12-24" });
    const long = timeline([row({ start: "2026-01-01" }), row({ start: "2026-12-31" })], [], { from: "2026-01-01", to: "2026-12-31" })!;
    expect([long.unit, long.bars.length, long.bars.at(-1)!.to]).toEqual(["4 weeks", 13, "2026-12-31"]);
  });

  it("tells a day without sales apart from sales nobody recorded", () => {
    const two = (sales: number | null) => [row({ sales }), row({ start: "2026-12-03", sales })];
    const range = { from: "2026-12-01", to: "2026-12-03" };
    expect(timeline(two(1), [], range)!.bars.map((bar) => bar.sales)).toEqual([1, 0, 1]);
    expect(timeline(two(null), [], range)!.bars.map((bar) => bar.sales)).toEqual([null, null, null]);
    expect(timeline(two(null), [{ id: "1", campaign: "A", date: "2026-12-02", count: 4 }], range)!.bars.map((bar) => bar.sales)).toEqual([null, 4, null]);
    expect(timeline(two(1), [{ id: "1", campaign: "A", date: "2026-12-02", count: 4 }], range)!.bars[1].sales).toBe(0);
  });

  it("is not available when rows cover more than a day", () => {
    expect(timeline([row({ start: "2026-12-01", end: "2026-12-28" })], [], all)).toBeNull();
  });
});

describe("buildReport", () => {
  it("names the cheapest campaign and flags the unknowns", () => {
    const report = buildReport(summarise([
      row({ spend: 1000, sales: 20 }), row({ campaign: "B", spend: 1500, sales: 10 }),
      row({ campaign: "C", sales: 0 }), row({ campaign: "D", sales: null }),
    ], [], all));
    expect(report.headline).toBe("A brought in the cheapest sales");
    expect(report.bars.map((b) => b.name)).toEqual(["A", "B"]);
    expect(report.meaning).toEqual([
      "A sale from B cost 3 times as much as a sale from A.",
      "C spent KES 100 and has no recorded sales yet.",
      "Sales are not available for D, so it is not in this comparison.",
    ]);
  });

  it("falls back to clicks when nobody recorded sales", () => {
    const report = buildReport(summarise([row({ sales: null }), row({ campaign: "B", spend: 300, sales: null })], [], all));
    expect(report.measure).toBe("Cost for each click");
    expect(report.meaning.at(-1)).toMatch(/cannot say which one brought in customers/);
  });

  it("copes with nothing to compare", () => {
    expect(buildReport(summarise([], [], all)).bars).toEqual([]);
  });
});

it("does not draw days before the first result as zero", () => {
  const time = timeline([row({ start: "2026-12-01" }), row({ start: "2026-12-02" })], [], { from: "2026-11-05", to: "2026-12-02" });
  expect(time?.bars.map((bar) => bar.to)).toEqual(["2026-12-01", "2026-12-02"]);
});

describe("nextStep", () => {
  const step = (rows: ResultRow[], name: string | null, entered = []) => nextStep(summarise(rows, entered, all), name);
  const rows = [row({ spend: 1000, sales: 20 }), row({ campaign: "B", spend: 1500, sales: 10, status: "PAUSED" }), row({ campaign: "C", sales: 0 }), row({ campaign: "D", sales: null }), row({ campaign: "E", spend: 900, sales: 9 })];

  it("fits the advice to the ad", () => {
    expect(["A", "B", "C", "D", "E", null].map((name) => step(rows, name).title)).toEqual([
      "Do more of this", "Try a new picture first", "No sales yet", "Did this ad pay for itself?", "This one costs more", "A brought in the cheapest sales",
    ]);
    expect(step(rows, "B").text).toContain("3 times as much as one from A");
  });

  it("does not push more money on a few sales, or call the only ad the cheapest", () => {
    expect(step([row({ sales: 2 }), row({ campaign: "B", sales: 1 })], "A").text).toContain("only 2 sales");
    expect(step([row({ sales: 20 })], "A").title).toBe("Each sale cost KES 5.00");
  });
});
