"use client";

import Link from "next/link";
import { useWorkspace } from "@/lib/store";

/** New visitors create an account. Someone who already has a workspace in this browser goes straight back to it. */
export function AccountLink({ className }: { className?: string }) {
  const back = Boolean(useWorkspace());
  return <Link className={className} href={back ? "/overview" : "/sign-up"}>{back ? "Open my account" : "Create an account"}</Link>;
}
