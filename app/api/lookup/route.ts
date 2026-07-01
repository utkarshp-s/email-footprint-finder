import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@clerk/nextjs/server";
import { getCachedValue, setCachedValue } from "@/lib/cache";
import { checkRateLimit } from "@/lib/rate-limit";
import { getDomainInfo } from "@/lib/services/domainService";
import { normalizeEmail } from "@/lib/services/emailService";
import { findGitHubProfile } from "@/lib/services/githubService";
import { findGoogleMapsBusiness } from "@/lib/services/googleMapsService";
import { getGravatarProfile } from "@/lib/services/gravatarService";
import {
  discoverLinkedInProfiles,
  discoverMorePublicProfiles,
  type PublicIdentityHints
} from "@/lib/services/profileDiscoveryService";
import { createLookupReport, persistLookupReport } from "@/lib/services/reportService";
import { searchPublicWeb } from "@/lib/services/searchService";
import type {
  DomainInfo,
  GitHubProfile,
  GoogleMapsSummary,
  GravatarProfile,
  LookupApiError,
  LookupApiResponse,
  LookupReport,
  ProfileDiscoverySummary,
  WebSearchSummary
} from "@/types/report";

export const runtime = "nodejs";

function rateLimitConfig() {
  return {
    limit: Number(process.env.LOOKUP_RATE_LIMIT ?? 12),
    windowMs: Number(process.env.LOOKUP_RATE_LIMIT_WINDOW_MS ?? 10 * 60 * 1000)
  };
}

function cacheTtlMs() {
  return Number(process.env.LOOKUP_CACHE_TTL_MS ?? 15 * 60 * 1000);
}

function requesterKey(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "anonymous"
  );
}

function jsonError(error: string, status: number, details?: string[]) {
  return NextResponse.json<LookupApiError>(
    {
      error,
      details
    },
    { status }
  );
}

async function safeLookup<T>(label: string, task: Promise<T>, fallback: T): Promise<T> {
  try {
    return await task;
  } catch (error) {
    console.error(`[lookup:${label}]`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

function unavailableDomain(domain: string): DomainInfo {
  return {
    domainName: domain,
    website: `https://${domain}`,
    https: {
      reachable: false,
      message: "Domain lookup did not complete."
    },
    mxRecords: [],
    state: "unavailable",
    error: "Domain service temporarily unavailable."
  };
}

function unavailableGravatar(hash: string): GravatarProfile {
  return {
    state: "unavailable",
    hash,
    error: "Gravatar service temporarily unavailable."
  };
}

function unavailableGithub(): GitHubProfile {
  return {
    state: "unavailable",
    error: "GitHub service temporarily unavailable."
  };
}

function unavailableSearch(error: string): WebSearchSummary {
  return {
    state: "unavailable",
    provider: "none",
    results: [],
    error
  };
}

function unavailableProfileDiscovery(email: string): ProfileDiscoverySummary {
  return {
    state: "unavailable",
    provider: "none",
    categories: [
      {
        key: "professional",
        label: "Professional pages",
        query: `"${email}" (speaker OR author OR team OR profile OR bio)`,
        results: []
      },
      {
        key: "social",
        label: "Public social handles",
        query: `"${email}" (github OR twitter OR x.com OR mastodon OR instagram OR medium)`,
        results: []
      },
      {
        key: "documents",
        label: "Documents and publications",
        query: `"${email}" (pdf OR slides OR publication OR conference OR documentation)`,
        results: []
      }
    ],
    error: "Public profile discovery temporarily unavailable."
  };
}

function unavailableGoogleMaps(): GoogleMapsSummary {
  return {
    state: "unavailable",
    provider: "google_places",
    places: [],
    error: "Google Maps business lookup temporarily unavailable."
  };
}

export async function POST(request: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return jsonError("Sign in to run public lookups.", 401);
    }

    const body = await request.json();
    const normalized = normalizeEmail(String(body?.email ?? ""));

    const rateLimit = checkRateLimit(requesterKey(request), rateLimitConfig());
    if (!rateLimit.allowed) {
      return jsonError("Too many lookup requests. Please wait before searching again.", 429);
    }

    const cacheKey = `lookup:v3:${normalized.hash}`;
    const cached = getCachedValue<LookupReport>(cacheKey);

    if (cached) {
      return NextResponse.json<LookupApiResponse>(
        { report: cached },
        {
          headers: {
            "x-cache": "HIT",
            "x-ratelimit-remaining": String(rateLimit.remaining)
          }
        }
      );
    }

    const [domain, gravatar, github, web] = await Promise.all([
      safeLookup("domain", getDomainInfo(normalized.domain), unavailableDomain(normalized.domain)),
      safeLookup("gravatar", getGravatarProfile(normalized.email), unavailableGravatar(normalized.hash)),
      safeLookup("github", findGitHubProfile(normalized.email), unavailableGithub()),
      safeLookup(
        "web",
        searchPublicWeb(normalized.email),
        unavailableSearch("Public website search temporarily unavailable.")
      )
    ]);
    const identityHints: PublicIdentityHints = {
      names: [github.name, gravatar.displayName],
      usernames: [github.username],
      organization: domain.organization
    };
    const [linkedin, profileDiscovery] = await Promise.all([
      safeLookup(
        "linkedin",
        discoverLinkedInProfiles(normalized.email, identityHints),
        unavailableSearch("LinkedIn public-link discovery temporarily unavailable.")
      ),
      safeLookup(
        "profile-discovery",
        discoverMorePublicProfiles(normalized.email, normalized.domain, identityHints),
        unavailableProfileDiscovery(normalized.email)
      )
    ]);
    const googleMaps = await safeLookup(
      "google-maps",
      findGoogleMapsBusiness(domain),
      unavailableGoogleMaps()
    );

    const report = createLookupReport({
      email: normalized.email,
      emailHash: normalized.hash,
      isDisposable: normalized.isDisposable,
      domain,
      gravatar,
      github,
      googleMaps,
      linkedin,
      profileDiscovery,
      web
    });

    const persistedId = await persistLookupReport(report);
    const responseReport = persistedId ? { ...report, id: persistedId } : report;

    setCachedValue(cacheKey, responseReport, cacheTtlMs());

    return NextResponse.json<LookupApiResponse>(
      { report: responseReport },
      {
        headers: {
          "x-cache": "MISS",
          "x-ratelimit-remaining": String(rateLimit.remaining)
        }
      }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError(
        "Invalid email.",
        400,
        error.issues.map((issue) => issue.message)
      );
    }

    return jsonError(
      "Service temporarily unavailable.",
      500,
      [error instanceof Error ? error.message : "Unexpected lookup failure."]
    );
  }
}
