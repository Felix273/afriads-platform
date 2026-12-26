import { describe, expect, it } from "vitest";
import { change, channelTrend, previousTotals, rangeFor, sameSalesCoverage, summarise } from "./metrics";
import { buildReport } from "./report";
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

describe("channelTrend", () => {
  it("adds up to the summary's clicks for daily periods", () => {
    const rows = sampleRows();
    const range = rangeFor(rows, "28")!;
    const trend = channelTrend(rows, range)!;
    expect(trend.points).toHaveLength(28);
    const sum = trend.series.flatMap((s) => s.values).reduce((a, b) => a + b, 0);
    expect(sum).toBe(summarise(rows, [], range).totals.clicks);
  });

  it("uses whole weeks for long periods", () => {
    const rows = sampleRows();
    const trend = channelTrend(rows, rangeFor(rows, "all")!)!;
    expect(trend.unit).toBe("week");
    expect(trend.points).toHaveLength(12);
    expect(trend.points.at(-1)).toEqual({ from: "2026-12-18", to: "2026-12-24" });
  });

  it("is not available when rows cover more than a day", () => {
    expect(channelTrend([row({ start: "2026-12-01", end: "2026-12-28" })], all)).toBeNull();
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
  const day = (start: string) => ({ campaign: "A", channel: "Facebook", start, end: start, spend: 10, clicks: 5, sales: null, status: null });
  const trend = channelTrend([day("2026-12-01"), day("2026-12-02")], { from: "2026-11-05", to: "2026-12-02" });
  expect(trend?.points.map((point) => point.to)).toEqual(["2026-12-01", "2026-12-02"]);
});
