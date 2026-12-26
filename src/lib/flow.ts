import type { CampaignTotals } from "./metrics";

export type FlowItem = { name: string; spend: number; sales: number | null; costPerSale: number | null; best: boolean; tone: number };
export type FlowSize = { spendHeight: number; salesHeight: number; gap: number; slotGap: number; minSlot: number };
export type FlowBand = FlowItem & {
  /** SVG paths in a space 1000 wide. */
  before: string; after: string | null; dots: string | null;
  middle: { top: number; height: number }; label: number;
};

const MAX_BANDS = 5;

/** The campaigns to draw: biggest spend first, then those with unknown sales. A long tail becomes one band. */
export function flowItems(campaigns: CampaignTotals[], best: string | null): FlowItem[] {
  const spent = campaigns.filter((item) => item.spend > 0).sort((a, b) => b.spend - a.spend);
  let shown = spent;
  let rest: CampaignTotals[] = [];
  if (spent.length > MAX_BANDS) {
    shown = spent.slice(0, MAX_BANDS - 1);
    const cheapest = spent.find((item) => item.name === best);
    if (cheapest && !shown.includes(cheapest)) shown[shown.length - 1] = cheapest;
    rest = spent.filter((item) => !shown.includes(item));
  }
  const list = shown.map(({ name, spend, sales, costPerSale }) => ({ name, spend, sales, costPerSale, best: name === best }));
  if (rest.length > 0) {
    // One unknown makes the sum unknown. Adding the others alone would understate it.
    const sales = rest.some((item) => item.sales === null) ? null : rest.reduce((sum, item) => sum + item.sales!, 0);
    const spend = rest.reduce((sum, item) => sum + item.spend, 0);
    list.push({ name: `${rest.length} other campaigns`, spend, sales, costPerSale: sales ? spend / sales : null, best: false });
  }
  let tone = 0;
  return [...list.filter((item) => item.sales !== null), ...list.filter((item) => item.sales === null)]
    .map((item) => ({ ...item, tone: item.best ? 0 : ++tone }));
}

const band = (x1: number, top1: number, h1: number, x2: number, top2: number, h2: number) => {
  const mid = (x1 + x2) / 2;
  const n = (value: number) => +value.toFixed(1);
  return `M${x1} ${n(top1)}C${mid} ${n(top1)} ${mid} ${n(top2)} ${x2} ${n(top2)}V${n(top2 + h2)}C${mid} ${n(top2 + h2)} ${mid} ${n(top1 + h1)} ${x1} ${n(top1 + h1)}Z`;
};

/** Heights on the left are shares of the money. Heights on the right are shares of the sales. */
export function flowLayout(items: FlowItem[], size: FlowSize, [start, end]: [number, number]): { height: number; bands: FlowBand[] } {
  const spend = items.reduce((sum, item) => sum + item.spend, 0);
  const sales = items.reduce((sum, item) => sum + (item.sales ?? 0), 0);
  const middleHeight = size.spendHeight + size.gap * (items.length - 1);
  let left = (middleHeight - size.spendHeight) / 2;
  let middle = 0;
  let slot = 0;
  const bands = items.map((item) => {
    const money = (item.spend / spend) * size.spendHeight;
    const sold = item.sales && sales ? Math.max(2, (item.sales / sales) * size.salesHeight) : 0;
    const slotHeight = Math.max(sold, size.minSlot);
    const label = slot + slotHeight / 2;
    const centre = middle + money / 2;
    const bend = (end + 1000) / 2;
    const result: FlowBand = {
      ...item,
      before: `${band(0, left, money, start, middle, money)}M${start - 1} ${middle.toFixed(1)}H${end}v${money.toFixed(1)}H${start - 1}Z`,
      after: item.sales === null ? null : band(end - 1, middle, money, 1000, label - sold / 2, sold),
      dots: item.sales === null ? `M${end} ${centre.toFixed(1)}C${bend} ${centre.toFixed(1)} ${bend} ${label.toFixed(1)} 1000 ${label.toFixed(1)}` : null,
      middle: { top: middle, height: money }, label,
    };
    left += money;
    middle += money + size.gap;
    slot += slotHeight + size.slotGap;
    return result;
  });
  return { height: Math.ceil(Math.max(middleHeight, slot - size.slotGap)), bands };
}
