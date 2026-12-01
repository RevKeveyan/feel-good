import type { ReactNode } from "react";
import { logoBounds, logoUrl } from "@/lib/brand-logo";

export function BrandLogo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <span
      className={`relative inline-block overflow-hidden ${className}`}
      style={{ aspectRatio: logoBounds.width / logoBounds.height }}
    >
      <img
        src={logoUrl}
        alt="The Feel Good Society"
        className="absolute h-auto max-w-none"
        style={{
          width: `${100 * logoBounds.imageSize / logoBounds.width}%`,
          left: `${-100 * logoBounds.x / logoBounds.width}%`,
          top: `${-100 * logoBounds.y / logoBounds.height}%`,
        }}
        decoding="async"
        draggable={false}
      />
    </span>
  );
}

export function PageLogoRow({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`page-logo-row grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 ${className}`.trim()}>
      <div className="min-w-0">{children}</div>
      <BrandLogo className="h-8 w-auto shrink-0 min-[380px]:h-9 sm:h-12" />
    </div>
  );
}
