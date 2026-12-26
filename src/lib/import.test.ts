import { describe, expect, it } from "vitest";
import { guessMapping, readFile, readNumber, readTable, trimToHeadings, type Cell } from "./import";

const HEAD = ["Campaign name", "Day", "Platform", "Amount spent (KES)", "Link clicks", "Purchases", "Reporting starts", "Reporting ends"];
const read = (table: Cell[][]) => readTable(table, guessMapping(table[0]));

describe("readTable", () => {
  it("reads a daily Meta export and skips the totals row", () => {
    const result = read([
      HEAD,
      ["", "", "", "1,500.50", "30", "3", "2026-12-01", "2026-12-28"],
      ["Holiday", "2026-12-01", "facebook", "1,000.50", "20", "3", "2026-12-01", "2026-12-28"],
      ["Holiday", "2026-12-01", "instagram", "500", "10", "", "2026-12-01", "2026-12-28"],
    ]);
    expect(result.blocked).toBeNull();
    expect(result.rows).toMatchObject([
      { channel: "Facebook", start: "2026-12-01", end: "2026-12-01", spend: 1000.5, sales: 3 },
      { channel: "Instagram", spend: 500, sales: 0 },
    ]);
    expect(result.notes.join()).toMatch(/skipped 1 row/);
  });

  it("uses start and end dates when there is no daily column", () => {
    const result = read([["Campaign name", "Reporting starts", "Reporting ends", "Amount spent (KES)", "Link clicks"], ["A", "2026-12-01", "2026-12-28", 50, 5]]);
    expect(result.rows[0]).toMatchObject({ start: "2026-12-01", end: "2026-12-28", sales: null });
  });

  it("does not treat Results as sales", () => {
    expect(guessMapping(["Campaign name", "Results", "Amount spent (KES)"]).sales).toBeNull();
  });

  it("refuses other currencies", () => {
    expect(read([["Campaign name", "Day", "Amount spent (USD)", "Link clicks"], ["A", "2026-12-01", "5", "5"]]).blocked).toMatch(/USD/);
  });

  it("adds up several ads in one campaign on one day", () => {
    const line = ["A", "2026-12-01", "facebook", "10", "1", "1"];
    expect(read([HEAD, line, line]).rows).toMatchObject([{ spend: 20, clicks: 2, sales: 2 }]);
  });

  it("reports bad rows by line and keeps the good ones", () => {
    const result = read([HEAD, ["A", "soon", "", "10", "1", "1"], ["A", "2026-02-30", "", "10", "1", "1"], ["A", "2026-12-01", "", "ten", "1", "1"], ["A", "2026-12-01", "", "10", "1", "1"]]);
    expect(result.problems.map((p) => p.line)).toEqual([2, 3, 4]);
    expect(result.rows).toHaveLength(1);
  });

  it("works out day and month order from the whole column", () => {
    const head = ["Campaign", "Date", "Spend", "Clicks"];
    const dates = (...values: string[]) => read([head, ...values.map((d) => ["A", d, "1", "1"])]);
    expect(dates("03/04/2026", "25/04/2026").rows[0].start).toBe("2026-04-03");
    expect(dates("03/04/2026", "03/25/2026").rows[0].start).toBe("2026-03-04");
    const unsure = dates("03/04/2026");
    expect(unsure.rows[0].start).toBe("2026-04-03");
    expect(unsure.notes.join()).toMatch(/day first/);
  });
});

it("reads numbers without guessing", () => {
  expect(["1,234.50", "KES 1,234", "", "-", 7].map(readNumber)).toEqual([1234.5, 1234, null, null, 7]);
  expect(["12,5", "-3", "abc", -1, "1.234,50"].map(readNumber)).toEqual(Array(5).fill(undefined));
});

it("finds headings below a title", () => {
  expect(trimToHeadings([["My report"], [], ["Campaign", "Spend"], ["A", 1]])[0]).toEqual(["Campaign", "Spend"]);
});

describe("readFile", () => {
  it("reads quoted CSV", async () => {
    const table = await readFile(new File(['\ufeffCampaign name,Day,Amount spent (KES),Link clicks\n"Sale, big",2026-12-01,"1,000",4\n'], "a.csv"));
    expect(read(table).rows[0]).toMatchObject({ campaign: "Sale, big", spend: 1000 });
  });
  it("rejects other files and empty ones", async () => {
    await expect(readFile(new File(["x"], "a.pdf"))).rejects.toThrow(/\.csv or \.xlsx/);
    await expect(readFile(new File([""], "a.csv"))).rejects.toThrow(/no results/);
  });
});
