"use client";

import { useState } from "react";
import { money } from "@/lib/format";
import { BUDGET, PLANS, STRIP } from "@/lib/plans";

const CHOICES = PLANS.filter((plan) => !plan.from);

/** Ad money and our price, drawn in strips of the same value so they can be compared by eye. */
export function Money() {
  const [budget, setBudget] = useState(BUDGET.start);
  const [name, setName] = useState<string>(CHOICES[0].name);
  const price = CHOICES.find((plan) => plan.name === name)!.price;

  return (
    <section className="price-money dark" id="money">
      <div className="w price-split">
        <div>
          <h2>Spend more. Pay us the same.</h2>
          <p className="lead">You pay for your ads on each platform, with your own account. We only charge for AfriAds.</p>
          <fieldset className="price-pick">
            <legend>Your plan</legend>
            {CHOICES.map((plan) => <label key={plan.name}><input type="radio" name="plan" checked={plan.name === name} onChange={() => setName(plan.name)} /><span>{plan.name}</span></label>)}
          </fieldset>
          <label className="price-range" htmlFor="budget">What you spend on ads each month</label>
          <input id="budget" type="range" min={BUDGET.min} max={BUDGET.max} step={BUDGET.step} value={budget} aria-valuetext={money(budget)} onChange={(event) => setBudget(Number(event.target.value))} style={{ "--at": `${((budget - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100}%` } as React.CSSProperties} />
        </div>
        <div className="price-wall">
          <p><span>To the platforms</span><b>{money(budget)}</b></p>
          <Strips lit={budget / STRIP} all={BUDGET.max / STRIP} />
          <p><span>To AfriAds</span><b className="ours">{money(price)}</b></p>
          <Strips lit={price / STRIP} all={20} ours />
          <small>Each strip is {money(STRIP)}.</small>
        </div>
      </div>
    </section>
  );
}

function Strips({ lit, all, ours }: { lit: number; all: number; ours?: boolean }) {
  return <div className={ours ? "price-strips ours" : "price-strips"} aria-hidden="true">{Array.from({ length: all }, (_, n) => <i key={n} className={n < lit ? "lit" : undefined} />)}</div>;
}
