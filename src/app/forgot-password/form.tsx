"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Field, Notice } from "@/components/ui";
import { check, EMAIL_ERROR, isEmail } from "@/lib/account";

export function ForgotForm() {
  const [errors, setErrors] = useState<{ email?: string }>({});
  const [sentTo, setSentTo] = useState<string | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (sentTo) title.current?.focus(); }, [sentTo]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    // Backend: send the email here. Always show the next screen, so nobody can find out who has an account.
    if (check(event.currentTarget, isEmail(email) ? {} : { email: EMAIL_ERROR }, setErrors)) setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="stack">
        <h1 ref={title} tabIndex={-1}>Check your email</h1>
        <p>If <strong className="address">{sentTo}</strong> has an AfriAds account, you will get a link to choose a new password.</p>
        <p className="muted">Nothing there? Look in your spam folder, or check that the address is right.</p>
        <Notice kind="info" title="This is a preview">No email was sent. <Link href="/reset-password">See the screen the link opens</Link></Notice>
        <button className="button second large" type="button" onClick={() => setSentTo(null)}>Use a different email</button>
        <p className="signup-other"><Link href="/log-in">Back to log in</Link></p>
      </div>
    );
  }

  return (
    <form className="stack" method="post" onSubmit={submit} noValidate>
      <h1>Forgot your password?</h1>
      <p className="muted">Enter your email and we will send you a link to choose a new one.</p>
      <Field label="Email" error={errors.email}>
        {(props) => <input {...props} name="email" type="email" autoComplete="email" />}
      </Field>
      <button className="button main large" type="submit">Send the link</button>
      <p className="signup-other"><Link href="/log-in">Back to log in</Link></p>
    </form>
  );
}
