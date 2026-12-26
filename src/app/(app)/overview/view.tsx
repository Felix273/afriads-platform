"use client";

import Link from "next/link";
import { useState } from "react";
import { CampaignTable } from "@/components/campaign-table";
import { CostChart } from "@/components/cost-chart";
import { MoneyFlow } from "@/components/money-flow";
import { NoResults, NothingInPeriod, PageHead, PeriodPicker, useResults } from "@/components/results";
import { TrendChart } from "@/components/trend-chart";
import { Change } from "@/components/ui";
import { costPerSale, money, number, NOT_AVAILABLE } from "@/lib/format";
import { change, channelTrend, previousTotals, sameSalesCoverage } from "@/lib/metrics";
import { buildReport, totalsLine } from "@/lib/report";

const MEASURES = [["clicks", "Clicks"], ["spend", "Spend"]] as const;

export function View() {
  const { workspace, summary } = useResults();
  const [measure, setMeasure] = useState<"clicks" | "spend">("clicks");
  if (!summary) return <><PageHead title="Overview" /><NoResults /></>;

  const { totals, campaigns, range, leftOut } = summary;
  const before = previousTotals(workspace.rows, workspace.enteredSales, range);
  const trend = channelTrend(workspace.rows, range, measure);
  const report = buildReport(summary);
  // With no costs to compare there is no cheapest campaign to pick out.
  const best = report.measure === "Cost for each sale" ? report.bars.find((bar) => bar.best)?.name ?? null : null;
  const coverage = totals.campaignsWithSales.length < totals.campaignCount ? totalsLine(summary) : null;
  const beforeSales = before && sameSalesCoverage(totals, before) ? before.costPerSale : null;

  return (
    <>
      <PageHead title="Overview" summary={summary}><PeriodPicker /></PageHead>
      {campaigns.length === 0 ? <NothingInPeriod leftOut={leftOut} /> : (
        <>
          <section className="card figures" aria-label="Main figures">
            <div>
              <h2>Cost for each sale</h2>
              <p className={totals.costPerSale === null ? "figure words" : "figure"}>{costPerSale(totals.sales, totals.costPerSale)}</p>
              {totals.sales === null
                ? <p className="change"><Link href="/campaigns">Add your sales</Link> to see this</p>
                : <Change value={change(totals.costPerSale, beforeSales)} goodWhen="down" />}
              {coverage && <p className="coverage">{coverage}</p>}
            </div>
            <div><h2>Spend</h2><p className="figure">{money(totals.spend)}</p><Change value={change(totals.spend, before?.spend)} goodWhen="neither" /></div>
            <div><h2>Clicks</h2><p className="figure">{number(totals.clicks)}</p><Change value={change(totals.clicks, before?.clicks)} goodWhen="up" /></div>
            <div><h2>Cost for each click</h2><p className="figure">{totals.costPerClick === null ? "None yet" : money(totals.costPerClick)}</p><Change value={change(totals.costPerClick, before?.costPerClick)} goodWhen="down" /></div>
          </section>
          {leftOut > 0 && <p className="muted small">{number(leftOut)} rows cover dates partly outside this period and are left out.</p>}
          {totals.spend > 0 && (
            <section className="card flush flow-card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">From spend to sales</h2>
                  <p className="muted small">Each band is as wide as its spend on the left, and its sales on the right.</p>
                </div>
              </div>
              <MoneyFlow campaigns={campaigns} best={best} />
            </section>
          )}
          <div className="columns wide-left">
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">{measure === "clicks" ? "Clicks" : "Spend"} by channel, each {trend?.unit ?? "day"}</h2>
                {trend && (
                  <div className="choice" role="group" aria-label="Show in the chart">
                    {MEASURES.map(([value, label]) => <button key={value} type="button" aria-pressed={measure === value} onClick={() => setMeasure(value)}>{label}</button>)}
                  </div>
                )}
              </div>
              {trend ? <TrendChart key={`${range.from} ${range.to} ${measure}`} trend={trend} measure={measure} /> : (
                <p className="muted">{NOT_AVAILABLE}. Your file has totals for a longer stretch, not for each day. In Ads Manager, choose Breakdown, then Day, and export again.</p>
              )}
            </section>
            <section className="card">
              <h2 className="card-title">{report.measure}, by campaign</h2>
              <CostChart key={`${range.from} ${range.to}`} bars={report.bars.slice(0, 6)} />
              <p className="takeaway">{report.headline}.</p>
              <Link href="/reports">Open the report</Link>
            </section>
          </div>
          <section className="card flush"><h2 className="card-title">Campaigns</h2><CampaignTable campaigns={campaigns} best={best} /></section>
        </>
      )}
    </>
  );
}
