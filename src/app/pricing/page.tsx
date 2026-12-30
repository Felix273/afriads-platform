import { Check } from "lucide-react";
import type { Metadata } from "next";
import { AccountLink } from "@/components/account-link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { money } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { Money } from "./money";
import "../home.css";
import "./pricing.css";

export const metadata: Metadata = { title: "Pricing", description: "The same price every month, whatever you spend on ads." };

const EMAIL = "info@afriads.co.ke";
const QUESTIONS = [
  ["Do I pay today?", "No. AfriAds is free during the preview. We will tell you before paid plans open, and nothing is charged unless you choose a plan."],
  ["Do you take a share of my ad money?", "No. You pay Facebook, Instagram, TikTok or Google directly, from your own ad account. That money never passes through us."],
  ["How will I pay for AfriAds?", "Once a month. We are building it to work with M-Pesa, so you will not need a bank card to pay us. The platforms have their own ways to pay for ads."],
  ["What does “soon” mean?", "We are still building it. You will not be asked to pay for a plan until we have told you exactly what is in it."],
  ["Can someone run my ads for me?", "Write to us and tell us what you sell. We will give you the full price before any work starts, and keep it separate from your plan."],
];

// The prices are proposals. Confirm them, and whether they include VAT, before this page goes live.
export default function Pricing() {
  return (
    <div className="site price">
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        <section className="price-top w">
          <h1>The same price every month.</h1>
          <div><p className="lead">Whatever you spend on ads. Your ad money goes straight to the platforms, and we never take a share.</p><p className="price-now">Free during the preview</p></div>
        </section>

        <ul className="price-plans w" aria-label="Plans">
          {PLANS.map((plan) => (
            <li key={plan.name} className={plan.name === "Growth" ? "main" : undefined}>
              <h2>{plan.name}</h2>
              <p className="price-who">{plan.who}</p>
              <p className="cost"><b>{money(plan.price)}</b><small>{plan.from ? "a month and up" : "a month"}</small></p>
              {plan.from ? <a className="btn" href={`mailto:${EMAIL}?subject=AfriAds%20for%20my%20agency`}>Talk to us</a> : <AccountLink className="btn" />}
              <ul>
                {plan.has.map((item) => <li key={item}><Check size={20} aria-hidden />{item}</li>)}
                {plan.soon.map((item) => <li key={item} className="later"><i aria-hidden="true" /><span>{item} <em>Soon</em></span></li>)}
              </ul>
            </li>
          ))}
        </ul>

        <Money />

        <section className="price-ask w">
          <h2>Good questions</h2>
          <div>{QUESTIONS.map(([question, answer], n) => <details key={question} open={n === 0}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
