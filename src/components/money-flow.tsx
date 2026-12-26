import type { CSSProperties } from "react";
import { flowItems, flowLayout, type FlowBand } from "@/lib/flow";
import { money, plural } from "@/lib/format";
import type { CampaignTotals } from "@/lib/metrics";

const WIDE = { spendHeight: 300, salesHeight: 300, gap: 26, slotGap: 32, minSlot: 60 };
const NARROW = { spendHeight: 260, salesHeight: 260, gap: 14, slotGap: 20, minSlot: 74 };
const MIDDLE: [number, number] = [530, 680];

const costLine = (item: FlowBand) =>
  item.sales === null ? null : item.sales === 0 ? `${money(item.spend)} spent` : `${money(item.costPerSale!)} each`;

/**
 * Our own drawing, because the width changes meaning on the way: money on the left, sales on the right.
 * The shapes stretch to fit. All the words are real text on top, so they never stretch.
 */
export function MoneyFlow({ campaigns, best }: { campaigns: CampaignTotals[]; best: string | null }) {
  const items = flowItems(campaigns, best);
  if (items.length === 0) return null;
  return (
    <div className="flow">
      <Drawing kind="wide" {...flowLayout(items, WIDE, MIDDLE)} />
      <Drawing kind="narrow" {...flowLayout(items, NARROW, [300, 420])} />
    </div>
  );
}

function Drawing({ kind, height, bands }: { kind: "wide" | "narrow"; height: number; bands: FlowBand[] }) {
  return (
    <div className={`flow-drawing ${kind}`} style={{ height }}>
      <svg viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {bands.map((item) => (
          <g key={item.name} className={`tone-${item.tone}`}>
            <path d={item.before + (item.after ?? "")} />
            {item.dots && <path className="dots" d={item.dots} />}
          </g>
        ))}
      </svg>
      <ul>
        {bands.map((item) => {
          const named = kind === "wide" && item.middle.height >= 24;
          return (
            <li key={item.name}>
              {named && (
                <p className={`flow-name tone-${item.tone}`} style={{ top: item.middle.top + item.middle.height / 2, "--at": MIDDLE[0] / 1000, maxWidth: item.dots ? "calc(var(--reach) * 0.145)" : undefined } as CSSProperties}>
                  <strong title={item.name}>{item.name}</strong>{item.middle.height >= 48 && <span>{money(item.spend)}</span>}
                </p>
              )}
              <p className={item.best ? "flow-result best" : "flow-result"} style={{ top: item.label }}>
                {!named && <span className="flow-label" title={item.name}>{item.name}</span>}
                {item.sales === null ? <span>Sales not recorded yet</span> : <strong>{item.sales === 0 ? "No sales" : plural(item.sales, "sale")}</strong>}
                {item.sales !== null && <span>{costLine(item)}</span>}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
