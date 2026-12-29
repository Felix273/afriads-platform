import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { money } from "@/lib/format";
import { gotWords, type Street } from "@/lib/report";
import { Poster, type Art } from "./poster";
import "./street.css";

/** One billboard for each ad, lit by what the same money brought in. */
export function StreetScene({ street, headline, dates, art }: { street: Street | null; headline: string; dates: string; art: (name: string) => Art }) {
  return (
    <City label="Your ads compared">
      <h2>{headline}</h2>
      <p className="street-sub">{street ? `What every ${money(street.amount)} brought in, ${dates}` : dates}</p>
      {street && (
        <ul className="street-boards" style={{ "--n": street.boards.length } as CSSProperties}>
          {street.boards.map((board) => (
            <Sign
              key={board.name} name={board.name} note={board.note} lit={board.lit} best={board.best} art={art(board.name)}
              words={board.got === null ? null : gotWords(board.got, street.noun)}
              add={<Link href="/campaigns">Add sales<span className="sr-only"> for {board.name}</span></Link>}
            />
          ))}
        </ul>
      )}
    </City>
  );
}

/** The city at dusk, with room for words and billboards. */
export function City({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <section className={`card street ${className}`} aria-label={label}>
      <div className="street-scene">
        <img src="/photos/nairobi.webp" alt="" width={1400} height={1550} />
        <div className="street-dusk" />
        {children}
        <img className="near" src="/photos/nairobi-front.webp" alt="" width={1400} height={1550} />
        <div className="street-foot" />
      </div>
    </section>
  );
}

/** One billboard. Without words its sales are unknown, so it stays empty and offers to add them. */
export function Sign({ name, note, lit, best, art, words, add }: { name: string; note: string; lit: number; best: boolean; art: Art; words: string | null; add?: ReactNode }) {
  return (
    <li className={best ? "sign best" : lit < 0.7 ? "sign low" : "sign"} style={{ "--lit": `${lit * 100}%` } as CSSProperties}>
      <Board name={name} note={note}>
        {words === null
          ? <div className="sign-face unknown"><span>Sales not recorded</span>{add}</div>
          : <div className="sign-face"><Poster arts={[art]} className="dim" /><Poster arts={[art]} className="sign-lit" /><i className="sign-line" /><strong>{words}</strong></div>}
      </Board>
    </li>
  );
}

/** The board itself: legs, frame, lamps and name plate. It belongs inside an element with the class "sign". */
export function Board({ name, note, children }: { name: string; note: string; children: ReactNode }) {
  return (
    <>
      <span className="sign-legs" />
      <div className="sign-frame">
        <span className="sign-lamps" aria-hidden="true"><i /><i /></span>
        {children}
      </div>
      <p className="sign-name"><b title={name}>{name}</b><span>{note}</span></p>
    </>
  );
}
