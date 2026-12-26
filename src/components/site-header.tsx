import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-width">
        <Link href="/" className="site-logo"><img src="/brand/logo-on-light.svg" alt="AfriAds" width={144} height={28} /></Link>
        <nav aria-label="Main">
          <a href="#how-it-works">How it works</a>
          <a href="#questions">Questions</a>
        </nav>
        <Link href="/sign-up" className="button main">Create an account</Link>
      </div>
    </header>
  );
}
