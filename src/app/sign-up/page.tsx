import type { Metadata } from "next";
import { SignUpForm } from "./form";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUp() {
  return (
    <main className="signup">
      <section className="signup-brand">
        <img src="/brand/logo-on-navy.svg" alt="AfriAds" width={160} height={31} />
        <div>
          <p className="signup-line">Know where every shilling goes.</p>
          <p className="signup-sub">See what your Facebook and Instagram ads cost, and what they bring in.</p>
        </div>
        <svg className="slants" viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
          <path fill="#19C6B7" d="M40 300 L102.5 200 H162.5 L100 300Z" />
          <path fill="#19C6B7" d="M135 300 L260 100 H320 L195 300Z" />
          <path fill="#C7E86B" d="M230 300 L400 28 V124 L290 300Z" />
        </svg>
      </section>
      <section className="signup-form"><SignUpForm /></section>
    </main>
  );
}
