import type { Metadata } from "next";
import Link from "next/link";
import { MoneyFlow } from "@/components/money-flow";
import { SiteHeader } from "@/components/site-header";
import { money, number, NOT_AVAILABLE } from "@/lib/format";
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
  const summary = summarise(rows, [], rangeFor(rows, "28")!);
  const best = buildReport(summary).bars[0].name;
  const table = [...summary.campaigns].sort((a, b) => (a.costPerSale ?? Infinity) - (b.costPerSale ?? Infinity));

  return (
    <div className="site">
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        <section className="hero">
          <div className="site-width hero-text">
            <h1>Know where every shilling goes.</h1>
            <div>
              <p>AfriAds follows your ad money from what you spent to what it sold.</p>
              <Link href="/sign-up" className="button main large">Create an account</Link>
            </div>
          </div>
          <p className="site-width hero-total"><strong>{money(summary.totals.spend)}</strong> spent on ads in 28 days</p>
          <MoneyFlow campaigns={summary.campaigns} best={best} />
          <p className="site-width hero-note">Sample data. Bands are as wide as the money on the left, and as wide as the sales on the right.</p>
        </section>

        <section className="site-section site-width ledger">
          <div>
            <h2>The same story,<br />in figures</h2>
            <p>One campaign has no sales recorded, so we leave it blank. We never guess.</p>
          </div>
          <table>
            <thead><tr><th scope="col">Campaign</th><th scope="col">Spent</th><th scope="col">Clicks</th><th scope="col">Sales</th><th scope="col">Each sale cost</th></tr></thead>
            <tbody>
              {table.map((item) => (
                <tr key={item.name}>
                  <th scope="row">{item.name}</th>
                  <td data-label="Spent">{money(item.spend)}</td>
                  <td data-label="Clicks">{number(item.clicks)}</td>
                  <td data-label="Sales">{item.sales === null ? NOT_AVAILABLE : number(item.sales)}</td>
                  <td data-label="Each sale cost">{item.costPerSale === null ? NOT_AVAILABLE : item.name === best ? <mark>{money(item.costPerSale)}</mark> : money(item.costPerSale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="site-section grey" id="how-it-works">
          <div className="site-width">
            <h2>From spreadsheet to answer in three steps</h2>
            <ol className="how">
              {STEPS.map(([title, text], i) => (
                <li key={title}><h3><span aria-hidden="true">{i + 1}</span>{title}</h3><p>{text}</p></li>
              ))}
            </ol>
            <figure className="screen">
              <picture>
                <source media="(max-width: 767px)" srcSet="/product/overview-phone.webp" width={780} height={1100} />
                <img src="/product/overview.webp" width={2400} height={1500} loading="lazy" alt="The AfriAds overview: main figures, and bands showing how each campaign’s spend turned into sales." />
              </picture>
              <figcaption>The AfriAds overview, with sample data.</figcaption>
            </figure>
          </div>
        </section>

        <section className="site-section site-width share">
          <img className="share-photo" src="/photos/meeting.webp" width={1100} height={1650} loading="lazy" alt="Two colleagues at a whiteboard, one standing and one seated by a laptop." />
          <div>
            <h2>Share a report anyone can read</h2>
            <p>The title gives the result, the chart shows it, and a short note says what it means. Download it as a PDF.</p>
            <figure>
              <img src="/product/report.webp" width={900} height={760} loading="lazy" alt="An AfriAds PDF report with the title “Holiday sale brought in the cheapest sales”." />
              <figcaption>A real AfriAds PDF, with sample data.</figcaption>
            </figure>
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
            <h2>Your money. Your answer.</h2>
            <p>See what your last ads sold before you pay for the next ones.</p>
            <Link href="/sign-up" className="button main large">Create an account</Link>
          </div>
          <img src="/photos/phone.webp" width={1400} height={933} loading="lazy" alt="" />
        </section>
      </main>
      <footer className="site-footer">
        <div className="site-width">
          <div><img src="/brand/logo-on-navy.svg" alt="AfriAds" width={144} height={28} loading="lazy" /><p>Advertising, made clear.</p></div>
          <nav aria-label="Footer">
            <a href="#how-it-works">How it works</a><a href="#questions">Questions</a><Link href="/sign-up">Create an account</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
