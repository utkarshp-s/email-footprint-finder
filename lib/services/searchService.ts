import axios from "axios";
import type { WebSearchResult, WebSearchSummary } from "@/types/report";

type SearchProvider = "brave" | "serpapi" | "none";

interface SearchOptions {
  limit?: number;
}

interface BraveResponse {
  web?: {
    results?: Array<{
      title?: string;
      url?: string;
      description?: string;
      age?: string;
      page_age?: string;
    }>;
  };
}

interface SerpApiResponse {
  organic_results?: Array<{
    title?: string;
    link?: string;
    snippet?: string;
    date?: string;
  }>;
}

function configuredProvider(): SearchProvider {
  const provider = (process.env.SEARCH_PROVIDER ?? "none").toLowerCase();

  if (provider === "brave" || provider === "serpapi") {
    return provider;
  }

  return "none";
}

function isPublicHttpUrl(value?: string): value is string {
  if (!value) {
    return false;
  }

  try {
    const url = new URL(value);
    const lowered = url.href.toLowerCase();
    const blocked = ["login", "signin", "signup", "account", "auth", "session", "password"];
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !blocked.some((segment) => lowered.includes(segment))
    );
  } catch {
    return false;
  }
}

function coerceDate(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function normalizeResults(results: WebSearchResult[], limit = 8): WebSearchResult[] {
  const seen = new Set<string>();

  return results
    .filter((result) => isPublicHttpUrl(result.url))
    .filter((result) => {
      if (seen.has(result.url)) {
        return false;
      }

      seen.add(result.url);
      return true;
    })
    .slice(0, limit);
}

async function braveSearch(query: string, options: SearchOptions = {}): Promise<WebSearchSummary> {
  if (!process.env.BRAVE_SEARCH_API_KEY) {
    return {
      state: "unavailable",
      provider: "brave",
      results: [],
      error: "BRAVE_SEARCH_API_KEY is not configured."
    };
  }

  const response = await axios.get<BraveResponse>("https://api.search.brave.com/res/v1/web/search", {
    params: {
      q: query,
      count: options.limit ?? 8,
      safesearch: "moderate"
    },
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY
    },
    timeout: 8000,
    validateStatus: (status) => status < 500
  });

  if (response.status >= 400) {
    return {
      state: "unavailable",
      provider: "brave",
      results: [],
      error: "Brave Search rejected the request."
    };
  }

  const results = normalizeResults(
    response.data.web?.results?.map((result) => ({
      title: result.title ?? "Untitled page",
      url: result.url ?? "",
      snippet: result.description ?? "",
      publishedAt: coerceDate(result.page_age ?? result.age)
    })) ?? [],
    options.limit
  );

  return {
    state: results.length > 0 ? "found" : "not_found",
    provider: "brave",
    results
  };
}

async function serpApiSearch(query: string, options: SearchOptions = {}): Promise<WebSearchSummary> {
  if (!process.env.SERPAPI_KEY) {
    return {
      state: "unavailable",
      provider: "serpapi",
      results: [],
      error: "SERPAPI_KEY is not configured."
    };
  }

  const response = await axios.get<SerpApiResponse>("https://serpapi.com/search.json", {
    params: {
      engine: "google",
      q: query,
      api_key: process.env.SERPAPI_KEY,
      num: options.limit ?? 8
    },
    timeout: 8000,
    validateStatus: (status) => status < 500
  });

  if (response.status >= 400) {
    return {
      state: "unavailable",
      provider: "serpapi",
      results: [],
      error: "SerpApi rejected the request."
    };
  }

  const results = normalizeResults(
    response.data.organic_results?.map((result) => ({
      title: result.title ?? "Untitled page",
      url: result.link ?? "",
      snippet: result.snippet ?? "",
      publishedAt: coerceDate(result.date)
    })) ?? [],
    options.limit
  );

  return {
    state: results.length > 0 ? "found" : "not_found",
    provider: "serpapi",
    results
  };
}

export async function searchPublicQuery(
  query: string,
  options: SearchOptions = {}
): Promise<WebSearchSummary> {
  const provider = configuredProvider();

  try {
    if (provider === "brave") {
      return braveSearch(query, options);
    }

    if (provider === "serpapi") {
      return serpApiSearch(query, options);
    }

    return {
      state: "unavailable",
      provider: "none",
      results: [],
      error: "Configure SEARCH_PROVIDER with Brave Search or SerpApi to enable public web search."
    };
  } catch (error) {
    return {
      state: "unavailable",
      provider,
      results: [],
      error: error instanceof Error ? error.message : "Public search service unavailable."
    };
  }
}

export async function searchPublicWeb(email: string): Promise<WebSearchSummary> {
  return searchPublicQuery(`"${email}"`, { limit: 8 });
}
