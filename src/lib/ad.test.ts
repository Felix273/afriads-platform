import { expect, it } from "vitest";
import { adCost, checkStep, COUNTIES, emptyDraft, sampleDraft, STEPS } from "./ad";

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

it("adds up the cost for chosen platforms only, counting both the first and last day", () => {
  const draft = { ...sampleDraft(today), platforms: ["meta" as const, "google" as const], start: "2027-01-01", end: "2027-01-07" };
  expect(adCost(draft)).toMatchObject({ daily: 2000, days: 7, total: 14000 });
});

it("refuses bad amounts, dates, numbers and addresses", () => {
  const draft = { ...sampleDraft(today), daily: { meta: "1.5", tiktok: "-4", google: "0" }, start: "2026-12-25", end: "2026-12-24", phone: "123", website: "not a site" };
  expect(Object.keys(checkStep(3, draft, media, today))).toEqual(["meta", "tiktok", "google", "start", "end"]);
  expect(Object.keys(checkStep(1, draft, media, today))).toEqual(["phone", "website"]);
  expect(Object.keys(checkStep(0, { ...emptyDraft(today), platforms: [] }, media, today))).toEqual(["goal", "platforms"]);
});
