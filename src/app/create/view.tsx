"use client";

import { Check, ImagePlus, Video, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PageHead } from "@/components/results";
import { Field, Notice } from "@/components/ui";
import {
  adCost, adName, AGES, checkStep, COUNTIES, emptyDraft, GOALS, hasPlatform, HOURS, LIMITS, needsWebsite, openDraft, PLATFORMS, sampleDraft, shareOwn,
  shownWebsite, STEPS, type AdDraft, type AdErrors, type Media,
} from "@/lib/ad";
import { formatDate, toIso } from "@/lib/dates";
import { money, number, plural } from "@/lib/format";
import { saveDraft, useWorkspace } from "@/lib/store";
import { AllPreviews, LivePreview } from "./preview";

const QUESTIONS = ["What should this ad do?", "What will people see?", "Who should see it?", "How much will you spend?", "Check your ad"];
const NO_MEDIA: Media = { picture: null, video: null };
const MAX_FILE = 100 * 1024 * 1024;

/** The person's own calendar day, not the day in London. */
const localToday = () => toIso(new Date(Date.now() - new Date().getTimezoneOffset() * 60_000));

type StepProps = { draft: AdDraft; errors: AdErrors; set: (change: Partial<AdDraft>) => void };

export function View() {
  const workspace = useWorkspace()!;
  const [today] = useState(localToday);
  const [draft, setDraft] = useState<AdDraft>(() => (workspace.draft ? openDraft(workspace.draft, today) : emptyDraft(today)));
  const [media, setMedia] = useState<Media>(NO_MEDIA);
  const [step, setStep] = useState(0);
  // Problems show after someone tries to go on, and each one goes away as soon as it is fixed.
  const [tried, setTried] = useState(false);
  const errors: AdErrors = tried ? checkStep(step, draft, media, today) : {};
  const [done, setDone] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Move to the new question, but not when the page first opens.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [step, done]);

  const set = (change: Partial<AdDraft>) => setDraft((now) => ({ ...now, ...change }));
  function go(next: number) {
    moved.current = true;
    setTried(false);
    saveDraft(draft);
    // Each step gets its own place in the history, so a phone's back button goes back one step.
    window.history.pushState({ ...window.history.state, adStep: next }, "");
    setDone(next === STEPS.length);
    if (next < STEPS.length) setStep(next);
  }
  useEffect(() => {
    function onPop(event: PopStateEvent) {
      const wanted = Number(event.state?.adStep ?? 0);
      // Going forward again must not skip a step that is no longer complete.
      const unfinished = STEPS.findIndex((_, i) => i < wanted && Object.keys(checkStep(i, draft, media, today)).length > 0);
      const next = unfinished === -1 ? wanted : unfinished;
      moved.current = true;
      setTried(false);
      setDone(next >= STEPS.length);
      setStep(Math.min(next, STEPS.length - 1));
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [draft, media, today]);
  function submit(event: FormEvent) {
    event.preventDefault();
    const found = checkStep(step, draft, media, today);
    setTried(true);
    const first = Object.keys(found)[0];
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    else go(step + 1);
  }
  function restart(next: AdDraft, files: Media) {
    setDraft(next);
    setMedia(files);
    saveDraft(next);
    setTried(false);
    setDone(false);
    setStep(0);
    window.history.pushState({ ...window.history.state, adStep: 0 }, "");
  }

  if (done) return <Finished title={title} onRestart={() => restart(emptyDraft(today), NO_MEDIA)} />;

  const props = { draft, errors, set };
  const last = step === STEPS.length - 1;
  // The example would replace what someone wrote, so it is only offered before they start.
  const started = Boolean(draft.text || draft.headline || media.picture || media.video);
  return (
    <>
      <PageHead title="Create an ad">
        {step === 0 && !started && <button className="button second" type="button" onClick={() => restart(sampleDraft(today), { picture: "/photos/cupcakes.webp", video: "/photos/cupcakes.mp4" })}>Fill in an example</button>}
      </PageHead>
      <Notice kind="info" title="This is a preview">Try every step. Nothing is posted and no money is spent.</Notice>
      <nav aria-label="Steps">
        <ol className="ad-steps">
          {STEPS.map((name, i) => (
            <li key={name} className={i <= step ? "reached" : undefined}>
              <button type="button" disabled={i > step} aria-current={i === step ? "step" : undefined} onClick={() => i !== step && go(i)}>
                <span className="sr-only">Step {i + 1}{i < step && ", done"}: </span>{name}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <form ref={form} className={last ? "ad-form" : `ad-form with-side step-${step}`} onSubmit={submit} onBlur={() => saveDraft(draft)} noValidate>
        <div className="card ad-card">
          <h2 ref={title} tabIndex={-1}>{QUESTIONS[step]}</h2>
          {step === 0 && <GoalStep {...props} />}
          {step === 1 && <AdStep {...props} media={media} setMedia={(change) => setMedia((now) => ({ ...now, ...change }))} />}
          {step === 2 && <AudienceStep {...props} />}
          {step === 3 && <BudgetStep {...props} today={today} />}
          {last && <CheckStep {...props} media={media} business={workspace.businessName} onEdit={go} />}
          <div className="ad-actions">
            {step > 0 && <button className="button second large" type="button" onClick={() => go(step - 1)}>Back</button>}
            <button className="button main large" type="submit">{last ? "See what happens next" : "Continue"}</button>
          </div>
        </div>
        {!last && <LivePreview draft={draft} media={media} business={workspace.businessName} />}
      </form>
    </>
  );
}

/** A group of choices. The error is tied to the group, so it is read out with it. */
function Group({ name, label, note, error, children }: { name: string; label: string; note?: string; error?: string; children: ReactNode }) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend>{label}</legend>
      {note && <p className="muted">{note}</p>}
      {children}
      {error && <p className="field-error" id={`${name}-error`} role="alert">{error}</p>}
    </fieldset>
  );
}

function GoalStep({ draft, errors, set }: StepProps) {
  return (
    <>
      <Group name="goal" label="Your goal" error={errors.goal}>
        {GOALS.map((goal) => (
          <label className="option" key={goal.id}>
            <input type="radio" name="goal" checked={draft.goal === goal.id} onChange={() => set({ goal: goal.id })} />
            <span><strong>{goal.name}</strong>{goal.help}</span>
          </label>
        ))}
      </Group>
      <Group name="platforms" label="Where to show it" note="Plan your ad now. You connect your accounts when posting opens." error={errors.platforms}>
        {PLATFORMS.map((item) => (
          <label className="option" key={item.id}>
            <input
              type="checkbox" name="platforms" checked={hasPlatform(draft, item.id)}
              onChange={(event) => set({ platforms: PLATFORMS.map((p) => p.id).filter((id) => (id === item.id ? event.target.checked : hasPlatform(draft, id))) })}
            />
            <span><strong>{item.name}</strong>{item.help}</span>
            <em>Opens soon</em>
          </label>
        ))}
      </Group>
      <label className="tick">
        <input type="checkbox" checked={draft.restricted} onChange={(event) => set({ restricted: event.target.checked })} />
        <span>My ad is about housing, jobs, loans, insurance or politics<small>Platforms have stricter rules for these.</small></span>
      </label>
    </>
  );
}

function FilePick({ kind, value, error, help, onChange }: { kind: "picture" | "video"; value: string | null; error?: string; help: string; onChange: (url: string | null) => void }) {
  const [problem, setProblem] = useState<string>();
  const Icon = kind === "picture" ? ImagePlus : Video;
  const label = kind === "picture" ? "Picture" : "Video";
  function choose(file: File | undefined) {
    if (!file) return;
    const allowed = kind === "picture" ? ["image/jpeg", "image/png", "image/webp"] : ["video/mp4", "video/quicktime"];
    if (!allowed.includes(file.type)) return setProblem(kind === "picture" ? "Use a JPG, PNG or WebP picture." : "Use an MP4 or MOV video.");
    if (file.size > MAX_FILE) return setProblem("Use a file under 100 MB.");
    setProblem(undefined);
    onChange(URL.createObjectURL(file));
  }
  return (
    <Field label={label} help={help} error={problem ?? error}>
      {(props) => (
        <div className="file-pick">
          <label className="button second">
            <Icon size={18} strokeWidth={1.75} aria-hidden />{value ? `Change ${kind}` : `Choose a ${kind}`}
            <input {...props} aria-label={value ? `Change ${kind}` : `Choose a ${kind}`} className="sr-only" name={kind} type="file" accept={kind === "picture" ? ".jpg,.jpeg,.png,.webp" : ".mp4,.mov"} onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
          {value && <><span className="added"><Check size={16} aria-hidden />Added</span><button type="button" className="link" onClick={() => onChange(null)}>Remove<span className="sr-only"> {kind}</span></button></>}
        </div>
      )}
    </Field>
  );
}

const count = (value: string, max: number) => `${value.trim().length} of ${max} characters`;

function AdStep({ draft, errors, set, media, setMedia }: StepProps & { media: Media; setMedia: (change: Partial<Media>) => void }) {
  const tiktok = hasPlatform(draft, "tiktok");
  const social = tiktok || hasPlatform(draft, "meta");
  const google = hasPlatform(draft, "google");
  const pair = (values: [string, string], i: number, value: string): [string, string] => (i === 0 ? [value, values[1]] : [values[0], value]);
  return (
    <>
      {social && (
        <div className="pair">
          {hasPlatform(draft, "meta") && <FilePick kind="picture" value={media.picture} error={errors.picture} help="For Facebook and Instagram. Square works best." onChange={(picture) => setMedia({ picture })} />}
          <FilePick kind="video" value={media.video} error={errors.video} help={tiktok ? "TikTok needs one. Film with the phone upright." : "You can use this instead of a picture."} onChange={(video) => setMedia({ video })} />
        </div>
      )}
      {social && (
        <Field label="What your ad says" error={errors.text} help={count(draft.text, tiktok ? LIMITS.tiktokText : LIMITS.text)}>
          {(props) => <textarea {...props} name="text" rows={4} maxLength={LIMITS.text} value={draft.text} onChange={(event) => set({ text: event.target.value })} />}
        </Field>
      )}
      <Field label="Headline" error={errors.headline} help={count(draft.headline, LIMITS.headline)}>
        {(props) => <input {...props} name="headline" maxLength={LIMITS.headline} value={draft.headline} onChange={(event) => set({ headline: event.target.value })} />}
      </Field>
      {draft.goal === "messages" && (
        <Field label="WhatsApp number" error={errors.phone} help="People who tap the ad write to this number.">
          {(props) => <input {...props} name="phone" type="tel" autoComplete="tel" maxLength={20} value={draft.phone} onChange={(event) => set({ phone: event.target.value })} />}
        </Field>
      )}
      {needsWebsite(draft) && (
        <Field label="Web address" error={errors.website} help={draft.goal === "messages" ? "Your Google ad opens this page." : "People who tap the ad open this page."}>
          {(props) => <input {...props} name="website" type="url" autoComplete="url" maxLength={300} value={draft.website} onChange={(event) => set({ website: event.target.value })} />}
        </Field>
      )}
      {google && (
        <div className="ad-extra">
          <h3>Words for Google Search</h3>
          <p className="muted">Google adds these to your headline and picks what suits each search.</p>
          {draft.searchHeadlines.map((value, i) => (
            <Field key={i} label={`Extra headline ${i + 1}`} error={errors[`searchHeadline${i}`]} help={count(value, LIMITS.headline)}>
              {(props) => <input {...props} name={`searchHeadline${i}`} maxLength={LIMITS.headline} value={value} onChange={(event) => set({ searchHeadlines: pair(draft.searchHeadlines, i, event.target.value) })} />}
            </Field>
          ))}
          {draft.searchDescriptions.map((value, i) => (
            <Field key={i} label={`Description ${i + 1}`} error={errors[`searchDescription${i}`]} help={count(value, LIMITS.description)}>
              {(props) => <textarea {...props} rows={2} name={`searchDescription${i}`} maxLength={LIMITS.description} value={value} onChange={(event) => set({ searchDescriptions: pair(draft.searchDescriptions, i, event.target.value) })} />}
            </Field>
          ))}
        </div>
      )}
    </>
  );
}

const ageName = (age: number) => (age === 65 ? "65 and over" : String(age));

function AudienceStep({ draft, errors, set }: StepProps) {
  return (
    <>
      {draft.restricted && <Notice kind="warning" title="Extra rules apply">For housing, jobs, loans, insurance or politics, a platform may not let you choose age, gender or a small area.</Notice>}
      <Group name="counties" label="Where they live">
        <label className="option"><input type="radio" name="place" checked={draft.everywhere} onChange={() => set({ everywhere: true })} /><span><strong>All of Kenya</strong></span></label>
        <label className="option"><input type="radio" name="place" checked={!draft.everywhere} onChange={() => set({ everywhere: false })} /><span><strong>Only some counties</strong></span></label>
      </Group>
      {!draft.everywhere && (
        <div className="stack">
          <Field label="Add a county" error={errors.counties}>
            {(props) => (
              <select {...props} name="counties" value="" onChange={(event) => set({ counties: [...draft.counties, event.target.value] })}>
                <option value="" disabled>Choose a county</option>
                {COUNTIES.filter((name) => !draft.counties.includes(name)).map((name) => <option key={name}>{name}</option>)}
              </select>
            )}
          </Field>
          {draft.counties.length > 0 && (
            <ul className="chips" aria-label="Chosen counties">
              {draft.counties.map((name) => <li key={name}>{name}<button type="button" aria-label={`Remove ${name}`} onClick={() => set({ counties: draft.counties.filter((item) => item !== name) })}><X size={16} aria-hidden /></button></li>)}
            </ul>
          )}
        </div>
      )}
      <div className="trio">
        <Field label="Youngest">{(props) => <select {...props} name="ageFrom" value={draft.ageFrom} onChange={(event) => set({ ageFrom: Number(event.target.value) })}>{AGES.slice(0, -1).map((age) => <option key={age} value={age}>{age}</option>)}</select>}</Field>
        <Field label="Oldest" error={errors.ageTo}>{(props) => <select {...props} name="ageTo" value={draft.ageTo} onChange={(event) => set({ ageTo: Number(event.target.value) })}>{AGES.slice(1).map((age) => <option key={age} value={age}>{ageName(age)}</option>)}</select>}</Field>
        <Field label="Gender">{(props) => <select {...props} name="gender" value={draft.gender} onChange={(event) => set({ gender: event.target.value as AdDraft["gender"] })}><option value="all">Everyone</option><option value="women">Women</option><option value="men">Men</option></select>}</Field>
      </div>
      {hasPlatform(draft, "google") && (
        <Field label="What people search for" error={errors.searchWords} help="For Google Search. Put a comma between each one.">
          {(props) => <textarea {...props} name="searchWords" rows={3} maxLength={1000} value={draft.searchWords} onChange={(event) => set({ searchWords: event.target.value })} />}
        </Field>
      )}
    </>
  );
}

function BudgetStep({ draft, errors, set, today }: StepProps & { today: string }) {
  const { parts, days, daily, total } = adCost(draft);
  return (
    <>
      <Field label="Total to spend, in KES" error={errors.total} help={total > 0 && days > 0 ? `About ${money(daily)} a day for ${plural(days, "day")}` : "For the whole ad, on every platform together."}>
        {(props) => <input {...props} className="ad-total" name="total" inputMode="numeric" autoComplete="off" maxLength={12} value={draft.total} onChange={(event) => set({ total: event.target.value })} />}
      </Field>
      {parts.length > 1 && (
        <fieldset className="ad-share">
          <legend>How to share it</legend>
          <p className="muted">Change one amount and the rest adjusts to fit your total.</p>
          <Split parts={parts} />
          <ul>
            {parts.map((part) => (
              <li key={part.id}>
                <label htmlFor={`share-${part.id}`}><i className={part.id} aria-hidden="true" />{part.name}</label>
                <input
                  id={`share-${part.id}`} name={part.id} inputMode="numeric" autoComplete="off" maxLength={12} disabled={total === 0}
                  aria-invalid={errors[part.id] ? true : undefined} aria-describedby={`share-${part.id}-note`}
                  value={part.typed ?? (total > 0 ? number(part.amount) : "")} onChange={(event) => set({ own: shareOwn(draft, part.id, event.target.value) })}
                />
                <p id={`share-${part.id}-note`} className={errors[part.id] ? "field-error" : "muted small"} role={errors[part.id] ? "alert" : undefined}>
                  {errors[part.id] ?? (total > 0 && days > 0 ? `About ${money(part.amount / days)} a day` : "")}
                </p>
              </li>
            ))}
          </ul>
          {draft.own.length > 0 && <button type="button" className="link" onClick={() => set({ own: [] })}>Share it evenly</button>}
        </fieldset>
      )}
      <div className="pair">
        <Field label="First day" error={errors.start}>{(props) => <input {...props} name="start" type="date" min={today} value={draft.start} onChange={(event) => set({ start: event.target.value })} />}</Field>
        <Field label="Last day" error={errors.end}>{(props) => <input {...props} name="end" type="date" min={draft.start || today} value={draft.end} onChange={(event) => set({ end: event.target.value })} />}</Field>
      </div>
      <Group name="hours" label="When it shows" error={errors.hours}>
        {HOURS.map((item) => (
          <label className="option" key={item.id}>
            <input type="radio" name="hours" checked={draft.hours === item.id} onChange={() => set({ hours: item.id })} />
            <span><strong>{item.name}</strong>{item.help}</span>
          </label>
        ))}
      </Group>
      <p className="muted small">You pay each platform directly. A platform may spend a little more on one day and less on another, may add tax, and sets its own smallest daily amount.</p>
    </>
  );
}

type Parts = ReturnType<typeof adCost>["parts"];

function Split({ parts }: { parts: Parts }) {
  return <div className="ad-split" aria-hidden="true">{parts.map((part) => part.amount > 0 && <i key={part.id} className={part.id} style={{ flexGrow: part.amount }} />)}</div>;
}

/** The same idea as the overview: the money, and where it goes. */
function Cost({ draft }: { draft: AdDraft }) {
  const { parts, daily, days, total } = adCost(draft);
  return (
    <div className="ad-cost">
      <p><span>Total to spend</span><strong>{money(total)}</strong><span>About {money(daily)} a day for {plural(days, "day")}</span></p>
      <Split parts={parts} />
      <ul>{parts.map((part) => <li key={part.id}><i className={part.id} aria-hidden="true" />{part.name}<strong>{money(part.amount)}</strong></li>)}</ul>
    </div>
  );
}

function CheckStep({ draft, errors, set, media, business, onEdit }: StepProps & { media: Media; business: string; onEdit: (step: number) => void }) {
  const names = PLATFORMS.filter((item) => hasPlatform(draft, item.id)).map((item) => item.name);
  const who = draft.gender === "all" ? "Everyone" : draft.gender === "women" ? "Women" : "Men";
  const rows: [string, ReactNode, number][] = [
    ["Goal", GOALS.find((goal) => goal.id === draft.goal)?.name, 0],
    ["Shown on", names.join(", "), 0],
    ["Opens", [draft.goal === "messages" && `WhatsApp ${draft.phone.trim()}`, needsWebsite(draft) && shownWebsite(draft.website)].filter(Boolean).join(", "), 1],
    ["Audience", `${who} aged ${draft.ageFrom} ${draft.ageTo === 65 ? "and over" : `to ${draft.ageTo}`}, in ${draft.everywhere ? "all of Kenya" : draft.counties.join(", ")}`, 2],
    ["Dates", `${formatDate(draft.start)} to ${formatDate(draft.end)}`, 3],
    ["Times", HOURS.find((item) => item.id === draft.hours)!.name, 3],
  ];
  return (
    <>
      <Field label="Name of this ad" error={errors.name} help="For finding it in Campaigns and Reports. People who see the ad do not see this.">
        {(props) => <input {...props} name="name" maxLength={LIMITS.name} value={adName(draft)} onChange={(event) => set({ name: event.target.value })} />}
      </Field>
      <div className="ad-one"><LivePreview draft={draft} media={media} business={business} /></div>
      <AllPreviews draft={draft} media={media} business={business} />
      <div className="ad-review">
        <dl>
          {rows.map(([label, value, step]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd><button type="button" className="link" onClick={() => onEdit(step)}>Change<span className="sr-only"> {label.toLowerCase()}</span></button></div>
          ))}
        </dl>
        <Cost draft={draft} />
      </div>
    </>
  );
}

const NEXT = [
  ["You connect your ad accounts", "Once for each platform. You sign in with them, so we never see your password."],
  ["We send your ad", "Only after you approve the total."],
  ["Each platform checks it", "They can approve it or ask for a change. We show you their answer here."],
  ["Your ad runs", "Pause it or change the budget whenever you like."],
  ["Results arrive", "See what each platform cost and brought in, side by side in your overview."],
];

function Finished({ title, onRestart }: { title: React.RefObject<HTMLHeadingElement | null>; onRestart: () => void }) {
  return (
    <>
      <PageHead title="Create an ad" />
      <section className="card ad-card">
        <h2 ref={title} tabIndex={-1}>Your ad is ready. Here is what would happen next.</h2>
        <p className="muted">This is a preview, so nothing was posted and no money was spent. We are working on the connections to each platform.</p>
        <ol className="ad-next">{NEXT.map(([name, text]) => <li key={name}><strong>{name}</strong><p>{text}</p></li>)}</ol>
        <div className="ad-actions">
          <button className="button second large" type="button" onClick={onRestart}>Start another ad</button>
          <Link className="button main large" href="/overview">Go to overview</Link>
        </div>
      </section>
    </>
  );
}
