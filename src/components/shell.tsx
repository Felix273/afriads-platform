"use client";

import { ChartColumn, Layers, LayoutDashboard, Moon, SquarePlus, Sun, Upload } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useWorkspace } from "@/lib/store";
import { PeriodProvider } from "./results";

const LINKS = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/create", label: "Create ad", icon: SquarePlus },
  { href: "/campaigns", label: "Campaigns", icon: Layers },
  { href: "/reports", label: "Reports", icon: ChartColumn },
  { href: "/add-data", label: "Add results", icon: Upload },
];

function ThemeButton() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
  function toggle() {
    const next = !dark;
    if (next) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem("afriads.theme", next ? "dark" : "light");
    } catch { /* The choice still applies to this visit. */ }
    setDark(next);
  }
  return (
    <button className="icon-button" type="button" onClick={toggle} aria-label={dark ? "Use light mode" : "Use dark mode"}>
      {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const workspace = useWorkspace();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (workspace === null) router.replace("/sign-up");
  }, [workspace, router]);

  if (!workspace) return <p className="sr-only" role="status">Loading</p>;

  return (
    <div className="shell">
      <a className="skip" href="#content">Skip to content</a>
      <aside className="sidebar">
        <Link className="sidebar-logo" href="/overview"><img src="/brand/logo-on-navy.svg" alt="AfriAds" width={134} height={26} /></Link>
        <nav aria-label="Main">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
              <Icon size={20} strokeWidth={1.75} aria-hidden />{label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <span className="business">{workspace.businessName}</span>
          {workspace.source === "sample" && <span className="tag">Sample data</span>}
          <ThemeButton />
        </header>
        <main id="content" className="content" tabIndex={-1}><PeriodProvider>{children}</PeriodProvider></main>
      </div>
    </div>
  );
}
