import { addDays } from "./dates";
import type { ResultRow } from "./types";

const LAST_DAY = "2026-12-24";
const DAYS = 84;

const CAMPAIGNS = [
  { name: "Holiday sale", status: "Active", first: 0, spend: 2400, cost: 11, sale: 0.045, facebook: 0.55, growth: 0.5 },
  { name: "New stores", status: "Active", first: 14, spend: 1700, cost: 16, sale: 0.026, facebook: 0.7, growth: 0.1 },
  { name: "Loyalty offer", status: "Paused", first: 0, spend: 900, cost: 19, sale: 0.018, facebook: 0.4, growth: -0.2 },
  { name: "School term", status: "Active", first: 42, spend: 1100, cost: 13, sale: null, facebook: 0.6, growth: 0.3 },
];

/** Pictures for the made-up campaigns, and the part to show when there is little room. */
export const SAMPLE_PICTURES: Record<string, { src: string; at: string }> = {
  "Holiday sale": { src: "/ads/holiday.webp", at: "56%" },
  "New stores": { src: "/ads/stores.webp", at: "64%" },
  "School term": { src: "/ads/school.webp", at: "78%" },
  "Loyalty offer": { src: "/ads/loyalty.webp", at: "82%" },
};

/** Made-up results with a steady shape. The same numbers every time, and always labelled as sample data. */
export function sampleRows(): ResultRow[] {
  const rows: ResultRow[] = [];
  CAMPAIGNS.forEach((campaign, c) => {
    for (let day = campaign.first; day < DAYS; day++) {
      const date = addDays(LAST_DAY, day - DAYS + 1);
      const wave = 1 + 0.18 * Math.sin((day + c * 3) * 0.9) + campaign.growth * (day / DAYS);
      for (const [channel, share] of [["Facebook", campaign.facebook], ["Instagram", 1 - campaign.facebook]] as const) {
        const tilt = channel === "Instagram" ? 0.92 + 0.2 * (day / DAYS) : 1;
        const spend = Math.round(campaign.spend * share * wave);
        const clicks = Math.round((spend / campaign.cost) * tilt);
        rows.push({
          campaign: campaign.name, channel, start: date, end: date, spend, clicks,
          sales: campaign.sale === null ? null : Math.round(clicks * campaign.sale),
          status: campaign.status,
        });
      }
    }
  });
  return rows;
}
