import Link from "next/link";
import type { CSSProperties } from "react";
import { money } from "@/lib/format";
import { gotWords, type Street } from "@/lib/report";
import type { Art } from "./poster";
import { Poster } from "./poster";

/** One billboard for each ad, lit by what the same money brought in. */
export function StreetScene({ street, headline, dates, art }: { street: Street | null; headline: string; dates: string; art: (name: string) => Art }) {
  return (
    <section className="card street" aria-label="Your ads compared">
      <div className="street-scene">
        <img src="/photos/nairobi.webp" alt="" width={1400} height={1550} />
        <div className="street-dusk" />
        <h2>{headline}</h2>
        <p className="street-sub">{street ? `What every ${money(street.amount)} brought in, ${dates}` : dates}</p>
        {street && (
          <ul className="street-boards" style={{ "--n": street.boards.length } as CSSProperties}>
            {street.boards.map((board) => {
              const picture = [art(board.name)];
              return (
                <li key={board.name} className={board.best ? "sign best" : board.lit < 0.7 ? "sign low" : "sign"} style={{ "--lit": `${board.lit * 100}%` } as CSSProperties}>
                  <span className="sign-legs" />
                  <div className="sign-frame">
                    <span className="sign-lamps" aria-hidden="true"><i /><i /></span>
                    {board.got === null
                      ? <div className="sign-face unknown"><span>Sales not recorded</span><Link href="/campaigns">Add sales<span className="sr-only"> for {board.name}</span></Link></div>
                      : (
                        <div className="sign-face">
                          <Poster arts={picture} className="dim" /><Poster arts={picture} className="sign-lit" /><i className="sign-line" />
                          <strong>{gotWords(board.got, street.noun)}</strong>
                        </div>
                      )}
                  </div>
                  <p className="sign-name"><b title={board.name}>{board.name}</b><span>{board.note}</span></p>
                </li>
              );
            })}
          </ul>
        )}
        <img className="near" src="/photos/nairobi-front.webp" alt="" width={1400} height={1550} />
        <div className="street-foot" />
      </div>
    </section>
  );
}
