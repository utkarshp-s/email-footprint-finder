import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingDashboard() {
  return (
    <div className="space-y-4">
      <Card className="bg-card/75">
        <CardContent className="grid gap-6 p-5 lg:grid-cols-[auto_1fr_auto]">
          <Skeleton className="size-20" />
          <div className="space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-8 w-full max-w-md" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-10 w-48" />
        </CardContent>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        {[0, 1].map((item) => (
          <Card key={item} className="bg-card/75">
            <CardHeader>
              <Skeleton className="h-5 w-44" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
