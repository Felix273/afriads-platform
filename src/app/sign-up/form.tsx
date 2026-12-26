"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MIN_PASSWORD, PasswordField } from "@/components/password-field";
import { Field, Notice } from "@/components/ui";
import { check, EMAIL_ERROR, isEmail } from "@/lib/account";
import { createWorkspace, useWorkspace } from "@/lib/store";

type Errors = { business?: string; email?: string; password?: string; form?: string };

export function SignUpForm() {
  const router = useRouter();
  const workspace = useWorkspace();
  const [errors, setErrors] = useState<Errors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const business = String(form.get("business")).trim();
    const next: Errors = {};
    if (!business) next.business = "Enter your business name.";
    if (!isEmail(String(form.get("email")))) next.email = EMAIL_ERROR;
    if (String(form.get("password")).length < MIN_PASSWORD) next.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (!check(event.currentTarget, next, setErrors)) return;
    // The email and password are checked, then dropped. Nothing here stores or sends them.
    if (createWorkspace(business)) router.push("/add-data");
    else setErrors({ form: "Your browser is blocking storage, so we cannot save your workspace. Allow it and try again." });
  }

  if (workspace) {
    return (
      <div className="stack">
        <h1>You already have a workspace here</h1>
        <p className="muted">{workspace.businessName} is saved in this browser.</p>
        <Link className="button main large" href="/overview">Open {workspace.businessName}</Link>
      </div>
    );
  }

  return (
    <form className="stack" method="post" onSubmit={submit} noValidate>
      <h1>Create an account</h1>
      <Notice kind="info" title="This is a preview">Accounts are not live yet. Do not use a real password. Your email and password are not saved.</Notice>
      <Field label="Business name" error={errors.business}>
        {(props) => <input {...props} name="business" autoComplete="organization" maxLength={80} />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(props) => <input {...props} name="email" type="email" autoComplete="email" />}
      </Field>
      <PasswordField isNew error={errors.password} />
      {errors.form && <Notice kind="error" title="We could not create your workspace">{errors.form}</Notice>}
      <button className="button main large" type="submit" disabled={workspace === undefined}>Create an account</button>
      <p className="signup-other">Already have an account? <Link href="/log-in">Log in</Link></p>
    </form>
  );
}
