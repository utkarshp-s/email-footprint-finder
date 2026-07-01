"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(({ className, value = 0, ...props }, ref) => {
  const bounded = Math.max(0, Math.min(100, value));

  return (
    <div
      ref={ref}
      className={cn("relative h-3 w-full overflow-hidden rounded-md bg-secondary", className)}
      {...props}
    >
      <div
        className="h-full rounded-md bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 transition-all duration-500"
        style={{ width: `${bounded}%` }}
      />
    </div>
  );
});
Progress.displayName = "Progress";

export { Progress };
