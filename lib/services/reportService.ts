import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type {
  DomainInfo,
  GitHubProfile,
  GoogleMapsSummary,
  GravatarProfile,
  LookupNotice,
  LookupReport,
  ProfileDiscoverySummary,
  TimelineItem,
  WebSearchSummary
} from "@/types/report";
import { getYear } from "@/lib/utils";
import { calculateConfidenceScore } from "@/utils/score";

function cleanJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function timelineItem(input: Omit<TimelineItem, "id">): TimelineItem {
  return {
    id: randomUUID(),
    ...input
  };
}

export function buildTimeline(params: {
  domain: DomainInfo;
  github: GitHubProfile;
  googleMaps: GoogleMapsSummary;
  linkedin: WebSearchSummary;
  web: WebSearchSummary;
  queriedAt: string;
}): TimelineItem[] {
  const items: TimelineItem[] = [];
  const { domain, github, googleMaps, linkedin, web, queriedAt } = params;

  const registeredYear = getYear(domain.rdap?.registrationDate);
  if (registeredYear) {
    items.push(
      timelineItem({
        year: registeredYear,
        label: "Domain registration appeared in public RDAP records",
        source: "RDAP",
        url: domain.rdap?.publicSourceUrl
      })
    );
  }

  const githubYear = getYear(github.createdAt);
  if (githubYear && github.profileUrl) {
    items.push(
      timelineItem({
        year: githubYear,
        label: "GitHub account was created",
        source: "GitHub",
        url: github.profileUrl
      })
    );
  }

  for (const result of web.results) {
    const resultYear = getYear(result.publishedAt);
    if (resultYear) {
      items.push(
        timelineItem({
          year: resultYear,
          label: result.title,
          source: "Public web",
          url: result.url
        })
      );
    }
  }

  if (googleMaps.places.length > 0) {
    items.push(
      timelineItem({
        year: getYear(queriedAt) ?? "Now",
        label: "Google Maps business listing was found",
        source: "Google Maps",
        url: googleMaps.places[0]?.googleMapsUri
      })
    );
  }

  if (linkedin.results.length > 0) {
    items.push(
      timelineItem({
        year: getYear(queriedAt) ?? "Now",
        label: "Public LinkedIn profile link was indexed",
        source: "LinkedIn search",
        url: linkedin.results[0]?.url
      })
    );
  }

  if (web.results.length > 0 && !items.some((item) => item.source === "Public web")) {
    items.push(
      timelineItem({
        year: getYear(queriedAt) ?? "Now",
        label: "Public web mentions were discovered",
        source: "Public web",
        url: web.results[0]?.url
      })
    );
  }

  return items.sort((a, b) => {
    const left = Number(a.year);
    const right = Number(b.year);

    if (Number.isNaN(left) || Number.isNaN(right)) {
      return 0;
    }

    return left - right;
  });
}

export function createLookupReport(params: {
  email: string;
  emailHash: string;
  isDisposable: boolean;
  domain: DomainInfo;
  gravatar: GravatarProfile;
  github: GitHubProfile;
  googleMaps: GoogleMapsSummary;
  linkedin: WebSearchSummary;
  profileDiscovery: ProfileDiscoverySummary;
  web: WebSearchSummary;
}): LookupReport {
  const queriedAt = new Date().toISOString();
  const confidence = calculateConfidenceScore({
    domain: params.domain,
    gravatar: params.gravatar,
    github: params.github,
    googleMaps: params.googleMaps,
    linkedin: params.linkedin,
    web: params.web
  });

  const notices: LookupNotice[] = [
    {
      code: "PUBLIC_ONLY",
      message:
        "This report uses public DNS, RDAP, Gravatar, GitHub API, Google Places API, and configured search API results only."
    }
  ];

  if (params.isDisposable) {
    notices.push({
      code: "DISPOSABLE_EMAIL",
      message: "The email domain is commonly associated with disposable inbox providers."
    });
  }

  if (params.web.provider === "none" || params.web.state === "unavailable") {
    notices.push({
      code: "WEB_SEARCH_NOT_CONFIGURED",
      message: params.web.error ?? "Public web search is unavailable."
    });
  }

  if (params.googleMaps.state === "unavailable") {
    notices.push({
      code: "GOOGLE_MAPS_NOT_CONFIGURED",
      message: params.googleMaps.error ?? "Google Maps business lookup is unavailable."
    });
  }

  if (params.linkedin.state === "unavailable") {
    notices.push({
      code: "LINKEDIN_SEARCH_UNAVAILABLE",
      message:
        "LinkedIn is not scraped. Configure a public search provider to discover publicly indexed LinkedIn links."
    });
  }

  return {
    id: randomUUID(),
    email: params.email,
    emailHash: params.emailHash,
    queriedAt,
    domain: params.domain,
    gravatar: params.gravatar,
    github: params.github,
    googleMaps: params.googleMaps,
    linkedin: params.linkedin,
    profileDiscovery: params.profileDiscovery,
    web: params.web,
    confidence,
    timeline: buildTimeline({
      domain: params.domain,
      github: params.github,
      googleMaps: params.googleMaps,
      linkedin: params.linkedin,
      web: params.web,
      queriedAt
    }),
    notices
  };
}

export async function persistLookupReport(report: LookupReport): Promise<string | null> {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const cleanReport = cleanJson(report) as unknown as Prisma.InputJsonValue;
    const summary = cleanJson({
      github: report.github.state,
      gravatar: report.gravatar.state,
      googleMaps: report.googleMaps.state,
      linkedinResults: report.linkedin.results.length,
      profileDiscoveryResults: report.profileDiscovery.categories.reduce(
        (total, category) => total + category.results.length,
        0
      ),
      webResults: report.web.results.length,
      notices: report.notices.map((notice) => notice.code)
    }) as unknown as Prisma.InputJsonValue;

    const saved = await prisma.lookupReport.create({
      data: {
        emailHash: report.emailHash,
        domain: report.domain.domainName,
        confidence: report.confidence.score,
        summary,
        publicReport: cleanReport
      }
    });

    return saved.id;
  } catch {
    return null;
  }
}
