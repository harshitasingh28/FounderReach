import * as React from "react";
import { cn } from "@/lib/utils";

/** A normal browser dropdown, styled to match Input. Native selects work well with keyboards and screen readers. */
export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn("h-10 w-full cursor-pointer rounded-lg border border-border bg-card px-3 text-sm disabled:opacity-50", className)}
      {...props}
    />
  );
}
