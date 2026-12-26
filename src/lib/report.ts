import { money, number, plural } from "./format";
import type { CampaignTotals, Summary } from "./metrics";

export type ReportBar = { name: string; value: number; best: boolean };
export type Report = {
  headline: string;
  measure: "Cost for each sale" | "Cost for each click";
  bars: ReportBar[];
  /** Plain sentences built from the figures by fixed rules. No AI is involved. */
  meaning: string[];
};

const FEW_SALES = 10;
const times = (value: number) => (Number.isInteger(+value.toFixed(1)) ? value.toFixed(0) : value.toFixed(1));

export function buildReport(summary: Summary): Report {
  const withCost = (pick: (item: CampaignTotals) => number | null) =>
    summary.campaigns.filter((item) => pick(item) !== null).sort((a, b) => pick(a)! - pick(b)!);

  const bySale = withCost((item) => item.costPerSale);
  const useSales = bySale.length > 0;
  const pick = (item: CampaignTotals) => (useSales ? item.costPerSale : item.costPerClick);
  const ranked = useSales ? bySale : withCost((item) => item.costPerClick);
  const noun = useSales ? "sale" : "click";
  const measure = useSales ? "Cost for each sale" : "Cost for each click";

  if (ranked.length === 0) {
    return { headline: "There are no clicks or sales to compare yet", measure, bars: [], meaning: ["Choose a longer period, or add newer results."] };
  }

  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const bestCost = pick(best)!;
  const worstCost = pick(worst)!;
  const tie = ranked.length > 1 && pick(ranked[1]) === bestCost;
  const meaning: string[] = [];

  let headline = `Each ${noun} from ${best.name} cost ${money(bestCost)}`;
  if (ranked.length > 1 && !tie) {
    headline = `${best.name} brought in the cheapest ${noun}s`;
    meaning.push(`A ${noun} from ${worst.name} cost ${times(worstCost / bestCost)} times as much as a ${noun} from ${best.name}.`);
  } else if (tie) headline = `Your cheapest campaigns cost ${money(bestCost)} for each ${noun}`;

  if (useSales) {
    if ((best.sales ?? 0) < FEW_SALES) {
      meaning.push(`${best.name} is based on only ${plural(best.sales!, "sale")}, so its cost could change quickly.`);
    }
    for (const item of summary.campaigns.filter((campaign) => campaign.sales === 0 && campaign.spend > 0)) {
      meaning.push(`${item.name} spent ${money(item.spend)} and has no recorded sales yet.`);
    }
  }
  const unknown = summary.campaigns.filter((item) => item.sales === null);
  if (unknown.length === summary.campaigns.length) {
    meaning.push("None of these campaigns has sales recorded, so this report cannot say which one brought in customers.");
  } else if (unknown.length > 0) {
    meaning.push(`Sales are not available for ${unknown.map((item) => item.name).join(", ")}, so ${unknown.length === 1 ? "it is" : "they are"} not in this comparison.`);
  }
  if (summary.leftOut > 0) meaning.push(`${plural(summary.leftOut, "row")} covering dates partly outside this period ${summary.leftOut === 1 ? "was" : "were"} left out.`);

  return { headline, measure, meaning, bars: ranked.map((item) => ({ name: item.name, value: pick(item)!, best: pick(item) === bestCost })) };
}

export const totalsLine = (summary: Summary) =>
  summary.totals.sales === null
    ? null
    : `Sales and cost for each sale cover ${number(summary.totals.campaignsWithSales.length)} of ${plural(summary.totals.campaignCount, "campaign")}.`;
