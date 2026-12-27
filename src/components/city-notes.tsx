"use client";

import { useEffect, useRef, useState } from "react";

const NOTES = [
  { title: "Create it once", text: "Add a picture and your words. We fit them to each platform.", href: "#create", link: "See how" },
  { title: "Show it where people are", text: "Facebook, Instagram, TikTok and Google Search.", href: "#reach", link: "See where" },
  { title: "Know what worked", text: "Follow your money from the ad to the sale.", href: "#know", link: "See how" },
];

/** Three dots on the city picture. Each one opens a short note that floats beside it. On wide screens the second note starts open (see home.css). */
export function CityNotes() {
  const [open, setOpen] = useState<number | null | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open === null) return;
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    const press = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(null); };
    addEventListener("keydown", key);
    addEventListener("pointerdown", press);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", press); };
  }, [open]);

  const shown = open === undefined ? 1 : open;
  const first = open === undefined ? " first" : "";
  return (
    <div className="notes" ref={box}>
      {NOTES.map((note, n) => (
        <button key={note.title} type="button" className={`spot s${n + 1}${n === 1 ? first : ""}`} aria-label={note.title} aria-expanded={open === n} aria-controls="city-note" onClick={() => setOpen(open === n ? null : n)} />
      ))}
      <div className="notes" id="city-note" aria-live="polite">
        {shown !== null && (
          <div key={shown} className={`card s${shown + 1}${first}`}><h2>{NOTES[shown].title}</h2><p>{NOTES[shown].text}</p><a href={NOTES[shown].href}>{NOTES[shown].link}</a></div>
        )}
      </div>
    </div>
  );
}
