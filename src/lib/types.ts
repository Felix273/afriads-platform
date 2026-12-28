import type { AdDraft } from "./ad";

/** One campaign's results for one stretch of time. Daily exports have start === end. */
export type ResultRow = {
  campaign: string;
  channel: string;
  /** ISO dates, YYYY-MM-DD, both inclusive. */
  start: string;
  end: string;
  spend: number;
  clicks: number;
  /** null means the source never reported sales, which is different from zero sales. */
  sales: number | null;
  status: string | null;
};

/** Sales a person typed in, for campaigns whose source does not track them. */
export type EnteredSale = { id: string; campaign: string; date: string; count: number };

export type Period = "7" | "28" | "all";

export type Workspace = {
  version: 1;
  businessName: string;
  source: "sample" | "file" | null;
  fileName: string | null;
  rows: ResultRow[];
  enteredSales: EnteredSale[];
  /** Pictures people added for the billboard, by campaign, as small data addresses. */
  pictures?: Record<string, string>;
  /** The ad being written. Pictures and videos are not kept. */
  draft?: AdDraft;
};
