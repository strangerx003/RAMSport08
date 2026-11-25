import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

export function AstrixLogo({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="46"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      className={cn("h-5 w-auto", className)}
      aria-hidden
      {...props}
    >
      <rect width="40" height="40" rx="10" fill="var(--primary)"/>
      <path d="M12 29V11h9.2c4.3 0 7 2.1 7 5.5 0 2.2-1.2 4-3.2 4.8L29 29h-4.8l-3.5-6.9h-4V29h-4.7Zm4.7-10.6h4c1.7 0 2.7-.7 2.7-1.9s-1-1.9-2.7-1.9h-4v3.8Z" fill="var(--primary-foreground)"/>
    </svg>
  );
}
