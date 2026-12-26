import { costPerSale, money, number, NOT_AVAILABLE } from "@/lib/format";
import type { CampaignTotals } from "@/lib/metrics";
import { Status } from "./ui";

export function CampaignTable({ campaigns, best, onSales }: { campaigns: CampaignTotals[]; best?: string | null; onSales?: (campaign: string) => void }) {
  return (
    <table className="campaigns">
      <thead>
        <tr>
          <th scope="col">Campaign</th><th scope="col">Channel</th><th scope="col" className="num">Spend</th>
          <th scope="col" className="num">Clicks</th><th scope="col" className="num">Sales</th>
          <th scope="col" className="num">Cost for each sale</th><th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {campaigns.map((item) => (
          <tr key={item.name}>
            <th scope="row">{item.name}</th>
            <td data-label="Channel">{item.channels.join(", ")}</td>
            <td data-label="Spend" className="num">{money(item.spend)}</td>
            <td data-label="Clicks" className="num">{number(item.clicks)}</td>
            <td data-label="Sales" className="num">
              {item.salesFrom === "file" || !onSales
                ? item.sales === null ? NOT_AVAILABLE : number(item.sales)
                : (
                  <button type="button" className="link" onClick={() => onSales(item.name)}>
                    {item.sales === null ? "Add sales" : number(item.sales)}<span className="sr-only"> for {item.name}</span>
                  </button>
                )}
              {item.salesFrom === "you" && <span className="source">Added by you</span>}
            </td>
            <td data-label="Cost for each sale" className="num">{item.name === best ? <mark>{costPerSale(item.sales, item.costPerSale)}</mark> : costPerSale(item.sales, item.costPerSale)}</td>
            <td data-label="Status"><Status value={item.status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
