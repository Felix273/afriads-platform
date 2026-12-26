"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Navy over the opening section, white once the page scrolls. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 8);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  return (
    <header className={scrolled ? "site-header scrolled" : "site-header"}>
      <div className="site-width">
        <Link href="/" className="site-logo">
          <img className="logo-dark" src="/brand/logo-on-navy.svg" alt="AfriAds" width={156} height={30} />
          <img className="logo-light" src="/brand/logo-on-light.svg" alt="" width={156} height={30} />
        </Link>
        <nav aria-label="Main">
          <a href="#how-it-works">How it works</a>
          <a href="#questions">Questions</a>
        </nav>
        <Link href="/sign-up" className="button main">Create an account</Link>
      </div>
    </header>
  );
}
