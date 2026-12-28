import { money, plural } from "@/lib/format";
import type { Totals } from "@/lib/metrics";

const FIRST = "M34 268 C34 214 120 236 128 184";
const LAST = "C136 132 48 150 84 104 S 214 118 236 44";

function Stop({ x, y, reached }: { x: number; y: number; reached: boolean }) {
  return <g className={reached ? "stop reached" : "stop"}><circle cx={x} cy={y} r="10" /><circle cx={x} cy={y} r="3.5" /></g>;
}

/** Money, then clicks, then sales. A stretch we know nothing about stays dotted. No totals means a new business. */
export function SaleRoad({ totals }: { totals: Totals | null }) {
  const sales = totals?.sales ?? null;
  const covered = totals ? totals.campaignsWithSales.length : 0;
  const clicksForSale = totals && sales ? Math.round(totals.clicks / sales) : 0;
  const end = !totals ? ["Sales", "people who buy"]
    : sales === null ? ["Sales not recorded", "Add them to finish the road"]
    : [plural(sales, "sale"), covered < totals.campaignCount ? `${covered} of ${totals.campaignCount} ads record sales` : clicksForSale > 1 ? `1 in ${clicksForSale} clicks bought` : sales === 0 ? "None so far" : ""];
  return (
    <section className="card road">
      <h2 className="card-title">The road to a sale</h2>
      <svg viewBox="0 0 300 300" role="img" aria-label={totals ? `${money(totals.spend)} spent, ${plural(totals.clicks, "click")}, ${end[0]}` : "Money becomes clicks, then sales"}>
        <path className="tar" d={`${FIRST} ${LAST}`} />
        <path className={totals ? "line" : "line dots"} d={FIRST} />
        <path className={sales === null ? "line dots" : "line"} d={`M128 184 ${LAST}`} />
        {sales !== null && <circle className="run" r="5"><animateMotion dur="4s" repeatCount="2" fill="freeze" path={`${FIRST} ${LAST}`} /></circle>}
        <Stop x={34} y={268} reached={!!totals} /><Stop x={128} y={184} reached={!!totals} /><Stop x={236} y={44} reached={sales !== null} />
        <text x="58" y="268">{totals ? money(totals.spend) : "Your money"}</text><text className="sub" x="58" y="287">{totals ? "spent" : "goes into an ad"}</text>
        <text x="152" y="182">{totals ? plural(totals.clicks, "click") : "Clicks"}</text>
        <text className="sub" x="152" y="201">{!totals ? "people who tap it" : totals.costPerClick !== null && `${money(totals.costPerClick)} each`}</text>
        <text className="end" x="214" y="38">{end[0]}</text><text className="sub end" x="214" y="57">{end[1]}</text>
      </svg>
    </section>
  );
}
