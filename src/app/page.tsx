import type { Metadata } from "next";
import Link from "next/link";
import { BarList } from "@/components/bar-list";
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
        <section className="hero">
          <svg className="hero-slants" viewBox="0 0 400 420" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
            <path fill="#19C6B7" d="M0 420 L87.5 280 H157.5 L70 420Z" />
            <path fill="#19C6B7" d="M105 420 L255 180 H325 L175 420Z" />
            <path fill="#C7E86B" d="M210 420 L400 116 V228 L280 420Z" />
          </svg>
          <div className="site-width">
            <h1>Advertising, made clear.</h1>
            <p>See what your Facebook and Instagram ads cost, and what they bring in. Built for businesses in Africa.</p>
            <div className="hero-actions">
              <Link href="/sign-up" className="button main large">Create an account</Link>
              <a href="#how-it-works" className="button second large">See how it works</a>
            </div>
            {/* Phones skip the screenshot, to keep the first screen light. */}
            <figure>
              <picture>
                <source media="(max-width: 767px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
                <img src="/product/overview.webp" width={1200} height={620} alt="The AfriAds overview, with spend, clicks, cost for each click, cost for each sale and a chart of clicks by channel." />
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

        <section className="site-section features">
          <div className="site-width">
            <h2>Spend less time in tabs, and more time on what works.</h2>
            <div className="feature">
              <div className="feature-text">
                <h3>See which ads bring customers</h3>
                <p>Compare campaigns by what each sale costs you, in shillings.</p>
              </div>
              <div className="card">
                <p className="card-title">{report.measure}</p>
                <BarList bars={report.bars} />
                <p className="muted small">Sample data, last 28 days.</p>
              </div>
            </div>
            <div className="feature flip">
              <div className="feature-text">
                <h3>Share a report anyone can read</h3>
                <p>The title gives the result, the chart shows it, and a short note says what it means. Download it as a PDF.</p>
              </div>
              <figure className="paper">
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
          <svg viewBox="0 0 400 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
            <path fill="#0E1F35" d="M60 300 L247.5 0 H327.5 L140 300Z" />
            <path fill="#0E1F35" d="M200 300 L387.5 0 H400 V108 L280 300Z" />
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
