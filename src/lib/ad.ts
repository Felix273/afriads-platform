import { addDays, daysBetween, formatDate } from "./dates";

export const PLATFORMS = [
  { id: "meta", name: "Facebook and Instagram", help: "Pictures and videos in people’s feeds." },
  { id: "tiktok", name: "TikTok", help: "Short, upright videos." },
  { id: "google", name: "Google Search", help: "Words shown to people who are searching. No picture." },
] as const;
export type PlatformId = (typeof PLATFORMS)[number]["id"];

export const GOALS = [
  { id: "messages", name: "Get messages on WhatsApp", help: "People tap the ad and start a chat with you." },
  { id: "visits", name: "Get visits to my website", help: "People tap the ad and open a page you choose." },
  { id: "known", name: "Help more people know my business", help: "Show the ad to as many of the right people as possible." },
] as const;
export type GoalId = (typeof GOALS)[number]["id"];

/** When the ad shows, in Kenyan time. Each platform's own rules are checked before anything is sent. */
export const HOURS = [
  { id: "all", name: "All day", help: "Each platform picks the moments." },
  { id: "business", name: "Business hours", help: "Monday to Friday, 8am to 6pm. Good when someone needs to answer." },
  { id: "evenings", name: "Evenings and weekends", help: "Monday to Friday, 6pm to 10pm, and all of Saturday and Sunday." },
] as const;
export type HoursId = (typeof HOURS)[number]["id"];

/** What a person fills in. Amounts stay as typed text until they are checked. */
export type AdDraft = {
  goal: GoalId | null;
  platforms: PlatformId[];
  /** Housing, jobs, credit, and politics have extra rules on every platform. */
  restricted: boolean;
  text: string; headline: string; phone: string; website: string;
  searchHeadlines: [string, string]; searchDescriptions: [string, string]; searchWords: string;
  /** Empty means all of Kenya. */
  counties: string[]; everywhere: boolean;
  ageFrom: number; ageTo: number; gender: "all" | "women" | "men";
  total: string;
  /** Amounts someone set themselves, oldest first. The other platforms share what is left. */
  own: [PlatformId, string][];
  start: string; end: string; hours: HoursId;
  /** Null until someone changes the suggested name. */
  name: string | null;
};
export type Media = { picture: string | null; video: string | null };
export type AdErrors = Record<string, string>;

export const LIMITS = { text: 500, tiktokText: 100, headline: 30, description: 90, name: 60 };
export const AGES = [18, 25, 35, 45, 55, 65];

export const emptyDraft = (today: string): AdDraft => ({
  goal: null, platforms: ["meta"], restricted: false, text: "", headline: "", phone: "", website: "",
  searchHeadlines: ["", ""], searchDescriptions: ["", ""], searchWords: "",
  counties: [], everywhere: true, ageFrom: 18, ageTo: 65, gender: "all",
  total: "", own: [], start: addDays(today, 1), end: addDays(today, 7), hours: "all", name: null,
});

export const sampleDraft = (today: string): AdDraft => ({
  ...emptyDraft(today), goal: "messages", platforms: ["meta", "tiktok", "google"],
  text: "Fresh cupcakes, baked this morning. Order by noon and we deliver in Nairobi today.",
  headline: "Cupcakes delivered today", phone: "0712 345 678", website: "example.co.ke",
  searchHeadlines: ["Order cupcakes in Nairobi", "Baked fresh every morning"],
  searchDescriptions: ["Order by noon and we deliver in Nairobi the same day.", "Boxes of six or twelve. Pick your flavours and send us a message."],
  searchWords: "cupcakes nairobi, birthday cakes, cake delivery",
  counties: ["Nairobi", "Kiambu"], everywhere: false, ageTo: 55,
  total: "42,000", own: [["meta", "21,000"], ["tiktok", "14,000"]], end: addDays(today, 14),
});

/** Opens a saved draft. Drafts from before the single total held an amount a day for each platform. */
export function openDraft(saved: AdDraft & { daily?: Record<PlatformId, string> }, today: string): AdDraft {
  const { daily, ...draft } = { ...emptyDraft(today), ...saved };
  if (!daily) return draft;
  const own = draft.platforms.map((id): [PlatformId, string] => [id, String((amount(daily[id]) ?? 0) * daysOf(draft))]);
  const total = own.reduce((sum, [, value]) => sum + Number(value), 0);
  return { ...draft, total: total > 0 ? String(total) : "", own: total > 0 ? own.slice(0, -1) : [] };
}

/** Easy to recognise later in Campaigns and Reports. */
export const suggestedName = (draft: AdDraft) => [draft.headline.trim(), draft.start && formatDate(draft.start).replace(/^\d+ /, "")].filter(Boolean).join(", ");
export const adName = (draft: AdDraft) => draft.name ?? suggestedName(draft);

export const needsWebsite = (draft: AdDraft) => draft.goal !== "messages" || draft.platforms.includes("google");
export const hasPlatform = (draft: AdDraft, id: PlatformId) => draft.platforms.includes(id);
export const shownWebsite = (value: string) => value.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");

const PHONE = /^(\+?254|0)[17]\d{8}$/;
const WEBSITE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i;
/** Accepts 42000, 42,000 and 42 000. */
const amount = (value: string) => (/^\d+$|^\d{1,3}([, ]\d{3})+$/.test(value.trim()) ? Number(value.replace(/[, ]/g, "")) : null);
const daysOf = (draft: AdDraft) => (draft.start && draft.end ? Math.max(0, daysBetween(draft.start, draft.end)) : 0);

/** The money: one total, shared between the chosen platforms. */
export function adCost(draft: AdDraft) {
  const total = amount(draft.total) ?? 0;
  const days = daysOf(draft);
  const chosen = PLATFORMS.filter((item) => hasPlatform(draft, item.id));
  // With one platform there is nothing to share.
  const own = new Map(chosen.length > 1 ? draft.own.filter(([id]) => hasPlatform(draft, id)) : []);
  // Someone may have left out a platform since, so at least one always takes the rest.
  if (own.size === chosen.length) own.delete([...own.keys()][0]);
  const taken = [...own.values()].reduce((sum, value) => sum + (amount(value) ?? 0), 0);
  const left = Math.max(0, total - taken);
  const sharing = chosen.length - own.size;
  let given = 0;
  const parts = chosen.map((item) => {
    const typed = own.get(item.id);
    if (typed !== undefined) return { ...item, typed, amount: amount(typed) ?? 0 };
    given += 1;
    return { ...item, typed: null, amount: Math.floor(left / sharing) + (given <= left % sharing ? 1 : 0) };
  });
  return { parts, total, days, daily: days > 0 ? total / days : 0, lastTyped: [...own.keys()].at(-1) ?? null };
}

/** Sets one platform's amount. The one changed longest ago goes back to sharing the rest, so it always adds up. */
export function shareOwn(draft: AdDraft, id: PlatformId, value: string): AdDraft["own"] {
  const own = draft.own.filter(([other]) => other !== id && hasPlatform(draft, other));
  return [...own, [id, value] as [PlatformId, string]].slice(-(draft.platforms.length - 1));
}

function hasWeekday(start: string, end: string) {
  for (let i = 0, day = start; i < 7 && day <= end; i++, day = addDays(day, 1)) if (new Date(`${day}T00:00:00Z`).getUTCDay() % 6 !== 0) return true;
  return false;
}

export const STEPS = ["Goal", "Your ad", "Audience", "Budget", "Check"] as const;

/** The problems in one step, by field name and in the order the fields appear. */
export function checkStep(step: number, draft: AdDraft, media: Media, today: string): AdErrors {
  const errors: AdErrors = {};
  const google = hasPlatform(draft, "google");
  const social = hasPlatform(draft, "meta") || hasPlatform(draft, "tiktok");
  if (step === 0) {
    if (!draft.goal) errors.goal = "Choose what you want the ad to do.";
    if (draft.platforms.length === 0) errors.platforms = "Choose at least one place.";
  }
  if (step === 1) {
    if (hasPlatform(draft, "meta") && !media.picture && !media.video) errors.picture = "Add a picture or a video.";
    if (hasPlatform(draft, "tiktok") && !media.video) errors.video = "TikTok needs a video. Add one, or go back and leave TikTok out.";
    if (social) {
      if (!draft.text.trim()) errors.text = "Write what your ad says.";
      else if (hasPlatform(draft, "tiktok") && draft.text.trim().length > LIMITS.tiktokText) errors.text = `Use ${LIMITS.tiktokText} characters or fewer, so it fits on TikTok.`;
    }
    if (!draft.headline.trim()) errors.headline = "Add a headline.";
    if (draft.goal === "messages" && !PHONE.test(draft.phone.replace(/[\s()-]/g, ""))) errors.phone = "Enter a Kenyan phone number, like 0712 345 678.";
    if (needsWebsite(draft) && !WEBSITE.test(draft.website.trim())) errors.website = "Enter a web address, like yourbusiness.co.ke.";
    if (google) {
      draft.searchHeadlines.forEach((value, i) => { if (!value.trim()) errors[`searchHeadline${i}`] = "Add this headline."; });
      draft.searchDescriptions.forEach((value, i) => { if (!value.trim()) errors[`searchDescription${i}`] = "Add this description."; });
    }
  }
  if (step === 2) {
    if (!draft.everywhere && draft.counties.length === 0) errors.counties = "Add at least one county, or choose all of Kenya.";
    if (draft.ageFrom >= draft.ageTo) errors.ageTo = "Choose an age above the youngest.";
    if (google && !draft.searchWords.trim()) errors.searchWords = "Add at least one search, like “cake delivery”.";
  }
  if (step === 3) {
    const { parts, lastTyped } = adCost(draft);
    if (!amount(draft.total)) errors.total = "Enter a whole amount in shillings, above 0.";
    if (!draft.start || draft.start < today) errors.start = "Choose today or a later date.";
    if (!draft.end || draft.end < draft.start) errors.end = "Choose a date on or after the start.";
    if (!errors.total) {
      const wrong = parts.filter((part) => part.typed !== null && !amount(part.typed));
      for (const part of wrong) errors[part.id] = "Enter a whole amount in shillings, above 0.";
      if (wrong.length === 0 && parts.some((part) => part.amount === 0)) {
        if (lastTyped) errors[lastTyped] = "This leaves nothing for another platform. Use a smaller amount, or raise the total.";
        else errors.total = "Raise the total, so every platform gets some.";
      }
    }
    if (draft.hours === "business" && !errors.start && !errors.end && !hasWeekday(draft.start, draft.end)) errors.hours = "These dates fall on a weekend, so the ad would not show. Choose other times or dates.";
  }
  if (step === 4 && !adName(draft).trim()) errors.name = "Give this ad a name.";
  return errors;
}

export const COUNTIES = ["Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang’a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"];
