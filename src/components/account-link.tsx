"use client";

import Link from "next/link";
import { useWorkspace } from "@/lib/store";

/** Left out once someone is in, because the other button already opens their account. */
export function LogInLink() {
  return useWorkspace() ? null : <Link href="/log-in">Log in</Link>;
}

/** New visitors create an account. Someone who already has a workspace in this browser goes straight back to it. */
export function AccountLink({ className }: { className?: string }) {
  const back = Boolean(useWorkspace());
  return <Link className={className} href={back ? "/overview" : "/sign-up"}>{back ? "Open my account" : "Create an account"}</Link>;
}
