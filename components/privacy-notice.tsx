import { ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function PrivacyNotice() {
  return (
    <Card className="border-amber-400/30 bg-amber-500/10">
      <CardContent className="flex flex-col gap-3 p-4 text-sm leading-6 text-amber-950 dark:text-amber-100 sm:flex-row sm:items-start">
        <ShieldAlert className="mt-0.5 size-5 shrink-0" />
        <p>
          Results are limited to publicly available information from public DNS, RDAP, Gravatar,
          GitHub public API, Google Places API, and configured search APIs. LinkedIn is discovered
          as public search links only. The app does not access Gmail inboxes, Google account data,
          passwords, breach databases, private profiles, phone data, IP tracking, hidden accounts,
          or authenticated content.
        </p>
      </CardContent>
    </Card>
  );
}
