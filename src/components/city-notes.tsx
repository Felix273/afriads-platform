"use client";

import { useEffect, useRef, useState } from "react";

const NOTES = [
  { title: "Create it once", text: "Add a picture and your words. We fit them to each platform.", href: "#create", link: "See how" },
  { title: "Show it where people are", text: "Facebook, Instagram, TikTok and Google Search.", href: "#reach", link: "See where" },
  { title: "Know what worked", text: "Follow your money from the ad to the sale.", href: "#know", link: "See how" },
];

/** Three dots on the city picture. Each one opens a short note. On wide screens the second note starts open (see home.css). */
export function CityNotes() {
  const [open, setOpen] = useState<number | null | undefined>(undefined);
  const card = useRef<HTMLDivElement>(null);

  // On a phone the note opens under the picture, so bring it into view.
  useEffect(() => {
    if (open == null) return;
    card.current?.scrollIntoView({ block: "nearest" });
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  return (
    <>
      {NOTES.map((note, n) => (
        <button key={note.title} type="button" className={`spot s${n + 1}${open === undefined && n === 1 ? " first" : ""}`} aria-label={note.title} aria-expanded={open === n} aria-controls="city-note" onClick={() => setOpen(open === n ? null : n)} />
      ))}
      <div className="cards" id="city-note" aria-live="polite">
        {open !== null && (() => {
          const note = NOTES[open ?? 1];
          return <div ref={card} className={open === undefined ? "card first" : "card"}><h2>{note.title}</h2><p>{note.text}</p><a href={note.href}>{note.link}</a></div>;
        })()}
      </div>
    </>
  );
}
