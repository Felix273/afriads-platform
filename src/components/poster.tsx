"use client";

import type { CSSProperties } from "react";
import { SAMPLE_PICTURES } from "@/lib/sample";
import type { Workspace } from "@/lib/types";

export type Art = { name: string; src: string | null; at: string; tone: number };

/** What stands for a campaign: its picture, or a plain poster with its name. The tone stays the same whatever is selected. */
export function artFor(workspace: Workspace, name: string, tone: number): Art {
  const sample = workspace.source === "sample" ? SAMPLE_PICTURES[name] : undefined;
  const own = workspace.pictures?.[name];
  return { name, src: own ?? sample?.src ?? null, at: own ? "50%" : sample?.at ?? "50%", tone: tone % 3 };
}

/** The same look for each campaign on every page. */
export function artPicker(workspace: Workspace) {
  const names = [...new Set(workspace.rows.map((row) => row.campaign))];
  return (name: string) => artFor(workspace, name, names.indexOf(name));
}

const background = (art: Art) => (art.src ? { backgroundImage: `url("${art.src}")`, backgroundPosition: `${art.at} 50%` } : undefined);

export function Thumb({ art }: { art: Art }) {
  return <span className={`thumb tone-${art.tone}`} style={background(art)} aria-hidden="true">{art.src ? null : [...art.name][0]?.toUpperCase()}</span>;
}

/** Up to four campaigns share the billboard, side by side. */
export function Poster({ arts, className, style }: { arts: Art[]; className: string; style?: CSSProperties }) {
  return (
    <div className={`poster ${className}`} style={style} aria-hidden="true">
      {arts.map((art) => (
        <div key={art.name} className={`panel tone-${art.tone}`} style={background(art)}>
          {!art.src && <span className={art.name.length > 28 ? "long" : art.name.length > 14 ? "middle" : undefined}>{art.name}</span>}
        </div>
      ))}
    </div>
  );
}
