import type {
  ConfidenceScore,
  DomainInfo,
  GitHubProfile,
  GoogleMapsSummary,
  GravatarProfile,
  WebSearchSummary
} from "@/types/report";

function normalizeCompanyName(value?: string | null): string {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/(inc|llc|ltd|corp|corporation|company)$/g, "");
}

export function hasOrganizationMatch(
  domain: DomainInfo,
  github: GitHubProfile
): boolean {
  const domainOrg = normalizeCompanyName(domain.organization);
  const githubCompany = normalizeCompanyName(github.company);

  if (!domainOrg || !githubCompany) {
    return false;
  }

  return (
    domainOrg.includes(githubCompany) ||
    githubCompany.includes(domainOrg) ||
    githubCompany.includes(domain.domainName.split(".")[0])
  );
}

export function calculateConfidenceScore(params: {
  domain: DomainInfo;
  gravatar: GravatarProfile;
  github: GitHubProfile;
  googleMaps?: GoogleMapsSummary;
  linkedin?: WebSearchSummary;
  web: WebSearchSummary;
}): ConfidenceScore {
  const { domain, gravatar, github, googleMaps, linkedin, web } = params;
  const organizationMatch = hasOrganizationMatch(domain, github);

  const breakdown = [
    {
      label: "Domain found",
      points: 10,
      awarded: domain.state === "found",
      reason: "Email domain resolved to public DNS or RDAP data."
    },
    {
      label: "GitHub profile",
      points: 30,
      awarded: github.state === "found",
      reason: "A public GitHub profile matched the email search."
    },
    {
      label: "Gravatar profile",
      points: 20,
      awarded: gravatar.state === "found",
      reason: "A public Gravatar avatar or profile was available."
    },
    {
      label: "Public website mention",
      points: 20,
      awarded: web.results.length > 0,
      reason: "Search provider returned public pages containing the email."
    },
    {
      label: "LinkedIn public link",
      points: 10,
      awarded: Boolean(linkedin?.results.length),
      reason: "Search provider found a publicly indexed LinkedIn profile URL."
    },
    {
      label: "Google Maps business",
      points: 10,
      awarded: Boolean(googleMaps?.places.length),
      reason: "Google Places returned a public business listing for the organization."
    },
    {
      label: "Organization match",
      points: 20,
      awarded: organizationMatch,
      reason: "Public company clues aligned across sources."
    }
  ];

  return {
    score: Math.min(
      100,
      breakdown.reduce((total, item) => total + (item.awarded ? item.points : 0), 0)
    ),
    breakdown
  };
}
