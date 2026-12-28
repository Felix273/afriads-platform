"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const Shell = dynamic(() => import("./shell").then((file) => file.Shell));
const APP_PAGES = ["/overview", "/create", "/campaigns", "/reports", "/add-data"];

/**
 * Puts the menu around the account pages. A folder like (app) would do this too, but it adds "!" to the names
 * of the files Next loads before a page change, and Cloudflare answers those with a redirect that never ends.
 */
export function Frame({ children }: { children: ReactNode }) {
  return APP_PAGES.includes(usePathname()) ? <Shell>{children}</Shell> : children;
}
