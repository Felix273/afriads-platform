import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./home.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="site">
      <SiteHeader />
      <main className="w lost">
        <h1>We could not find that page.</h1>
        <p>The address may be wrong, or the page may have moved.</p>
        <Link href="/" className="btn">Go to the homepage</Link>
      </main>
      <SiteFooter />
    </div>
  );
}
