"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, MailSearch, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { AuthControls } from "@/components/auth-controls";
import { LoadingDashboard } from "@/components/dashboard/loading-dashboard";
import { ReportDashboard } from "@/components/dashboard/report-dashboard";
import { FeatureGrid } from "@/components/feature-grid";
import { HistoryPanel } from "@/components/history-panel";
import { PrivacyNotice } from "@/components/privacy-notice";
import { SearchForm } from "@/components/search-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useLocalHistory } from "@/hooks/use-local-history";
import type { LookupApiError, LookupApiResponse, LookupReport } from "@/types/report";

function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function safeFilePart(value: string) {
  return value.replace(/[^a-z0-9.-]/gi, "_").slice(0, 80);
}

function EmptyDashboard() {
  return (
    <Card className="border-dashed bg-card/55">
      <CardContent className="flex min-h-[360px] flex-col items-center justify-center gap-4 p-8 text-center">
        <span className="flex size-16 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
          <MailSearch className="size-8" />
        </span>
        <div className="max-w-lg space-y-2">
          <h2 className="text-2xl font-semibold tracking-normal">Search results will appear here</h2>
          <p className="text-sm leading-6 text-muted-foreground">
            Enter an email address to generate a public-domain, public-profile, and public-web report.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function EmailFootprintApp() {
  const [report, setReport] = useState<LookupReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const history = useLocalHistory();
  const { isSignedIn, isLoaded } = useUser();
  const searchSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("email-search")?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function lookup(email: string) {
    if (!isSignedIn) {
      const message = "Sign in to run public lookups.";
      setError(message);
      toast.error(message);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/lookup", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({ email })
      });

      const data = (await response.json().catch(() => ({ error: "Service temporarily unavailable." }))) as
        | LookupApiResponse
        | LookupApiError;

      if (!response.ok || "error" in data) {
        throw new Error("error" in data ? data.error : "Service temporarily unavailable.");
      }

      setReport(data.report);
      history.addReport(data.report);
      toast.success("Public report ready");
    } catch (lookupError) {
      const message =
        lookupError instanceof Error ? lookupError.message : "Service temporarily unavailable.";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }

  function exportReportJson(nextReport: LookupReport) {
    downloadJson(`email-footprint-${safeFilePart(nextReport.domain.domainName)}.json`, nextReport);
    toast.success("JSON report exported");
  }

  async function exportReportPdf(nextReport: LookupReport) {
    if (!isSignedIn) {
      toast.error("Sign in to export reports.");
      return;
    }

    const response = await fetch("/api/report/pdf", {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({ report: nextReport })
    });

    if (!response.ok) {
      toast.error("Could not export PDF");
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `email-footprint-${safeFilePart(nextReport.domain.domainName)}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("PDF report exported");
  }

  async function shareReport(nextReport: LookupReport) {
    const text = `Email Footprint Finder report for ${nextReport.email}: confidence ${nextReport.confidence.score}/100.`;

    if (navigator.share) {
      await navigator.share({
        title: "Email Footprint Finder",
        text
      });
      return;
    }

    await navigator.clipboard.writeText(text);
    toast.success("Share summary copied");
  }

  function exportHistory() {
    downloadJson("email-footprint-history.json", history.items);
    toast.success("History exported");
  }

  return (
    <main className="min-h-screen overflow-hidden bg-background">
      <div className="surface-grid fixed inset-0 -z-10 opacity-30" />
      <div className="fixed inset-x-0 top-0 -z-10 h-80 bg-[linear-gradient(120deg,hsl(var(--background)),hsl(var(--secondary)/0.55),hsl(var(--background)))]" />

      <header className="border-b border-border/70 bg-background/75 backdrop-blur">
        <div className="container flex min-h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <MailSearch className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Public OSINT</p>
              <h1 className="text-lg font-semibold tracking-normal">Email Footprint Finder</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AuthControls />
          </div>
        </div>
      </header>

      <section ref={searchSectionRef} className="container grid gap-8 py-8 lg:grid-cols-[0.82fr_1.18fr] lg:py-10">
        <div className="space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-5"
          >
            <Badge variant="outline" className="gap-2">
              <Sparkles className="size-3" />
              Public information only
            </Badge>
            <div className="space-y-3">
              <h2 className="max-w-3xl text-4xl font-semibold tracking-normal sm:text-5xl">
                Email Footprint Finder
              </h2>
              <p className="max-w-2xl text-base leading-7 text-muted-foreground">
                Build a clean public profile from domain records, public profiles, and openly
                indexed web pages.
              </p>
            </div>
            <Card className="bg-card/85 shadow-glow">
              <CardContent className="space-y-4 p-5">
                <SearchForm
                  isLoading={isLoading || !isLoaded}
                  suggestions={history.suggestions}
                  onLookup={lookup}
                />
                {error ? (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <p>{error}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
            <PrivacyNotice />
          </motion.div>
          <HistoryPanel
            items={history.items}
            onResearch={(email) => void lookup(email)}
            onDelete={history.remove}
            onExport={exportHistory}
          />
        </div>

        <div className="min-w-0">
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <LoadingDashboard />
              </motion.div>
            ) : report ? (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <ReportDashboard
                  report={report}
                  onExportJson={exportReportJson}
                  onExportPdf={exportReportPdf}
                  onShare={shareReport}
                />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <EmptyDashboard />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <section className="container pb-10">
        <FeatureGrid />
      </section>

      <footer className="border-t border-border/70">
        <div className="container flex flex-col gap-3 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>Email Footprint Finder</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <span>Legitimate research</span>
            <span>Verification</span>
            <span>Security awareness</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
