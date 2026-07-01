import type {
  ProfileDiscoveryCategory,
  ProfileDiscoverySummary,
  WebSearchResult,
  WebSearchSummary
} from "@/types/report";
import { getEmailLocalPart } from "@/utils/validators";
import { searchPublicQuery } from "@/lib/services/searchService";

export interface PublicIdentityHints {
  names?: Array<string | undefined>;
  usernames?: Array<string | undefined>;
  organization?: string;
}

function cleanSearchTerm(value?: string): string | null {
  const cleaned = (value ?? "")
    .replace(/[^\p{L}\p{N}\s._-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length < 3) {
    return null;
  }

  return cleaned;
}

function uniqueTerms(values: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const terms: string[] = [];

  for (const value of values) {
    const cleaned = cleanSearchTerm(value);
    const key = cleaned?.toLowerCase();

    if (!cleaned || !key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    terms.push(cleaned);
  }

  return terms.slice(0, 6);
}

function quotedOrTerms(terms: string[]): string {
  return terms.map((term) => `"${term}"`).join(" OR ");
}

function isLinkedInProfile(result: WebSearchResult): boolean {
  try {
    const url = new URL(result.url);
    return (
      url.hostname.endsWith("linkedin.com") &&
      (url.pathname.startsWith("/in/") || url.pathname.startsWith("/pub/"))
    );
  } catch {
    return false;
  }
}

function summaryFromResults(base: WebSearchSummary, results: WebSearchResult[]): WebSearchSummary {
  return {
    ...base,
    state: results.length > 0 ? "found" : base.state === "unavailable" ? "unavailable" : "not_found",
    results
  };
}

export async function discoverLinkedInProfiles(
  email: string,
  hints: PublicIdentityHints = {}
): Promise<WebSearchSummary> {
  const localPart = getEmailLocalPart(email);
  const spacedLocalPart = localPart.replace(/[._-]+/g, " ");
  const terms = uniqueTerms([
    email,
    localPart,
    spacedLocalPart,
    ...(hints.names ?? []),
    ...(hints.usernames ?? []),
    hints.organization
  ]);
  const query = `site:linkedin.com/in (${quotedOrTerms(terms)})`;
  const summary = await searchPublicQuery(query, { limit: 6 });
  const results = summary.results.filter(isLinkedInProfile);

  return summaryFromResults(summary, results);
}

export async function discoverMorePublicProfiles(
  email: string,
  domain: string,
  hints: PublicIdentityHints = {}
): Promise<ProfileDiscoverySummary> {
  const localPart = getEmailLocalPart(email);
  const spacedLocalPart = localPart.replace(/[._-]+/g, " ");
  const identityTerms = quotedOrTerms(
    uniqueTerms([email, localPart, spacedLocalPart, ...(hints.names ?? []), ...(hints.usernames ?? [])])
  );
  const queries: Array<Omit<ProfileDiscoveryCategory, "results">> = [
    {
      key: "professional",
      label: "Professional pages",
      query: `(${identityTerms}) (speaker OR author OR team OR profile OR bio)`
    },
    {
      key: "social",
      label: "Public social handles",
      query: `(${identityTerms}) (github OR twitter OR x.com OR mastodon OR instagram OR medium OR linkedin)`
    },
    {
      key: "documents",
      label: "Documents and publications",
      query: `(${identityTerms}) (pdf OR slides OR publication OR conference OR documentation)`
    }
  ];

  const responses = await Promise.all(queries.map((item) => searchPublicQuery(item.query, { limit: 5 })));
  const categories = queries.map<ProfileDiscoveryCategory>((item, index) => ({
    ...item,
    results: responses[index]?.results.filter((result) => {
      try {
        const url = new URL(result.url);
        return !url.hostname.includes(domain) || result.url.toLowerCase().includes(email);
      } catch {
        return false;
      }
    }) ?? []
  }));

  const firstUnavailable = responses.find((response) => response.state === "unavailable");
  const totalResults = categories.reduce((total, category) => total + category.results.length, 0);

  return {
    state: totalResults > 0 ? "found" : firstUnavailable ? "unavailable" : "not_found",
    provider: responses[0]?.provider ?? "none",
    categories,
    error: firstUnavailable?.error
  };
}
