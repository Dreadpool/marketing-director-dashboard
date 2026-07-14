import { afterEach, describe, expect, it, vi } from "vitest";

const { sheetsGet } = vi.hoisted(() => ({
  sheetsGet: vi.fn(),
}));

vi.mock("googleapis", () => ({
  google: {
    auth: {
      GoogleAuth: vi.fn(),
    },
    searchconsole: vi.fn(),
    sheets: vi.fn(() => ({
      spreadsheets: {
        values: {
          get: sheetsGet,
        },
      },
    })),
  },
}));

import { fetchSeoRanking } from "@/lib/workflows/executors/fetch-seo-ranking";

const HEADERS_BY_RANGE: Record<string, string[]> = {
  "'Salt Lake Express'": [
    "Keywords",
    "April 1st",
    "May 1st",
    "June 1st",
    "July 1st",
    "August 1st",
    "Sep 1st",
    "Oct 1st",
    "Nov 1st",
    "Dec 1st",
    "Jan 1st",
    "Feb 1st",
    "Mar 1st",
    "Apr 1st",
    "May 1st",
    "June 1st",
    "July 1st",
  ],
  "'SLE Charters'": [
    "Keywords",
    "August 20th",
    "Sep 20th",
    "Oct 20th",
    "Nov 20th",
    "Dec 20th",
    "Jan 20th",
    "Feb 20th",
    "Mar 20th",
    "Apr 20th",
    "May 20th",
    "Jun 20th",
  ],
  "'Northwestern Stage Lines'": [
    "Keywords",
    "February 1st",
    "March 1st",
    "April 1st",
    "May 1st",
    "June 1st",
    "July 1st",
  ],
};

afterEach(() => {
  sheetsGet.mockReset();
  vi.unstubAllEnvs();
});

describe("SEO ranking month labels", () => {
  it("uses each site's real tracking start year and preserves year rollover", async () => {
    vi.stubEnv("GSC_SITE_URLS", "");
    sheetsGet.mockImplementation(async ({ range }: { range: string }) => {
      const headers = HEADERS_BY_RANGE[range];
      if (!headers) throw new Error(`Unexpected Sheet range: ${range}`);

      return {
        data: {
          values: [
            headers,
            ["example keyword", ...headers.slice(1).map(() => "1")],
          ],
        },
      };
    });

    const result = await fetchSeoRanking({ year: 2026, month: 7 });
    const monthsBySite = Object.fromEntries(
      result.sites.map((site) => [site.site_key, site.months]),
    );

    expect(monthsBySite).toEqual({
      sle: [
        "Apr 2025",
        "May 2025",
        "Jun 2025",
        "Jul 2025",
        "Aug 2025",
        "Sep 2025",
        "Oct 2025",
        "Nov 2025",
        "Dec 2025",
        "Jan 2026",
        "Feb 2026",
        "Mar 2026",
        "Apr 2026",
        "May 2026",
        "Jun 2026",
        "Jul 2026",
      ],
      charters: [
        "Aug 2025",
        "Sep 2025",
        "Oct 2025",
        "Nov 2025",
        "Dec 2025",
        "Jan 2026",
        "Feb 2026",
        "Mar 2026",
        "Apr 2026",
        "May 2026",
        "Jun 2026",
      ],
      nwsl: [
        "Feb 2026",
        "Mar 2026",
        "Apr 2026",
        "May 2026",
        "Jun 2026",
        "Jul 2026",
      ],
    });
  });
});
