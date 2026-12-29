import { expect, it } from "vitest";
import { adCost, adName, checkStep, COUNTIES, emptyDraft, openDraft, sampleDraft, shareOwn, STEPS, type AdDraft } from "./ad";

const today = "2026-12-26";
const media = { picture: "a", video: "b" };

it("accepts the sample ad at every step", () => {
  STEPS.forEach((_, step) => expect(checkStep(step, sampleDraft(today), media, today)).toEqual({}));
  expect(new Set(COUNTIES).size).toBe(47);
});

it("asks only for what the chosen platforms need", () => {
  const draft = { ...sampleDraft(today), platforms: ["google" as const], text: "" };
  expect(checkStep(1, draft, { picture: null, video: null }, today)).toEqual({});
  expect(checkStep(1, { ...draft, platforms: ["meta"], text: "Hi", website: "" }, { picture: "a", video: null }, today)).toEqual({});
  expect(Object.keys(checkStep(1, sampleDraft(today), { picture: "a", video: null }, today))).toEqual(["video"]);
});

const amounts = (draft: AdDraft) => adCost(draft).parts.map((part) => part.amount);

it("shares one total, and always adds up to it", () => {
  const draft = { ...sampleDraft(today), total: "10,000", own: [], start: "2027-01-01", end: "2027-01-07" };
  expect(amounts(draft)).toEqual([3334, 3333, 3333]);
  expect(adCost(draft)).toMatchObject({ total: 10000, days: 7 });
  const one = { ...draft, own: shareOwn(draft, "meta", "5000") };
  expect(amounts(one)).toEqual([5000, 2500, 2500]);
  const two = { ...one, own: shareOwn(one, "google", "1000") };
  expect(amounts(two)).toEqual([5000, 4000, 1000]);
  // A third change lets go of the oldest one.
  expect(amounts({ ...two, own: shareOwn(two, "tiktok", "2000") })).toEqual([7000, 2000, 1000]);
  // Leaving platforms out keeps the total.
  expect(amounts({ ...two, platforms: ["meta", "google"] })).toEqual([9000, 1000]);
  expect(amounts({ ...two, platforms: ["google"] })).toEqual([10000]);
});

it("refuses a share that is empty or more than the total", () => {
  const draft = { ...sampleDraft(today), total: "1000", own: [["meta", "1500"]] as AdDraft["own"] };
  expect(Object.keys(checkStep(3, draft, media, today))).toEqual(["meta"]);
  expect(Object.keys(checkStep(3, { ...draft, total: "2", own: [] }, media, today))).toEqual(["total"]);
  expect(Object.keys(checkStep(3, { ...draft, own: [["meta", ""]] }, media, today))).toEqual(["meta"]);
});

it("refuses business hours on a weekend", () => {
  const draft = { ...sampleDraft(today), hours: "business" as const, start: "2027-01-02", end: "2027-01-03" };
  expect(Object.keys(checkStep(3, draft, media, today))).toEqual(["hours"]);
  expect(checkStep(3, { ...draft, end: "2027-01-04" }, media, today)).toEqual({});
});

it("suggests a name, and keeps the one someone types", () => {
  const draft = { ...sampleDraft(today), start: "2027-01-02" };
  expect(adName(draft)).toBe("Cupcakes delivered today, January 2027");
  expect(adName({ ...draft, name: "Mine" })).toBe("Mine");
  expect(Object.keys(checkStep(4, { ...draft, name: " " }, media, today))).toEqual(["name"]);
});

it("opens a draft saved with daily amounts", () => {
  const { total: _t, own: _o, hours: _h, name: _n, ...old } = { ...sampleDraft(today), start: "2027-01-01", end: "2027-01-10" };
  const draft = openDraft({ ...old, daily: { meta: "1500", tiktok: "1000", google: "500" } } as unknown as AdDraft, today);
  expect(amounts(draft)).toEqual([15000, 10000, 5000]);
  expect(draft).toMatchObject({ total: "30000", hours: "all", name: null });
  expect(draft).not.toHaveProperty("daily");
});

it("refuses bad amounts, dates, numbers and addresses", () => {
  const draft = { ...sampleDraft(today), total: "1.5", start: "2026-12-25", end: "2026-12-24", phone: "123", website: "not a site" };
  expect(Object.keys(checkStep(3, draft, media, today))).toEqual(["total", "start", "end"]);
  expect(Object.keys(checkStep(1, draft, media, today))).toEqual(["phone", "website"]);
  expect(Object.keys(checkStep(0, { ...emptyDraft(today), platforms: [] }, media, today))).toEqual(["goal", "platforms"]);
});
