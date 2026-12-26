"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field, Notice } from "@/components/ui";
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
    if (!/^\S+@\S+\.\S+$/.test(String(form.get("email")).trim())) next.email = "Enter an email address, like name@business.co.ke.";
    if (String(form.get("password")).length < 10) next.password = "Use at least 10 characters.";
    if (Object.keys(next).length > 0) {
      setErrors(next);
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }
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
    <form className="stack" onSubmit={submit} noValidate>
      <h1>Create an account</h1>
      <Notice kind="info" title="This is a preview">Accounts are not live yet. Do not use a real password. Your email and password are not saved.</Notice>
      <Field label="Business name" error={errors.business}>
        {(props) => <input {...props} name="business" autoComplete="organization" maxLength={80} />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(props) => <input {...props} name="email" type="email" autoComplete="email" />}
      </Field>
      <Field label="Password" help="At least 10 characters." error={errors.password}>
        {(props) => <input {...props} name="password" type="password" autoComplete="off" />}
      </Field>
      {errors.form && <Notice kind="error" title="We could not create your workspace">{errors.form}</Notice>}
      <button className="button main large" type="submit" disabled={workspace === undefined}>Create an account</button>
    </form>
  );
}
