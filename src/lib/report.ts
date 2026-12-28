import { costPerSale, money, number, plural } from "./format";
import type { CampaignTotals, Summary, Week } from "./metrics";

export type ReportBar = { name: string; value: number; best: boolean };
export type Report = {
  headline: string;
  measure: "Cost for each sale" | "Cost for each click";
  bars: ReportBar[];
  /** Plain sentences built from the figures by fixed rules. No AI is involved. */
  meaning: Line[];
  /** How far apart the cheapest and dearest are, in one sentence. */
  gap: string | null;
};
/** A sentence, and the campaign it is about when there is one. */
export type Line = { about: string | null; text: string };

const FEW_SALES = 10;
const percent = (part: number, all: number) => `${Math.round((part / all) * 100)}%`;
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
    return { headline: "There are no clicks or sales to compare yet", measure, bars: [], meaning: [{ about: null, text: "Choose a longer period, or add newer results." }], gap: null };
  }

  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const bestCost = pick(best)!;
  const worstCost = pick(worst)!;
  const tie = ranked.length > 1 && pick(ranked[1]) === bestCost;
  const meaning: Line[] = [];
  let gap: string | null = null;
  const { sales } = summary.totals;

  let headline = `Each ${noun} from ${best.name} cost ${money(bestCost)}`;
  if (ranked.length > 1 && !tie) {
    headline = `${best.name} brought in the cheapest ${noun}s`;
    if (useSales && best.sales! >= FEW_SALES) {
      const money = summary.campaigns.reduce((sum, item) => sum + (item.sales === null ? 0 : item.spend), 0);
      meaning.push({ about: best.name, text: `${best.name} made ${number(best.sales!)} of your ${number(sales!)} recorded sales. That is ${percent(best.sales!, sales!)} of the sales, from ${percent(best.spend, money)} of the money behind them.` });
    }
    gap = `A ${noun} from ${worst.name} cost ${times(worstCost / bestCost)} times as much as a ${noun} from ${best.name}.`;
    meaning.push({ about: worst.name, text: gap });
  } else if (tie) headline = `Your cheapest campaigns cost ${money(bestCost)} for each ${noun}`;

  if (useSales) {
    if ((best.sales ?? 0) < FEW_SALES) {
      meaning.push({ about: best.name, text: `${best.name} is based on only ${plural(best.sales!, "sale")}, so its cost could change quickly.` });
    }
    for (const item of summary.campaigns.filter((campaign) => campaign.sales === 0 && campaign.spend > 0)) {
      meaning.push({ about: item.name, text: `${item.name} spent ${money(item.spend)} and has no recorded sales yet.` });
    }
  }
  const unknown = summary.campaigns.filter((item) => item.sales === null);
  if (unknown.length === summary.campaigns.length) {
    meaning.push({ about: null, text: "None of these ads has sales recorded, so this report cannot say which one brought in customers." });
  } else if (unknown.length > 2) {
    meaning.push({ about: null, text: `We cannot tell if ${unknown.map((item) => item.name).join(", ")} paid for themselves, because their sales are not recorded.` });
  } else {
    for (const item of unknown) meaning.push({ about: item.name, text: `We cannot tell if ${item.name} paid for itself. It spent ${money(item.spend)}, and its sales are not recorded.` });
  }
  if (summary.leftOut > 0) meaning.push({ about: null, text: `${plural(summary.leftOut, "row")} covering dates partly outside this period ${summary.leftOut === 1 ? "was" : "were"} left out.` });

  return { headline, measure, meaning, gap, bars: ranked.map((item) => ({ name: item.name, value: pick(item)!, best: pick(item) === bestCost })) };
}

export type StreetBoard = { name: string; /** What the shared amount brought in, or null when sales are not recorded. */ got: number | null; best: boolean; /** Lit share of the board, from 0 to 1. */ lit: number; note: string };
export type Street = { amount: number; noun: "sale" | "click"; boards: StreetBoard[]; more: number };

const MOST_BOARDS = 4;

/** Every ad compared by what the same money brought in. The cheapest is fully lit, and the rest against it. */
export function buildStreet(summary: Summary): Street | null {
  const { bars, measure } = buildReport(summary);
  if (bars.length === 0) return null;
  const noun = measure === "Cost for each sale" ? "sale" : "click";
  const least = bars[0].value;
  // The smallest round amount that brings in at least one from the cheapest ad.
  let amount = 100;
  while (amount < least) amount *= 10;
  const listed = new Set(bars.map((bar) => bar.name));
  const rest = summary.campaigns.filter((item) => !listed.has(item.name)).sort((a, b) => Number(a.sales === null) - Number(b.sales === null));
  const boards = [
    ...bars.map((bar): StreetBoard => ({ name: bar.name, got: amount / bar.value, best: bar.best, lit: least / bar.value, note: `${money(bar.value)} each` })),
    ...rest.map((item): StreetBoard => ({ name: item.name, got: noun === "sale" && item.sales === null ? null : 0, best: false, lit: 0, note: `${money(item.spend)} spent` })),
  ];
  return { amount, noun, boards: boards.slice(0, MOST_BOARDS), more: Math.max(0, boards.length - MOST_BOARDS) };
}

/** Small results keep one decimal, and nothing that sold is rounded down to zero. */
export function gotWords(got: number, noun: string) {
  if (got > 0 && got < 0.05) return `Under 0.1 ${noun}s`;
  const text = got < 100 ? times(got) : number(got);
  return `${text} ${text === "1" ? noun : `${noun}s`}`;
}

export type NextStep = { title: string; text: string; link: string; href: string };

/** One suggestion for one campaign, or for all of them when name is null. Fixed rules, like the report. */
export function nextStep(summary: Summary, name: string | null): NextStep {
  const report = buildReport(summary);
  const open = { link: "Open the report", href: "/reports" };
  const item = summary.campaigns.find((campaign) => campaign.name === name);
  if (!item) return { title: report.headline, text: report.gap ?? report.meaning[0]?.text ?? "", ...open };
  if (item.sales === null) {
    return { title: "Did this ad pay for itself?", text: `It brought ${plural(item.clicks, "click")}. Add its sales, and we can tell you what each one cost.`, link: "Add sales", href: "/campaigns" };
  }
  if (item.costPerSale === null) return { title: "No sales yet", text: `It has spent ${money(item.spend)} so far.`, ...open };

  const ranked = summary.campaigns.filter((campaign) => campaign.costPerSale !== null).sort((a, b) => a.costPerSale! - b.costPerSale!);
  const best = ranked[0];
  const few = item.sales < FEW_SALES ? `This is based on only ${plural(item.sales, "sale")}, so it could change quickly.` : null;
  if (ranked.length === 1) return { title: `Each sale cost ${money(item.costPerSale)}`, text: few ?? "Add sales for your other ads to see which one costs least.", ...open };
  if (item.costPerSale === best.costPerSale) {
    return { title: "Do more of this", text: few ?? "Your cheapest sales come from here. Think about moving some money to it.", link: "Create a similar ad", href: "/create" };
  }
  const more = `A sale cost ${times(item.costPerSale / best.costPerSale!)} times as much as one from ${best.name}.`;
  return /pause|inactive|off/i.test(item.status ?? "")
    ? { title: "Try a new picture first", text: `${more} Change the ad before you start it again.`, link: "Create a new version", href: "/create" }
    : { title: "This one costs more", text: more, ...open };
}

export const totalsLine = (summary: Summary) =>
  summary.totals.sales === null
    ? null
    : `Sales and cost for each sale cover ${number(summary.totals.campaignsWithSales.length)} of ${plural(summary.totals.campaignCount, "ad")}.`;

/** The four totals at the top of a report, on the screen and in the PDF. */
export const figures = ({ totals }: Summary): [string, string][] => [
  ["Spend", money(totals.spend)],
  ["Clicks", number(totals.clicks)],
  ["Sales", totals.sales === null ? "Not recorded" : number(totals.sales)],
  ["Cost for each sale", totals.sales === null ? "Not known" : costPerSale(totals.sales, totals.costPerSale)],
];

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function weekWords({ measure, days, values, best }: Week) {
  const What = measure === "sales" ? "Sales" : "Clicks";
  const short = days < 14;
  return {
    title: best === null ? `${What} on each day of the week` : measure === "sales" ? `${DAY_NAMES[best]} sold most` : `${DAY_NAMES[best]} got the most clicks`,
    note: short ? "This period is too short to show a pattern." : `Average ${measure} on each day of the week, over ${days % 7 === 0 ? `${days / 7} weeks` : `${days} days`}.`,
    days: values.map((value, i) => ({ name: DAY_NAMES[i], value: value < 100 ? times(value) : number(value) })),
  };
}
