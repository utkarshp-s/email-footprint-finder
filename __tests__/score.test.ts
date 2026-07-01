import { describe, expect, it } from "vitest";
import { calculateConfidenceScore } from "@/utils/score";
import type {
  DomainInfo,
  GitHubProfile,
  GoogleMapsSummary,
  GravatarProfile,
  WebSearchSummary
} from "@/types/report";

const domain: DomainInfo = {
  domainName: "example.com",
  website: "https://example.com",
  https: { reachable: true, statusCode: 200 },
  mxRecords: [{ exchange: "mail.example.com", priority: 10 }],
  organization: "Example Inc",
  state: "found"
};

const github: GitHubProfile = {
  state: "found",
  username: "example",
  company: "Example",
  publicRepos: 3,
  followers: 10,
  following: 1
};

const gravatar: GravatarProfile = {
  state: "found",
  hash: "a".repeat(64),
  displayName: "Example Person"
};

const web: WebSearchSummary = {
  state: "found",
  provider: "brave",
  results: [
    {
      title: "Example profile",
      url: "https://example.com/team",
      snippet: "Public team page"
    }
  ]
};

const linkedin: WebSearchSummary = {
  state: "found",
  provider: "brave",
  results: [
    {
      title: "Example Person | LinkedIn",
      url: "https://www.linkedin.com/in/example",
      snippet: "Public LinkedIn profile link"
    }
  ]
};

const googleMaps: GoogleMapsSummary = {
  state: "found",
  provider: "google_places",
  query: "Example Inc example.com",
  places: [
    {
      placeId: "place-1",
      displayName: "Example Inc",
      types: ["point_of_interest"],
      reviews: []
    }
  ]
};

describe("calculateConfidenceScore", () => {
  it("awards all configured public-signal points", () => {
    const result = calculateConfidenceScore({ domain, github, gravatar, googleMaps, linkedin, web });

    expect(result.score).toBe(100);
    expect(result.breakdown.every((item) => item.awarded)).toBe(true);
  });

  it("does not award unavailable sources", () => {
    const result = calculateConfidenceScore({
      domain: { ...domain, state: "not_found", mxRecords: [], https: { reachable: false } },
      github: { state: "not_found" },
      gravatar: { state: "not_found", hash: "b".repeat(64) },
      web: { state: "not_found", provider: "none", results: [] }
    });

    expect(result.score).toBe(0);
  });
});
