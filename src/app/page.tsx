import type { Metadata } from "next";
import Link from "next/link";
import { CostCalculator } from "@/components/cost-calculator";
import { HomeChart } from "@/components/home-chart";
import { SiteHeader } from "@/components/site-header";
import { rangeFor, summarise } from "@/lib/metrics";
import { buildReport } from "@/lib/report";
import { sampleRows } from "@/lib/sample";
import "./home.css";

export const metadata: Metadata = { title: { absolute: "AfriAds | Advertising, made clear" } };

// Every claim here must be true of the live product. Check this page before each release.
const STEPS = [
  ["Export your results", "Download a spreadsheet from Meta Ads Manager. We show you which boxes to tick."],
  ["Add the file", "AfriAds finds the right columns, and you check them before anything is saved."],
  ["See what worked", "Compare campaigns by what each click and each sale cost you."],
];

const QUESTIONS = [
  ["Can AfriAds spend my money?", "No. AfriAds reads your results. It cannot change your ads, your budget or your payments."],
  ["Which ads can I use it for?", "Facebook and Instagram ads that you run in Meta Ads Manager, paid for in Kenyan shillings."],
  ["What if Meta does not track my sales?", "You can add your sales yourself. Until you do, we show “Not available” instead of guessing."],
  ["Do I need to know about advertising?", "No. We say “cost for each sale”, not “CPA”, and explain the main result in a sentence or two."],
];

export default function Home() {
  const rows = sampleRows();
  const report = buildReport(summarise(rows, [], rangeFor(rows, "28")!));

  return (
    <div className="site">
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        <section className="hero site-width">
          <div>
            <h1>Advertising, made clear.</h1>
            <p>See what your Facebook and Instagram ads cost, and what they bring in. Built for businesses in Africa.</p>
            <div className="hero-actions">
              <Link href="/sign-up" className="button main large">Create an account</Link>
              <a href="#how-it-works" className="button second large">See how it works</a>
            </div>
          </div>
          <CostCalculator />
        </section>

        <section className="showcase site-width">
          <div className="showcase-panel">
            <h2>Every campaign, on one page.</h2>
            <figure>
              <picture>
                <source media="(max-width: 767px)" srcSet="/product/overview-phone.webp" width={780} height={1100} />
                <img src="/product/overview.webp" width={1360} height={800} alt="The AfriAds overview, with cost for each sale, spend, clicks, and charts of clicks by channel and cost by campaign." />
              </picture>
              <figcaption>The AfriAds overview, with sample data.</figcaption>
            </figure>
          </div>
        </section>

        <section className="site-section site-width" id="how-it-works">
          <h2>From spreadsheet to answer in three steps</h2>
          <ol className="how">
            {STEPS.map(([title, text], i) => (
              <li key={title}><span aria-hidden="true">{i + 1}</span><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
        </section>

        <section className="site-section white">
          <div className="site-width">
            <div className="feature">
              <div className="feature-text">
                <h2>See which ads bring customers</h2>
                <p>Compare campaigns by what each sale costs you, in shillings.</p>
              </div>
              <div className="feature-card">
                <h3>{report.measure}</h3>
                <HomeChart bars={report.bars} />
                <p className="muted small">Sample data, last 28 days.</p>
              </div>
            </div>
            <div className="feature flip">
              <div className="feature-text">
                <h2>Share a report anyone can read</h2>
                <p>The title gives the result, the chart shows it, and a short note says what it means. Download it as a PDF.</p>
              </div>
              <figure className="feature-card paper">
                <img src="/product/report.webp" width={900} height={760} loading="lazy" alt="An AfriAds PDF report with the title “Holiday sale brought in the cheapest sales”." />
                <figcaption className="muted small">A real AfriAds PDF, with sample data.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="site-section site-width questions" id="questions">
          <h2>Questions people ask</h2>
          <dl>
            {QUESTIONS.map(([question, answer]) => <div key={question}><dt>{question}</dt><dd>{answer}</dd></div>)}
          </dl>
        </section>

        <section className="closing">
          <div className="site-width">
            <h2>Know where every shilling goes.</h2>
            <Link href="/sign-up" className="button navy large">Create an account</Link>
          </div>
          <svg viewBox="0 0 400 300" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
            <path fill="#0E1F35" d="M40 300 L102.5 200 H162.5 L100 300Z" />
            <path fill="#0E1F35" d="M135 300 L260 100 H320 L195 300Z" />
            <path fill="#FFFFFF" d="M230 300 L400 28 V124 L290 300Z" />
          </svg>
        </section>
      </main>
      <footer className="site-footer">
        <div className="site-width">
          <div><img src="/brand/logo-on-navy.svg" alt="AfriAds" width={156} height={30} loading="lazy" /><p>Advertising, made clear.</p></div>
          <nav aria-label="Footer">
            <a href="#how-it-works">How it works</a><a href="#questions">Questions</a><Link href="/sign-up">Create an account</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
