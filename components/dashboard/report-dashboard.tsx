"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clipboard,
  Download,
  ExternalLink,
  FileJson,
  Github,
  Globe2,
  IdCard,
  Layers,
  Linkedin,
  Mail,
  MapPinned,
  Network,
  Share2,
  ShieldCheck,
  Star,
  UserCircle2,
  XCircle
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import type { GoogleMapsPlace, LookupReport, ServiceState, WebSearchResult } from "@/types/report";
import { cn, formatDate, truncateMiddle } from "@/lib/utils";

interface ReportDashboardProps {
  report: LookupReport;
  onExportJson: (report: LookupReport) => void;
  onExportPdf: (report: LookupReport) => Promise<void>;
  onShare: (report: LookupReport) => Promise<void>;
}

function stateBadge(state: ServiceState) {
  if (state === "found") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="mr-1 size-3" />
        Found
      </Badge>
    );
  }

  if (state === "unavailable") {
    return (
      <Badge variant="warning">
        <XCircle className="mr-1 size-3" />
        Unavailable
      </Badge>
    );
  }

  return (
    <Badge variant="outline">
      <XCircle className="mr-1 size-3" />
      Not found
    </Badge>
  );
}

async function copyText(value: string, label: string) {
  await navigator.clipboard.writeText(value);
  toast.success(`${label} copied`);
}

function avatarSource(report: LookupReport) {
  return report.gravatar.avatarUrl ?? report.github.avatarUrl;
}

function displayName(report: LookupReport) {
  return report.gravatar.displayName ?? report.github.name ?? report.github.username ?? "Public profile";
}

function StatCard({
  icon: Icon,
  label,
  value,
  href
}: {
  icon: typeof Mail;
  label: string;
  value?: string | number;
  href?: string;
}) {
  return (
    <Card className="bg-card/75">
      <CardHeader className="flex-row items-center gap-3 space-y-0 pb-3">
        <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
          <Icon className="size-4" />
        </span>
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="break-all text-sm font-semibold text-foreground hover:text-primary"
          >
            {value ?? "Not found"}
          </a>
        ) : (
          <p className="break-all text-sm font-semibold text-foreground">{value ?? "Not found"}</p>
        )}
      </CardContent>
    </Card>
  );
}

function ReportActions({ report, onExportJson, onExportPdf, onShare }: ReportDashboardProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => onExportJson(report)}>
        <FileJson />
        JSON
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => void onExportPdf(report)}>
        <Download />
        PDF
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => void onShare(report)}>
        <Share2 />
        Share
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => void copyText(report.emailHash, "Email hash")}>
        <Clipboard />
        Hash
      </Button>
    </div>
  );
}

function SummaryHeader(props: ReportDashboardProps) {
  const { report } = props;
  const avatar = avatarSource(report);
  const publicProfileCount = [
    report.gravatar.state === "found",
    report.github.state === "found",
    report.linkedin.state === "found"
  ].filter(Boolean).length;

  return (
    <Card className="overflow-hidden bg-card/85 shadow-glow">
      <CardContent className="grid gap-6 p-5 lg:grid-cols-[auto_1fr_auto] lg:items-center">
        <div className="flex items-center gap-4">
          <div className="relative size-20 overflow-hidden rounded-lg border border-border bg-secondary">
            {avatar ? (
              <Image src={avatar} alt="" fill sizes="80px" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-3xl font-semibold text-muted-foreground">
                @
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Public report</p>
            <h2 className="break-words text-2xl font-semibold tracking-normal">{displayName(report)}</h2>
            <button
              type="button"
              className="mt-1 inline-flex max-w-full items-center gap-2 break-all text-left text-sm text-muted-foreground hover:text-primary"
              onClick={() => void copyText(report.email, "Email")}
            >
              <Mail className="size-4 shrink-0" />
              {report.email}
            </button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">Confidence</p>
            <p className="text-3xl font-semibold">{report.confidence.score}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Profiles</p>
            <p className="text-3xl font-semibold">{publicProfileCount}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Web pages</p>
            <p className="text-3xl font-semibold">{report.web.results.length}</p>
          </div>
        </div>
        <ReportActions {...props} />
      </CardContent>
    </Card>
  );
}

function ConfidenceCard({ report }: { report: LookupReport }) {
  return (
    <Card className="bg-card/75">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-primary" />
          Confidence Score
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={report.confidence.score} />
        <div className="space-y-3">
          {report.confidence.breakdown.map((item) => (
            <div key={item.label} className="flex items-start justify-between gap-3 text-sm">
              <div>
                <p className={cn("font-medium", item.awarded ? "text-foreground" : "text-muted-foreground")}>
                  {item.label}
                </p>
                <p className="text-xs leading-5 text-muted-foreground">{item.reason}</p>
              </div>
              <Badge variant={item.awarded ? "success" : "outline"}>{item.awarded ? `+${item.points}` : "+0"}</Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function DomainCard({ report }: { report: LookupReport }) {
  const { domain } = report;

  return (
    <Card className="bg-card/75">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Network className="size-5 text-primary" />
          Domain Information
        </CardTitle>
        {stateBadge(domain.state)}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">Domain</p>
            <p className="break-all font-medium">{domain.domainName}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Website</p>
            <a href={domain.website} target="_blank" rel="noreferrer" className="break-all font-medium hover:text-primary">
              {domain.website}
            </a>
          </div>
          <div>
            <p className="text-muted-foreground">HTTPS</p>
            <p className="font-medium">
              {domain.https.reachable ? `Reachable (${domain.https.statusCode ?? "OK"})` : "Unavailable"}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Organization</p>
            <p className="break-words font-medium">{domain.organization ?? "Not found"}</p>
          </div>
        </div>
        <Separator />
        <div>
          <p className="mb-2 text-muted-foreground">MX Records</p>
          {domain.mxRecords.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {domain.mxRecords.map((record) => (
                <Badge key={`${record.exchange}-${record.priority}`} variant="secondary">
                  {record.exchange} / {record.priority}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No public MX records found.</p>
          )}
        </div>
        <Separator />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">Registrar</p>
            <p className="break-words font-medium">{domain.rdap?.registrar ?? "Not found"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Registered</p>
            <p className="font-medium">{formatDate(domain.rdap?.registrationDate)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ProfileCards({ report }: { report: LookupReport }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="bg-card/75">
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle className="flex items-center gap-2">
            <UserCircle2 className="size-5 text-primary" />
            Gravatar
          </CardTitle>
          {stateBadge(report.gravatar.state)}
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {report.gravatar.state === "found" ? (
            <>
              <p className="break-words text-lg font-semibold">{report.gravatar.displayName ?? "Public Gravatar"}</p>
              <p className="leading-6 text-muted-foreground">{report.gravatar.bio ?? "No public bio available."}</p>
              {report.gravatar.profileUrl ? (
                <Button asChild variant="outline" size="sm">
                  <a href={report.gravatar.profileUrl} target="_blank" rel="noreferrer">
                    <ExternalLink />
                    Profile
                  </a>
                </Button>
              ) : null}
            </>
          ) : (
            <p className="text-muted-foreground">No public Gravatar profile.</p>
          )}
        </CardContent>
      </Card>
      <Card className="bg-card/75">
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle className="flex items-center gap-2">
            <Github className="size-5 text-primary" />
            GitHub
          </CardTitle>
          {stateBadge(report.github.state)}
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {report.github.state === "found" ? (
            <>
              <div>
                <p className="break-words text-lg font-semibold">{report.github.name ?? report.github.username}</p>
                <p className="break-all text-muted-foreground">@{report.github.username}</p>
              </div>
              <p className="leading-6 text-muted-foreground">{report.github.bio ?? "No public bio available."}</p>
              <div className="grid grid-cols-3 gap-2">
                <MiniMetric label="Repos" value={report.github.publicRepos ?? 0} />
                <MiniMetric label="Followers" value={report.github.followers ?? 0} />
                <MiniMetric label="Following" value={report.github.following ?? 0} />
              </div>
              <p className="text-muted-foreground">Created {formatDate(report.github.createdAt)}</p>
              {report.github.profileUrl ? (
                <Button asChild variant="outline" size="sm">
                  <a href={report.github.profileUrl} target="_blank" rel="noreferrer">
                    <ExternalLink />
                    Profile
                  </a>
                </Button>
              ) : null}
            </>
          ) : (
            <p className="text-muted-foreground">No public GitHub profile found through email search.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-secondary/60 p-3">
      <p className="text-lg font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function WebResultItem({ result }: { result: WebSearchResult }) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-secondary/35 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <a
            href={result.url}
            target="_blank"
            rel="noreferrer"
            className="break-words font-semibold hover:text-primary"
          >
            {result.title}
          </a>
          <p className="break-all text-xs text-muted-foreground">{truncateMiddle(result.url, 84)}</p>
        </div>
        <ExternalLink className="mt-1 size-4 shrink-0 text-muted-foreground" />
      </div>
      <p className="text-sm leading-6 text-muted-foreground">{result.snippet || "No snippet returned."}</p>
    </div>
  );
}

function CompactResultList({
  results,
  empty
}: {
  results: WebSearchResult[];
  empty: string;
}) {
  if (results.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }

  return (
    <div className="space-y-3">
      {results.slice(0, 4).map((result) => (
        <WebResultItem key={result.url} result={result} />
      ))}
    </div>
  );
}

function PlaceReviewList({ place }: { place: GoogleMapsPlace }) {
  if (place.reviews.length === 0) {
    return <p className="text-sm text-muted-foreground">No public review excerpts returned.</p>;
  }

  return (
    <div className="space-y-2">
      {place.reviews.slice(0, 3).map((review, index) => (
        <div key={`${place.placeId}-${index}`} className="rounded-lg border border-border bg-background/40 p-3">
          <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{review.authorName ?? "Public reviewer"}</span>
            {typeof review.rating === "number" ? (
              <span className="inline-flex items-center gap-1">
                <Star className="size-3 fill-amber-300 text-amber-300" />
                {review.rating}
              </span>
            ) : null}
            {review.relativePublishTime ? <span>{review.relativePublishTime}</span> : null}
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            {review.text ? `${review.text.slice(0, 220)}${review.text.length > 220 ? "..." : ""}` : "No text returned."}
          </p>
        </div>
      ))}
    </div>
  );
}

function GoogleMapsCard({ report }: { report: LookupReport }) {
  const primaryPlace = report.googleMaps.places[0];

  return (
    <Card className="bg-card/75">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <MapPinned className="size-5 text-primary" />
          Google Maps & Reviews
        </CardTitle>
        {stateBadge(report.googleMaps.state)}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!primaryPlace ? (
          <p className="text-muted-foreground">
            {report.googleMaps.error ?? "No public Google Maps business listing was returned."}
          </p>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={primaryPlace.googleMapsUri}
                  target="_blank"
                  rel="noreferrer"
                  className="text-lg font-semibold hover:text-primary"
                >
                  {primaryPlace.displayName}
                </a>
                {typeof primaryPlace.rating === "number" ? (
                  <Badge variant="secondary" className="gap-1">
                    <Star className="size-3 fill-amber-300 text-amber-300" />
                    {primaryPlace.rating} / {primaryPlace.userRatingCount ?? 0}
                  </Badge>
                ) : null}
              </div>
              <p className="break-words text-muted-foreground">{primaryPlace.formattedAddress ?? "Address not returned."}</p>
              {primaryPlace.websiteUri ? (
                <a
                  href={primaryPlace.websiteUri}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 break-all text-primary"
                >
                  <ExternalLink className="size-4" />
                  {primaryPlace.websiteUri}
                </a>
              ) : null}
            </div>
            <Separator />
            <PlaceReviewList place={primaryPlace} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function LinkedInCard({ report }: { report: LookupReport }) {
  return (
    <Card className="bg-card/75">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Linkedin className="size-5 text-primary" />
          LinkedIn Public Links
        </CardTitle>
        {stateBadge(report.linkedin.state)}
      </CardHeader>
      <CardContent>
        <CompactResultList
          results={report.linkedin.results}
          empty={
            report.linkedin.error ??
            "No publicly indexed LinkedIn profile link was returned. LinkedIn pages are not scraped."
          }
        />
      </CardContent>
    </Card>
  );
}

function ProfileDiscoveryCard({ report }: { report: LookupReport }) {
  return (
    <Card className="bg-card/75">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Layers className="size-5 text-primary" />
          More Public Sources
        </CardTitle>
        {stateBadge(report.profileDiscovery.state)}
      </CardHeader>
      <CardContent className="space-y-5">
        {report.profileDiscovery.categories.map((category) => (
          <div key={category.key} className="space-y-3">
            <div>
              <p className="text-sm font-semibold">{category.label}</p>
              <p className="break-all text-xs text-muted-foreground">{category.query}</p>
            </div>
            <CompactResultList
              results={category.results}
              empty={
                report.profileDiscovery.error ??
                "No public results were returned for this category."
              }
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function WebResultsCard({ report }: { report: LookupReport }) {
  const pageSize = 3;
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(report.web.results.length / pageSize));
  const visible = useMemo(
    () => report.web.results.slice(page * pageSize, page * pageSize + pageSize),
    [page, report.web.results]
  );

  return (
    <Card className="bg-card/75">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Globe2 className="size-5 text-primary" />
          Public Website Search
        </CardTitle>
        {stateBadge(report.web.state)}
      </CardHeader>
      <CardContent className="space-y-4">
        {report.web.results.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {report.web.error ?? "No public website pages were returned."}
          </p>
        ) : (
          <>
            <div className="space-y-3">
              {visible.map((result) => (
                <WebResultItem key={result.url} result={result} />
              ))}
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Page {page + 1} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setPage((value) => Math.max(0, value - 1))}
                  disabled={page === 0}
                  aria-label="Previous results"
                  title="Previous results"
                >
                  <ArrowLeft />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))}
                  disabled={page >= totalPages - 1}
                  aria-label="Next results"
                  title="Next results"
                >
                  <ArrowRight />
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function TimelineCard({ report }: { report: LookupReport }) {
  return (
    <Card className="bg-card/75">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="size-5 text-primary" />
          Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        {report.timeline.length === 0 ? (
          <p className="text-sm text-muted-foreground">No dated public events were discovered.</p>
        ) : (
          <div className="space-y-4">
            {report.timeline.map((item) => (
              <div key={item.id} className="grid grid-cols-[4rem_1fr] gap-4">
                <p className="text-sm font-semibold text-primary">{item.year}</p>
                <div className="border-l border-border pl-4">
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.source}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function NoticeCard({ report }: { report: LookupReport }) {
  return (
    <Card className="border-cyan-400/25 bg-cyan-500/10">
      <CardContent className="space-y-2 p-4">
        {report.notices.map((notice) => (
          <p key={notice.code} className="text-sm leading-6 text-cyan-950 dark:text-cyan-100">
            <span className="font-semibold">{notice.code.replaceAll("_", " ")}:</span> {notice.message}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}

export function ReportDashboard(props: ReportDashboardProps) {
  const { report } = props;

  return (
    <div className="space-y-4">
      <SummaryHeader {...props} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard icon={Mail} label="Email" value={report.email} />
        <StatCard icon={Network} label="Domain" value={report.domain.domainName} href={report.domain.website} />
        <StatCard icon={IdCard} label="Company" value={report.domain.organization} />
        <StatCard icon={Github} label="GitHub" value={report.github.username} href={report.github.profileUrl} />
        <StatCard
          icon={MapPinned}
          label="Maps"
          value={report.googleMaps.places[0]?.displayName}
          href={report.googleMaps.places[0]?.googleMapsUri}
        />
        <StatCard
          icon={Linkedin}
          label="LinkedIn"
          value={report.linkedin.results[0]?.title}
          href={report.linkedin.results[0]?.url}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <ConfidenceCard report={report} />
        <DomainCard report={report} />
      </div>
      <ProfileCards report={report} />
      <div className="grid gap-4 xl:grid-cols-2">
        <GoogleMapsCard report={report} />
        <LinkedInCard report={report} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <WebResultsCard report={report} />
        <TimelineCard report={report} />
      </div>
      <ProfileDiscoveryCard report={report} />
      <NoticeCard report={report} />
    </div>
  );
}
