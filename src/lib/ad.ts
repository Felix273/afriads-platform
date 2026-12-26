import { addDays, daysBetween } from "./dates";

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
  daily: Record<PlatformId, string>;
  start: string; end: string;
};
export type Media = { picture: string | null; video: string | null };
export type AdErrors = Record<string, string>;

export const LIMITS = { text: 500, tiktokText: 100, headline: 30, description: 90 };
export const AGES = [18, 25, 35, 45, 55, 65];

export const emptyDraft = (today: string): AdDraft => ({
  goal: null, platforms: ["meta"], restricted: false, text: "", headline: "", phone: "", website: "",
  searchHeadlines: ["", ""], searchDescriptions: ["", ""], searchWords: "",
  counties: [], everywhere: true, ageFrom: 18, ageTo: 65, gender: "all",
  daily: { meta: "", tiktok: "", google: "" }, start: addDays(today, 1), end: addDays(today, 7),
});

export const sampleDraft = (today: string): AdDraft => ({
  ...emptyDraft(today), goal: "messages", platforms: ["meta", "tiktok", "google"],
  text: "Fresh cupcakes, baked this morning. Order by noon and we deliver in Nairobi today.",
  headline: "Cupcakes delivered today", phone: "0712 345 678", website: "example.co.ke",
  searchHeadlines: ["Order cupcakes in Nairobi", "Baked fresh every morning"],
  searchDescriptions: ["Order by noon and we deliver in Nairobi the same day.", "Boxes of six or twelve. Pick your flavours and send us a message."],
  searchWords: "cupcakes nairobi, birthday cakes, cake delivery",
  counties: ["Nairobi", "Kiambu"], everywhere: false, ageTo: 55,
  daily: { meta: "1500", tiktok: "1000", google: "500" }, end: addDays(today, 14),
});

export const needsWebsite = (draft: AdDraft) => draft.goal !== "messages" || draft.platforms.includes("google");
export const hasPlatform = (draft: AdDraft, id: PlatformId) => draft.platforms.includes(id);
export const shownWebsite = (value: string) => value.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");

const PHONE = /^(\+?254|0)[17]\d{8}$/;
const WEBSITE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i;
const amount = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value) : null);

/** The money: what each platform gets a day, and about what the whole ad costs. */
export function adCost(draft: AdDraft) {
  const parts = PLATFORMS.filter((item) => hasPlatform(draft, item.id)).map((item) => ({ ...item, daily: amount(draft.daily[item.id]) ?? 0 }));
  const daily = parts.reduce((sum, part) => sum + part.daily, 0);
  const days = draft.start && draft.end ? Math.max(0, daysBetween(draft.start, draft.end)) : 0;
  return { parts, daily, days, total: daily * days };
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
    for (const id of draft.platforms) if (!amount(draft.daily[id])) errors[id] = "Enter a whole amount in shillings, above 0.";
    if (!draft.start || draft.start < today) errors.start = "Choose today or a later date.";
    if (!draft.end || draft.end < draft.start) errors.end = "Choose a date on or after the start.";
  }
  return errors;
}

export const COUNTIES = ["Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang’a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"];
