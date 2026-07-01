export type ServiceState = "found" | "not_found" | "unavailable";

export interface LookupNotice {
  code: string;
  message: string;
}

export interface MxRecord {
  exchange: string;
  priority: number;
}

export interface HttpsStatus {
  reachable: boolean;
  statusCode?: number;
  finalUrl?: string;
  message?: string;
}

export interface RdapSummary {
  domainName: string;
  registrar?: string;
  organization?: string;
  registrationDate?: string;
  expirationDate?: string;
  statuses: string[];
  publicSourceUrl: string;
}

export interface DomainInfo {
  domainName: string;
  website: string;
  https: HttpsStatus;
  mxRecords: MxRecord[];
  rdap?: RdapSummary;
  organization?: string;
  state: ServiceState;
  error?: string;
}

export interface GravatarProfile {
  state: ServiceState;
  hash: string;
  avatarUrl?: string;
  profileUrl?: string;
  displayName?: string;
  bio?: string;
  error?: string;
}

export interface GitHubProfile {
  state: ServiceState;
  username?: string;
  name?: string;
  avatarUrl?: string;
  bio?: string;
  company?: string;
  publicRepos?: number;
  followers?: number;
  following?: number;
  createdAt?: string;
  profileUrl?: string;
  error?: string;
}

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  publishedAt?: string;
}

export interface WebSearchSummary {
  state: ServiceState;
  provider: "brave" | "serpapi" | "none";
  results: WebSearchResult[];
  error?: string;
}

export interface GoogleMapsReview {
  authorName?: string;
  authorUri?: string;
  rating?: number;
  text?: string;
  relativePublishTime?: string;
  publishTime?: string;
}

export interface GoogleMapsPlace {
  placeId: string;
  displayName: string;
  formattedAddress?: string;
  googleMapsUri?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
  types: string[];
  reviews: GoogleMapsReview[];
}

export interface GoogleMapsSummary {
  state: ServiceState;
  provider: "google_places";
  query?: string;
  places: GoogleMapsPlace[];
  error?: string;
}

export interface ProfileDiscoveryCategory {
  key: "professional" | "social" | "documents";
  label: string;
  query: string;
  results: WebSearchResult[];
}

export interface ProfileDiscoverySummary {
  state: ServiceState;
  provider: "brave" | "serpapi" | "none";
  categories: ProfileDiscoveryCategory[];
  error?: string;
}

export interface ConfidenceBreakdownItem {
  label: string;
  points: number;
  awarded: boolean;
  reason: string;
}

export interface ConfidenceScore {
  score: number;
  breakdown: ConfidenceBreakdownItem[];
}

export interface TimelineItem {
  id: string;
  year: string;
  label: string;
  source: string;
  url?: string;
}

export interface LookupReport {
  id: string;
  email: string;
  emailHash: string;
  queriedAt: string;
  domain: DomainInfo;
  gravatar: GravatarProfile;
  github: GitHubProfile;
  googleMaps: GoogleMapsSummary;
  linkedin: WebSearchSummary;
  profileDiscovery: ProfileDiscoverySummary;
  web: WebSearchSummary;
  confidence: ConfidenceScore;
  timeline: TimelineItem[];
  notices: LookupNotice[];
}

export interface LookupApiResponse {
  report: LookupReport;
}

export interface LookupApiError {
  error: string;
  details?: string[];
}

export interface HistoryItem {
  id: string;
  email: string;
  domain: string;
  confidence: number;
  queriedAt: string;
  report: LookupReport;
}
