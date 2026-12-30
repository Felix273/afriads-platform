import Link from "next/link";
import { AccountLink, LogInLink } from "./account-link";

export function SiteHeader() {
  return (
    <header>
      <div className="w">
        <Link href="/" className="home"><img src="/brand/logo-on-navy.svg" alt="AfriAds" width={132} height={26} /></Link>
        <nav aria-label="Main"><a href="/#create">What we do</a><a href="/#reach">Where ads run</a><a href="/#for">Who it is for</a><Link href="/pricing">Pricing</Link><LogInLink /></nav>
        <AccountLink className="btn small" />
      </div>
    </header>
  );
}
