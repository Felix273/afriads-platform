import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "./form";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUp() {
  return (
    <main className="signup">
      <section className="signup-brand">
        <img src="/photos/tailor.webp" alt="" />
        <div className="signup-words">
          <Link href="/"><img src="/brand/logo-on-navy.svg" alt="AfriAds" width={144} height={28} /></Link>
          <p className="signup-line">Know where every shilling goes.</p>
          <p className="signup-sub">See what your Facebook and Instagram ads cost, and what they bring in.</p>
        </div>
      </section>
      <section className="signup-form"><SignUpForm /></section>
    </main>
  );
}
