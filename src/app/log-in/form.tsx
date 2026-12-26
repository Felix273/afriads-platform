"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PasswordField } from "@/components/password-field";
import { Field, Notice } from "@/components/ui";
import { check, EMAIL_ERROR, isEmail } from "@/lib/account";
import { useWorkspace } from "@/lib/store";

type Errors = { email?: string; password?: string };

export function LogInForm() {
  const router = useRouter();
  const workspace = useWorkspace();
  const [errors, setErrors] = useState<Errors>({});
  const [failed, setFailed] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: Errors = {};
    if (!isEmail(String(form.get("email")))) next.email = EMAIL_ERROR;
    if (!form.get("password")) next.password = "Enter your password.";
    setFailed(false);
    if (!check(event.currentTarget, next, setErrors)) return;
    // Backend: send both here. When it says no, never say whether the email or the password was wrong.
    // Until then, nothing typed here is stored or sent, and only a workspace in this browser can open.
    if (workspace) router.push("/overview");
    else setFailed(true);
  }

  return (
    <form className="stack" method="post" onSubmit={submit} noValidate>
      <h1>Log in</h1>
      <Notice kind="info" title="This is a preview">Accounts are not live yet. Do not use a real password. What you type here is not saved or sent.</Notice>
      <Field label="Email" error={errors.email}>
        {(props) => <input {...props} name="email" type="email" autoComplete="email" />}
      </Field>
      <PasswordField error={errors.password} />
      <p><Link href="/forgot-password">Forgot your password?</Link></p>
      {failed && <Notice kind="error" title="There is no account in this browser">Create one to try AfriAds. It takes a minute.</Notice>}
      <button className="button main large" type="submit" disabled={workspace === undefined}>Log in</button>
      <p className="signup-other">New to AfriAds? <Link href="/sign-up">Create an account</Link></p>
    </form>
  );
}
