import { ArrowRight, CheckCircle2, Lock, Flame, Stethoscope, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { accessLabel, canEnterArea, type AccessStatus, type AppArea } from "@/lib/area-access";
import { PageLogoRow } from "@/components/BrandLogo";

const AREAS = [
  { area: "challenge" as const, title: "Challenge", lines: ["Your 55-day journey,", "daily habits,", "transformation and prizes."], Icon: Flame },
  { area: "clinic" as const, title: "Clinic", lines: ["Your health forms,", "results, treatment plan", "and product details."], Icon: Stethoscope },
];

const AREA_ACTION = "h-auto min-h-12 w-full gap-1 whitespace-normal rounded-full px-2 text-left text-[10px] min-[380px]:min-h-11 min-[380px]:gap-2 min-[380px]:px-3 min-[380px]:text-[11px] sm:text-sm [&_svg]:size-3.5";

export function AppAreaChooser({ access, onEnter, onRequest, onRefresh, busy, brand = true }: {
  access: Partial<Record<AppArea, AccessStatus>>;
  onEnter: (area: AppArea) => void;
  onRequest: (area: AppArea) => void;
  onRefresh: () => void;
  busy?: boolean;
  brand?: boolean;
}) {
  return (
    <div className={`mx-auto w-full max-w-5xl px-4 pb-0 min-[380px]:px-6 sm:px-8 ${brand ? "pt-6" : "pt-4"}`}>
      {brand && <PageLogoRow className="mb-3 items-center"><p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Area access</p></PageLogoRow>}

      <section aria-label="Welcome" className="text-center">
        <h1 className="mx-auto max-w-3xl font-display text-xl font-semibold uppercase leading-tight tracking-[-0.01em] text-foreground sm:text-3xl">Good things happen here.</h1>
        <p className="mx-auto mt-1.5 max-w-2xl text-xs leading-5 text-muted-foreground sm:text-sm">Personalised healthcare. Meaningful insights. Ongoing support.<span className="block">All in one place.</span></p>
      </section>

      <div className="mt-2 grid grid-cols-2 gap-3">
        {AREAS.map(({ area, title, lines, Icon }) => {
          const status = access[area];
          const approved = canEnterArea(status);
          return (
            <section key={area} aria-label={title} className={`flex min-w-0 flex-col rounded-3xl p-3 text-left ring-1 sm:p-6 ${area === "challenge" ? "bg-secondary/35 ring-primary/15" : "bg-card ring-foreground/10"}`}>
              <div className="flex min-h-8 flex-wrap items-center justify-between gap-1 min-[380px]:gap-2">
                <span className={`grid size-8 shrink-0 place-items-center rounded-full ${area === "challenge" ? "bg-card" : "bg-primary"}`}>
                  <Icon className={`size-4 ${area === "challenge" ? "text-primary" : "text-primary-foreground"}`} strokeWidth={1.8} />
                </span>
                {approved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-card px-1.5 py-1 text-[9px] font-semibold text-primary ring-1 ring-primary/10 min-[380px]:px-2">
                    <CheckCircle2 className="size-3 shrink-0" />
                    {accessLabel(status)}
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex-1">
                <h2 className="font-display text-[clamp(1rem,4.6vw,1.75rem)] italic leading-[1.15] tracking-[-0.035em] text-foreground">{title}</h2>
                <p className="mt-2.5 min-h-14 text-[11px] leading-4 text-muted-foreground sm:text-sm sm:leading-6">
                  {lines.map((line) => <span key={line} className="block">{line}</span>)}
                </p>
              </div>
              <div className="mt-2.5">
                {approved ? (
                  <Button className={AREA_ACTION} onClick={() => onEnter(area)}>
                    <span className="min-w-0 flex-1">Open {title}</span>
                    <ArrowRight />
                  </Button>
                ) : status ? (
                  <Button className="h-auto min-h-12 w-full whitespace-normal rounded-full px-2 text-center text-[10px] leading-4 disabled:opacity-100 disabled:text-muted-foreground min-[380px]:min-h-11 [&_svg]:size-3.5" variant="outline" disabled>
                    <Lock /> <span className="min-w-0">{status === "declined" ? "Not approved" : "Awaiting approval"}</span>
                  </Button>
                ) : (
                  <Button className={AREA_ACTION} variant="outline" disabled={busy} onClick={() => onRequest(area)}>
                    <span className="min-w-0 flex-1">Request access</span>
                    <ArrowRight />
                  </Button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-2 flex justify-center">
        <Button variant="ghost" onClick={onRefresh} disabled={busy} className="h-10 rounded-full bg-card px-4 text-xs font-semibold ring-1 ring-foreground/10">
          <RefreshCw className={`size-4 ${busy ? "motion-safe:animate-spin" : ""}`} /> Check approval
        </Button>
      </div>

      <section aria-label="Our mission" className="mt-2 rounded-3xl bg-primary p-3 text-primary-foreground sm:px-6">
        <p className="text-xs font-medium leading-[1.1rem] break-words sm:text-sm sm:leading-6">
          <span className="font-semibold text-brand-pink">Mission: </span>
          Making good health more personal, more accessible and more achievable. Bridging the gap between science and everyday health, we empower you with the knowledge, tools and personalised support to understand your body, take ownership of your health and feel good at every stage of life.
        </p>
      </section>
    </div>
  );
}
