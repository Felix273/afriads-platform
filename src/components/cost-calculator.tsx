"use client";

import { useId, useState } from "react";
import { money, number } from "@/lib/format";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 9);
const shown = (text: string) => (text ? number(Number(text)) : "");

/** The one sum AfriAds is about, to try before signing up. Nothing typed here is kept or sent. */
export function CostCalculator() {
  const id = useId();
  const [spend, setSpend] = useState("20000");
  const [sales, setSales] = useState("50");
  const cost = Number(sales) > 0 && spend !== "" ? Number(spend) / Number(sales) : null;

  return (
    <section className="calculator" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>What does each sale cost you?</h2>
      <div className="calculator-field">
        <label htmlFor={`${id}-spend`}>You spent on ads</label>
        <div><span aria-hidden="true">KES</span><input id={`${id}-spend`} inputMode="numeric" autoComplete="off" value={shown(spend)} onChange={(event) => setSpend(digits(event.target.value))} /></div>
      </div>
      <div className="calculator-field">
        <label htmlFor={`${id}-sales`}>The ads brought in</label>
        <div><input id={`${id}-sales`} inputMode="numeric" autoComplete="off" value={shown(sales)} onChange={(event) => setSales(digits(event.target.value))} /><span>sales</span></div>
      </div>
      <output htmlFor={`${id}-spend ${id}-sales`}>
        {cost === null
          ? <><span>Each sale cost</span><strong className="words">Add your sales</strong></>
          : <><span>Each sale cost</span><strong>{money(cost)}</strong></>}
      </output>
      <p>AfriAds does this for every campaign.</p>
    </section>
  );
}
