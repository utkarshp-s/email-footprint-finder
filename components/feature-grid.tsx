import { Database, FileText, Globe2, LockKeyhole, SearchCheck, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    title: "Public Sources",
    text: "DNS, RDAP, Gravatar, GitHub public API, Google Places, and configured search APIs.",
    icon: Globe2
  },
  {
    title: "Bounded Lookup",
    text: "No passwords, breach data, device data, private social scraping, or authenticated pages.",
    icon: LockKeyhole
  },
  {
    title: "Confidence Score",
    text: "Transparent scoring shows which public signals contributed to the result.",
    icon: SearchCheck
  },
  {
    title: "Local History",
    text: "Recent lookups stay in browser storage with delete, re-search, and export controls.",
    icon: Database
  },
  {
    title: "Reports",
    text: "Export a clean JSON or PDF snapshot for legitimate research records.",
    icon: FileText
  },
  {
    title: "Safety First",
    text: "Server-side validation, rate limiting, and input sanitization are built in.",
    icon: ShieldCheck
  }
];

export function FeatureGrid() {
  return (
    <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Features">
      {features.map((feature) => {
        const Icon = feature.icon;
        return (
          <Card key={feature.title} className="bg-card/70">
            <CardHeader className="flex-row items-center gap-3 space-y-0">
              <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                <Icon className="size-4" />
              </span>
              <CardTitle>{feature.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground">{feature.text}</p>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
