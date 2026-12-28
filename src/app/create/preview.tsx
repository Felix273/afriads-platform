"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";
import { hasPlatform, shownWebsite, type AdDraft, type Media } from "@/lib/ad";

const PLACES = [
  { id: "facebook", name: "Facebook", from: "meta" },
  { id: "instagram", name: "Instagram", from: "meta" },
  { id: "tiktok", name: "TikTok", from: "tiktok" },
  { id: "google", name: "Google Search", from: "google" },
] as const;
type Place = (typeof PLACES)[number]["id"];
type Props = { draft: AdDraft; media: Media; business: string };

const placesFor = (draft: AdDraft) => PLACES.filter((place) => hasPlatform(draft, place.from));

/** One place at a time, beside the form. */
export function LivePreview(props: Props) {
  const places = placesFor(props.draft);
  const [chosen, setChosen] = useState<Place>("facebook");
  const place = places.find((item) => item.id === chosen) ?? places[0];
  if (!place) return null;
  return (
    <section className="ad-side" aria-label="Preview of your ad">
      <div className="choice" role="group" aria-label="Show the ad on">
        {places.map((item) => <button key={item.id} type="button" aria-pressed={item.id === place.id} onClick={() => setChosen(item.id)}>{item.name.replace(" Search", "")}</button>)}
      </div>
      <Mock place={place.id} {...props} />
      <p className="muted small">A close guide. Each platform decides the final look.</p>
    </section>
  );
}

export function AllPreviews(props: Props) {
  return (
    <ul className="ad-all">
      {placesFor(props.draft).map((place) => <li key={place.id}><h3>{place.name}</h3><Mock place={place.id} {...props} /></li>)}
    </ul>
  );
}

function Picture({ url, video }: { url: string | null; video: boolean }) {
  if (!url) return <div className="mock-empty">Your picture or video</div>;
  // The #t makes phones show the first frame before anyone presses play. The owner's own file, shown back to them, so there are no captions to offer.
  return video ? <video src={`${url}#t=0.1`} preload="metadata" muted loop playsInline controls /> : <img src={url} alt="" />;
}

/** Its own play button, because the ad's words cover the browser's controls. */
function UprightVideo({ url }: { url: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <>
      <video ref={video} src={`${url}#t=0.1`} preload="metadata" muted loop playsInline onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button className="mock-play" type="button" aria-label={playing ? "Pause video" : "Play video"} onClick={() => (playing ? video.current?.pause() : void video.current?.play().catch(() => {}))}>
        {playing ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}
      </button>
    </>
  );
}

function Mock({ place, draft, media, business }: Props & { place: Place }) {
  const text = draft.text.trim() || "What your ad says goes here.";
  const headline = draft.headline.trim() || "Your headline";
  const button = draft.goal === "messages" ? "Send message" : "Learn more";
  const site = shownWebsite(draft.website) || "yourbusiness.co.ke";
  const wantsVideo = place === "tiktok";
  const url = wantsVideo ? media.video ?? media.picture : media.picture ?? media.video;
  const picture = <Picture url={url} video={url !== null && url === media.video} />;
  const who = <div className="mock-who"><span aria-hidden="true">{business.charAt(0).toUpperCase()}</span><p><strong>{business}</strong>Sponsored</p></div>;

  if (place === "google") {
    return (
      <div className="mock google">
        <p className="mock-sponsored">Sponsored</p>
        <p className="mock-site"><strong>{business}</strong>{site}</p>
        <p className="mock-link">{[headline, ...draft.searchHeadlines.map((value) => value.trim())].filter(Boolean).join(" | ")}</p>
        <p>{draft.searchDescriptions.map((value) => value.trim()).filter(Boolean).join(" ") || "Your descriptions go here."}</p>
      </div>
    );
  }
  if (place === "tiktok") {
    return <div className="mock tiktok">{url && url === media.video ? <UprightVideo key={url} url={url} /> : picture}<div className="mock-over"><strong>{business}</strong><p>{text}</p><p>Sponsored</p><span className="mock-button">{button}</span></div></div>;
  }
  if (place === "instagram") {
    return <div className="mock instagram">{who}{picture}<p className="mock-bar">{button}</p><p className="mock-text"><strong>{business}</strong> {text}</p></div>;
  }
  return (
    <div className="mock facebook">
      {who}<p className="mock-text">{text}</p>{picture}
      <div className="mock-foot"><p><span>{draft.goal === "messages" ? "WhatsApp" : site}</span><strong>{headline}</strong></p><span className="mock-button">{button}</span></div>
    </div>
  );
}
