import { ArrowUp, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { AccountLink, LogInLink } from "./account-link";

const EMAIL = "info@afriads.co.ke";

// Two equal waves side by side, blurred into a glow. The row slides by one wave and starts again without a jump.
const WAVE = "M0 20C360 20 360 180 720 180S1080 20 1440 20S1800 180 2160 180S2520 20 2880 20V400H0Z";

// Only link to pages that exist. Add privacy, terms and social links here when they are ready.
export function SiteFooter() {
  return (
    <footer>
      <div className="waves" aria-hidden="true">{[0, 1, 2].map((n) => <svg key={n} viewBox="0 0 2880 400" preserveAspectRatio="none"><path d={WAVE} /></svg>)}</div>
      <div className="w talk">
        <h2>Let’s talk.</h2>
        <a className="mail" href={`mailto:${EMAIL}`}>{EMAIL}<ArrowUpRight size={22} aria-hidden /></a>
        <p>Tell us what you sell, and who you want to reach.</p>
      </div>
      <div className="w places">
        <p id="places">Where your ads will run</p>
        <ul aria-labelledby="places"><li>Facebook</li><li>Instagram</li><li>TikTok</li><li>Google Search</li></ul>
      </div>
      <div className="w map">
        <div className="sign"><img src="/brand/logo-on-navy.svg" alt="AfriAds" width={360} height={70} /><p>Advertising, made clear.</p></div>
        <nav aria-label="Footer">
          <div><h3>Product</h3><a href="/#create">Create an ad</a><a href="/#reach">Where ads run</a><a href="/#know">See what worked</a><Link href="/pricing">Pricing</Link></div>
          <div><h3>Company</h3><a href="/#for">Who it is for</a><a href="/#promise">Our promises</a><a href={`mailto:${EMAIL}`}>Contact</a></div>
          <div><h3>Account</h3><AccountLink /><LogInLink /><Link href="/forgot-password">Forgot password</Link></div>
        </nav>
      </div>
      <div className="w base"><p>© {new Date().getFullYear()} AfriAds</p><p>Posting ads opens soon</p><a href="#top">Back to top<ArrowUp size={20} aria-hidden /></a></div>
    </footer>
  );
}
