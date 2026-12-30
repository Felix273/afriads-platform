/** What AfriAds charges each month, in Kenyan shillings. These are proposals from the business blueprint, not final prices.
    Only list something under `has` when it works today. */
export const PLANS = [
  { name: "Starter", price: 1500, from: false, who: "For one business that advertises in one place.", has: ["One business", "See what each sale cost", "Reports you can share as a PDF", "Plan an ad and preview it"], soon: ["Automatic results from one platform"] },
  { name: "Growth", price: 3500, from: false, who: "For a business that advertises in several places.", has: ["Everything in Starter"], soon: ["Every platform, side by side", "Up to five people on your team", "Follow each enquiry to a sale"] },
  { name: "Agency", price: 15000, from: true, who: "For a team that looks after many clients.", has: ["Everything in Growth", "Help setting up each client"], soon: ["A separate space for each client", "Choose who sees what"] },
] as const;

/** One strip on the money wall. Every price and budget shown there divides by it exactly. */
export const STRIP = 500;
export const BUDGET = { min: 5000, max: 100000, step: 1000, start: 30000 };
