import type { ReactNode } from "react";
import logoAsset from "@/assets/feel-good-society-logo.png.asset.json";

export function BrandLogo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <img
      src={logoAsset.url}
      alt="The Feel Good Society"
      className={className}
      decoding="async"
      draggable={false}
    />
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
