"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MIN_PASSWORD, PasswordField } from "@/components/password-field";
import { Notice } from "@/components/ui";
import { check } from "@/lib/account";

export function ResetForm() {
  const [errors, setErrors] = useState<{ password?: string }>({});
  const [done, setDone] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (done) title.current?.focus(); }, [done]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const long = String(new FormData(event.currentTarget).get("password")).length >= MIN_PASSWORD;
    // Backend: send the password with the code from the link here. An old or used link needs its own message,
    // with a way back to /forgot-password.
    if (check(event.currentTarget, long ? {} : { password: `Use at least ${MIN_PASSWORD} characters.` }, setErrors)) setDone(true);
  }

  if (done) {
    return (
      <div className="stack">
        <h1 ref={title} tabIndex={-1}>Your new password is ready</h1>
        <p className="muted">Use it the next time you log in.</p>
        <Notice kind="info" title="This is a preview">No password was changed or saved.</Notice>
        <Link className="button main large" href="/log-in">Log in</Link>
      </div>
    );
  }

  return (
    <form className="stack" method="post" onSubmit={submit} noValidate>
      <h1>Choose a new password</h1>
      <Notice kind="info" title="This is a preview">Do not use a real password. What you type here is not saved or sent.</Notice>
      <PasswordField label="New password" isNew error={errors.password} />
      <button className="button main large" type="submit">Save new password</button>
    </form>
  );
}
