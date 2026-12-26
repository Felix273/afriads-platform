import { money } from "@/lib/format";
import type { ReportBar } from "@/lib/report";

export function BarList({ bars }: { bars: ReportBar[] }) {
  const max = Math.max(...bars.map((bar) => bar.value), 0);
  return (
    <ul className="bars">
      {bars.map((bar) => (
        <li key={bar.name}>
          <span className="bar-name">{bar.name}</span>
          <span className="bar-track"><i className={bar.best ? "best" : ""} style={{ width: `${max ? (bar.value / max) * 100 : 0}%` }} /><strong>{money(bar.value)}</strong></span>
        </li>
      ))}
    </ul>
  );
}
