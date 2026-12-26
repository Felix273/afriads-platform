import { expect, it } from "vitest";
import { flowItems, flowLayout } from "./flow";
import type { CampaignTotals } from "./metrics";

const campaign = (name: string, spend: number, sales: number | null): CampaignTotals => ({
  name, spend, sales, channels: [], clicks: 0, costPerClick: null, salesFrom: null, costPerSale: sales ? spend / sales : null, status: null,
});

it("puts campaigns with unknown sales last and leaves out those that spent nothing", () => {
  const items = flowItems([campaign("Unknown", 900, null), campaign("Small", 100, 5), campaign("Big", 500, 2), campaign("Nothing", 0, 3)], "Small");
  expect(items.map((item) => [item.name, item.tone])).toEqual([["Big", 1], ["Small", 0], ["Unknown", 2]]);
});

it("groups a long tail, always shows the cheapest, and does not add up unknown sales", () => {
  const many = [9, 8, 7, 6, 5].map((n) => campaign(`C${n}`, n * 100, n === 6 ? null : n));
  const items = flowItems([...many, campaign("Cheapest", 10, 9)], "Cheapest");
  expect(items.map((item) => item.name)).toEqual(["C9", "C8", "C7", "Cheapest", "2 other campaigns"]);
  expect(items[4]).toMatchObject({ spend: 1100, sales: null, costPerSale: null });
});

it("draws heights in proportion, a dotted line for unknown sales, and copes with no sales", () => {
  const size = { spendHeight: 300, salesHeight: 300, gap: 10, slotGap: 10, minSlot: 50 };
  const { bands } = flowLayout(flowItems([campaign("A", 300, 0), campaign("B", 100, null)], null), size, [500, 600]);
  expect(bands.map((item) => item.middle.height)).toEqual([225, 75]);
  expect(bands[1].after).toBeNull();
  expect(bands[1].dots).not.toBeNull();
  expect(JSON.stringify(bands)).not.toMatch(/NaN|Infinity/);
});
