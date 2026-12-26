"use client";

import Link from "next/link";
import { CampaignTable } from "@/components/campaign-table";
import { LineChart } from "@/components/line-chart";
import { NoResults, NothingInPeriod, PageHead, PeriodPicker, useResults } from "@/components/results";
import { Change } from "@/components/ui";
import { costPerSale, money, number, NOT_AVAILABLE } from "@/lib/format";
import { change, clicksTrend, previousTotals, sameSalesCoverage } from "@/lib/metrics";
import { totalsLine } from "@/lib/report";

export function View() {
  const { workspace, summary } = useResults();
  if (!summary) return <><PageHead title="Overview" /><NoResults /></>;

  const { totals, campaigns, range, leftOut } = summary;
  const before = previousTotals(workspace.rows, workspace.enteredSales, range);
  const trend = clicksTrend(workspace.rows, range);
  const coverage = totalsLine(summary);
  const beforeSales = before && sameSalesCoverage(totals, before) ? before.costPerSale : null;

  return (
    <>
      <PageHead title="Overview" summary={summary}><PeriodPicker /></PageHead>
      {campaigns.length === 0 ? <NothingInPeriod leftOut={leftOut} /> : (
        <>
          <section className="figures" aria-label="Main figures">
            <div className="card"><h2>Spend</h2><p className="figure">{money(totals.spend)}</p><Change value={change(totals.spend, before?.spend)} goodWhen="neither" /></div>
            <div className="card"><h2>Clicks</h2><p className="figure">{number(totals.clicks)}</p><Change value={change(totals.clicks, before?.clicks)} goodWhen="up" /></div>
            <div className="card"><h2>Cost for each click</h2><p className="figure">{totals.costPerClick === null ? "None yet" : money(totals.costPerClick)}</p><Change value={change(totals.costPerClick, before?.costPerClick)} goodWhen="down" /></div>
            <div className="card">
              <h2>Cost for each sale</h2>
              <p className={totals.costPerSale === null ? "figure words" : "figure"}>{costPerSale(totals.sales, totals.costPerSale)}</p>
              {totals.sales === null
                ? <p className="change"><Link href="/campaigns">Add your sales</Link> to see this</p>
                : <Change value={change(totals.costPerSale, beforeSales)} goodWhen="down" />}
            </div>
          </section>
          {(coverage && totals.campaignsWithSales.length < totals.campaignCount) || leftOut > 0 ? (
            <p className="muted small note">
              {coverage && totals.campaignsWithSales.length < totals.campaignCount && `${coverage} `}
              {leftOut > 0 && `${number(leftOut)} rows cover dates partly outside this period and are left out.`}
            </p>
          ) : null}
          <section className="card">
            <h2 className="card-title">Clicks by channel, each {trend?.unit ?? "day"}</h2>
            {trend ? <LineChart key={`${range.from} ${range.to}`} trend={trend} label={`Clicks by channel, each ${trend.unit}`} /> : (
              <p className="muted">{NOT_AVAILABLE}. Your file has totals for a longer stretch, not for each day. In Ads Manager, choose Breakdown, then Day, and export again.</p>
            )}
          </section>
          <section className="card flush"><h2 className="card-title">Campaigns</h2><CampaignTable campaigns={campaigns} /></section>
        </>
      )}
    </>
  );
}
