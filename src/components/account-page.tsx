import Link from "next/link";
import type { ReactNode } from "react";

/** The frame around sign-up and log-in. `brief` leaves the headline out on phones, so the form comes first. */
export function AccountPage({ brief = false, children }: { brief?: boolean; children: ReactNode }) {
  return (
    <main className={brief ? "signup brief" : "signup"}>
      <section className="signup-brand">
        <img src="/photos/tailor.webp" alt="" />
        <div className="signup-words">
          <Link href="/"><img src="/brand/logo-on-navy.svg" alt="AfriAds" width={144} height={28} /></Link>
          <p className="signup-line">Get your business seen.</p>
          <p className="signup-sub">Create your ad once, choose where it runs, and see what it brought in.</p>
        </div>
      </section>
      <section className="signup-form">{children}</section>
    </main>
  );
}
