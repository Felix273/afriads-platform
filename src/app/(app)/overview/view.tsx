"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { barDates, Billboard, Scene, type Measure } from "@/components/billboard";
import { PictureButton } from "@/components/picture-button";
import { artFor, Poster, Thumb, type Art } from "@/components/poster";
import { NothingInPeriod, PageHead, PeriodPicker, useResults } from "@/components/results";
import { SaleRoad } from "@/components/sale-road";
import { Change } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { money, number, NOT_AVAILABLE, plural } from "@/lib/format";
import { change, previousTotals, sameSalesCoverage, summarise, timeline, type Summary, type Totals } from "@/lib/metrics";
import { buildReport, nextStep, totalsLine } from "@/lib/report";
import { loadSample } from "@/lib/store";
import type { Workspace } from "@/lib/types";
import "./overview.css";

const ALL = "All ads together";
const MEASURES = ["sales", "clicks", "spend"] as const;
const LABELS = { sales: "Sales", clicks: "Clicks", spend: "Spend" };
const GOOD = { sales: "up", clicks: "up", spend: "neither" } as const;
const TICKS = 20;

export function View() {
  const { workspace, summary } = useResults();
  if (!summary) return <NewBusiness name={workspace.businessName} />;
  if (summary.campaigns.length === 0) return <><PageHead title="Overview" summary={summary}><PeriodPicker /></PageHead><NothingInPeriod leftOut={summary.leftOut} /></>;
  return <Results workspace={workspace} summary={summary} />;
}

function Results({ workspace, summary }: { workspace: Workspace; summary: Summary }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [wanted, setMeasure] = useState<Measure | null>(null);
  const { campaigns, range, leftOut } = summary;
  // A campaign can be missing from a shorter period. Then the page goes back to all of them.
  const campaign = campaigns.find((item) => item.name === chosen);
  const name = campaign?.name ?? null;

  const { totals, before, time, channels } = useMemo(() => {
    const rows = name === null ? workspace.rows : workspace.rows.filter((row) => row.campaign === name);
    // Typed sales belong to a campaign, not to a channel, so they are left out of the split.
    const split = [...new Set(rows.map((row) => row.channel))]
      .map((channel) => ({ channel, ...summarise(rows.filter((row) => row.channel === channel), [], range).totals }))
      .filter((item) => item.spend > 0).sort((a, b) => b.spend - a.spend).slice(0, 4);
    return {
      totals: summarise(rows, workspace.enteredSales, range).totals,
      before: previousTotals(rows, workspace.enteredSales, range),
      time: timeline(rows, workspace.enteredSales, range),
      channels: split,
    };
  }, [workspace, range, name]);

  // Sales come first, unless there are none to light the billboard with.
  const measure = wanted === null ? (totals.sales ? "sales" : "clicks") : wanted === "sales" && totals.sales === null ? "clicks" : wanted;
  const names = [...new Set(workspace.rows.map((row) => row.campaign))];
  const art = (item: string) => artFor(workspace, item, names.indexOf(item));
  const arts: Art[] = name === null ? campaigns.slice(0, 4).map((item) => art(item.name)) : [art(name)];
  const report = buildReport(summary);
  const cheapest = report.measure === "Cost for each sale" && report.bars.length > 1 && report.bars.some((bar) => bar.best && bar.name === name);
  const step = nextStep(summary, name);
  const coverage = name === null && totals.campaignsWithSales.length < totals.campaignCount && totals.sales !== null ? totalsLine(summary) : null;

  return (
    <div className="results">
      <section className="ads" aria-label="Your ads">
        <div className="ads-head"><h2>Your ads <span className="muted">{number(campaigns.length)}</span></h2><PeriodPicker /></div>
        <ul>
          <li><AdButton title={ALL} arts={arts.length > 1 ? arts : campaigns.slice(0, 4).map((item) => art(item.name))} totals={summary.totals} selected={name === null} onPick={() => setChosen(null)} /></li>
          {campaigns.map((item) => (
            <li key={item.name}><AdButton title={item.name} arts={[art(item.name)]} totals={item} status={item.status} selected={item.name === name} onPick={() => setChosen(item.name)} /></li>
          ))}
        </ul>
      </section>

      <div className="stack">
        <section className="card stage" aria-label="Results">
          <header className="stage-head">
            <div>
              <h1>{name ?? ALL}</h1>
              <p className="facts">
                {campaign?.status && <span className={/^active$/i.test(campaign.status) ? "state" : "state off"}>{sentence(campaign.status)}</span>}
                <span className="muted">{formatDate(range.from, false)} to {formatDate(range.to, false)}</span>
                {name !== null && <PictureButton key={name} campaign={name} has={arts[0].src !== null} />}
              </p>
            </div>
            <CostHead totals={totals} cheapest={cheapest} />
          </header>
          <Scene>
            {time
              ? <Billboard key={`${name} ${range.from}`} arts={arts} time={time} measure={measure} />
              : <div className="strips whole"><Poster arts={arts} className="whole" /></div>}
          </Scene>
          <p className="stage-note">
            {time
              ? <>Each strip is {time.unit === "day" ? "a day" : time.unit === "week" ? "a week" : "four weeks"}. The more {measure === "spend" ? "you spent" : `${measure} it brought`}, the higher it is lit.</>
              : <>There is no result for each day in this file. In Ads Manager, choose Breakdown, then Day, and export again. Then the billboard shows every day.</>}
          </p>
          <div className="measures" role="group" aria-label="Light the billboard by">
            {MEASURES.map((item) => {
              const fair = item !== "sales" || (before && sameSalesCoverage(totals, before));
              return (
                <button key={item} type="button" aria-pressed={!!time && measure === item} disabled={!time || totals[item] === null} onClick={() => setMeasure(item)}>
                  <span className="muted">{LABELS[item]}</span>
                  <strong>{totals[item] === null ? "Not recorded" : item === "spend" ? money(totals.spend) : number(totals[item]!)}</strong>
                  {totals[item] !== null && <Change value={fair ? change(totals[item], before?.[item]) : null} goodWhen={GOOD[item]} />}
                </button>
              );
            })}
          </div>
        </section>
        {(coverage || leftOut > 0) && (
          <p className="muted small">{coverage} {leftOut > 0 && `${plural(leftOut, "row")} covering dates partly outside this period ${leftOut === 1 ? "is" : "are"} left out.`}</p>
        )}
        <Channels items={channels} spend={totals.spend} />
        {time && (
          <section className="card">
            <details className="table-view days">
              <summary>Show as a table</summary>
              <div className="scroll" tabIndex={0} role="region" aria-label={`Results for each ${time.unit}`}>
                <table>
                  <thead><tr><th scope="col">{time.unit === "day" ? "Day" : "Dates"}</th>{MEASURES.map((item) => <th key={item} scope="col" className="num">{LABELS[item]}</th>)}</tr></thead>
                  <tbody>{time.bars.map((bar) => <tr key={bar.from}><th scope="row">{barDates(bar)}</th><td className="num">{bar.sales === null ? NOT_AVAILABLE : number(bar.sales)}</td><td className="num">{number(bar.clicks)}</td><td className="num">{money(bar.spend)}</td></tr>)}</tbody>
                </table>
              </div>
            </details>
          </section>
        )}
      </div>

      <aside className="stack" aria-label="What it means">
        <SaleRoad key={`${name} ${range.from}`} totals={totals} />
        <section className="card">
          <h2 className="card-title">{step.title}</h2>
          {step.text && <p className="muted">{step.text}</p>}
          <Link className="button main step-link" href={step.href}>{step.link}</Link>
        </section>
        {report.bars.length > 0 && (
          <section className="card">
            <h2 className="card-title">{report.measure}</h2>
            <ul className="compare">
              {report.bars.slice(0, 6).map((bar) => (
                <li key={bar.name}>
                  <button type="button" onClick={() => setChosen(bar.name)}>
                    <Thumb art={art(bar.name)} />
                    <span><b>{bar.name}</b>{bar.best && report.bars.length > 1 ? <mark>{money(bar.value)}</mark> : <span>{money(bar.value)}</span>}</span>
                    <i className={bar.best ? "best" : undefined} style={{ width: `${Math.max(2, (bar.value / report.bars[report.bars.length - 1].value) * 100)}%` }} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}

const sentence = (value: string) => { const words = value.replace(/_/g, " ").toLowerCase(); return words.charAt(0).toUpperCase() + words.slice(1); };

function CostHead({ totals, cheapest }: { totals: Totals; cheapest: boolean }) {
  const [cost, label] = totals.costPerSale !== null ? [totals.costPerSale, cheapest ? "for each sale, your cheapest" : "for each sale"] : [totals.costPerClick, "for each click"];
  if (cost === null) return null;
  return <p className="cost-head"><strong>{money(cost)}</strong><span className="muted">{label}</span></p>;
}

function AdButton({ title, arts, totals, status, selected, onPick }: {
  title: string; arts: Art[]; totals: { spend: number; sales: number | null }; status?: string | null; selected: boolean; onPick: () => void;
}) {
  return (
    <button type="button" className="ad-button" aria-pressed={selected} onClick={onPick}>
      <span className={arts.length > 1 ? "thumbs" : undefined}>{arts.map((item) => <Thumb key={item.name} art={item} />)}</span>
      <span>
        <b>{title}</b>
        <span>{money(totals.spend)}</span>
        <span>{totals.sales === null ? "Sales not recorded" : plural(totals.sales, "sale")}{status && !/^active$/i.test(status) && `, ${sentence(status).toLowerCase()}`}</span>
      </span>
    </button>
  );
}

function Channels({ items, spend }: { items: (Totals & { channel: string })[]; spend: number }) {
  const costs = items.map((item) => item.costPerSale);
  const least = Math.min(...costs.map((cost) => cost ?? Infinity));
  const fair = items.length > 1 && costs.every((cost) => cost !== null) && costs.filter((cost) => cost === least).length === 1;
  if (items.length === 0) return null;
  return (
    <section className="channels" aria-label="Where your money went">
      {items.map((item) => {
        const share = (item.spend / spend) * 100;
        const cheaper = fair && item.costPerSale === least;
        return (
          <div key={item.channel} className={cheaper ? "card channel cheaper" : "card channel"}>
            <h2>{item.channel}{cheaper && <span>Cheaper sales</span>}</h2>
            <p className="share"><span><strong>{Math.round(share)}%</strong> of spend</span>
              <span>{item.costPerSale !== null ? <><b>{money(item.costPerSale)}</b> for each sale</> : item.sales === 0 ? "No sales yet" : item.costPerClick !== null && <><b>{money(item.costPerClick)}</b> for each click</>}</span></p>
            <div className="ticks" aria-hidden="true">{Array.from({ length: TICKS }, (_, i) => <i key={i} className={i < Math.round((share / 100) * TICKS) ? "full" : undefined} />)}</div>
          </div>
        );
      })}
    </section>
  );
}

/** The same place before there is anything to show, so people see what they are working towards. */
function NewBusiness({ name }: { name: string }) {
  const router = useRouter();
  return (
    <div className="results new">
      <section className="card stage" aria-label="Your billboard">
        <header className="stage-head"><div><h1>Welcome, {name}</h1><p className="facts muted">Your results will light up this billboard.</p></div></header>
        <Scene>
          <div className="strips bare"><div><p>Your ad goes here</p><Link className="button main" href="/create">Create your first ad</Link></div></div>
        </Scene>
      </section>
      <aside className="stack" aria-label="How to start">
        <section className="card">
          <h2 className="card-title">See what your ads bring in</h2>
          <ol className="start">
            <li><b aria-hidden="true">1</b><span>Already running ads on Facebook or Instagram? Add their results.</span></li>
            <li><b aria-hidden="true">2</b><span>Add your sales, if your file does not have them.</span></li>
            <li><b aria-hidden="true">3</b><span>See what each sale cost, and which days sold most.</span></li>
          </ol>
          <div className="page-actions">
            <Link className="button second" href="/add-data">Add results</Link>
            <button className="button second" type="button" onClick={() => { if (!loadSample()) router.push("/add-data"); }}>Look around first</button>
          </div>
          <p className="muted small">Looking around uses made-up results.</p>
        </section>
        <SaleRoad totals={null} />
      </aside>
    </div>
  );
}
