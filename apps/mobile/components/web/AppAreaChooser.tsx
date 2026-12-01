import { Btn, I, PageLogoRow, T, V } from "@/components/tw";
import { ArrowRight, CheckCircle2, Flame, Lock, RefreshCw, Stethoscope } from "@/components/ui/icons";
import { accessLabel, canEnterArea, type AccessStatus, type AppArea } from "@/lib/clinic/area-access";

const AREAS = [
  { area: "challenge" as const, title: "Challenge", lines: ["Your 55-day journey,", "daily habits,", "transformation and prizes."], Icon: Flame },
  { area: "clinic" as const, title: "Clinic", lines: ["Your health forms,", "results, treatment plan", "and product details."], Icon: Stethoscope },
];

const AREA_ACTION = "h-auto min-h-12 w-full gap-1 rounded-full px-2 text-left text-[10px] min-[380px]:min-h-11 min-[380px]:gap-2 min-[380px]:px-3 min-[380px]:text-[11px] sm:text-sm";

/** Web `components/AppAreaChooser.tsx`. */
export function AppAreaChooser({ access, onEnter, onRequest, onRefresh, busy, brand = true }: {
  access: Partial<Record<AppArea, AccessStatus>>;
  onEnter: (area: AppArea) => void;
  onRequest: (area: AppArea) => void;
  onRefresh?: () => void;
  busy?: boolean;
  brand?: boolean;
}) {
  return (
    <V cls={`mx-auto w-full max-w-5xl px-4 pb-0 min-[380px]:px-6 sm:px-8 ${brand ? "pt-6" : "pt-4"}`}>
      {brand && <PageLogoRow cls="mb-3"><T cls="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Area access</T></PageLogoRow>}

      <V cls="text-center">
        <T cls="mx-auto max-w-3xl font-display text-xl font-semibold uppercase leading-tight tracking-[-0.01em] text-foreground sm:text-3xl">Good things happen here.</T>
        <T cls="mx-auto mt-1.5 max-w-2xl text-xs leading-5 text-muted-foreground sm:text-sm">Personalised healthcare. Meaningful insights. Ongoing support.{"\n"}All in one place.</T>
      </V>

      <V cls="mt-2 grid grid-cols-2 gap-3">
        {AREAS.map(({ area, title, lines, Icon }) => {
          const status = access[area];
          const approved = canEnterArea(status);
          return (
            <V key={area} cls={`min-w-0 flex-col rounded-3xl p-3 text-left ring-1 sm:p-6 ${area === "challenge" ? "bg-secondary/35 ring-primary/15" : "bg-card ring-foreground/10"}`}>
              <V cls="flex-row min-h-8 flex-wrap items-center justify-between gap-1 min-[380px]:gap-2">
                <V cls={`size-8 shrink-0 items-center justify-center rounded-full ${area === "challenge" ? "bg-card" : "bg-primary"}`}>
                  <I as={Icon} cls={`size-4 ${area === "challenge" ? "text-primary" : "text-primary-foreground"}`} strokeWidth={1.8} />
                </V>
                {approved && (
                  <V cls="flex-row items-center gap-1 rounded-full bg-card px-1.5 py-1 text-[9px] font-semibold text-primary ring-1 ring-primary/10 min-[380px]:px-2">
                    <I as={CheckCircle2} cls="size-3 shrink-0" />
                    <T cls="leading-[1.5]">{accessLabel(status)}</T>
                  </V>
                )}
              </V>
              <V cls="mt-2.5 flex-1">
                <T cls="font-display text-[clamp(1rem,4.6vw,1.75rem)] italic leading-[1.15] tracking-[-0.035em] text-foreground">{title}</T>
                <T cls="mt-2.5 min-h-14 text-[11px] leading-4 text-muted-foreground sm:text-sm sm:leading-6">{lines.join("\n")}</T>
              </V>
              <V cls="mt-2.5">
                {approved ? (
                  <Btn cls={AREA_ACTION} onPress={() => onEnter(area)}>
                    <T cls="flex-1">Open {title}</T><I as={ArrowRight} size={14} />
                  </Btn>
                ) : status ? (
                  <Btn variant="outline" cls="h-auto min-h-12 w-full rounded-full px-2 text-[10px] leading-4 text-muted-foreground disabled:opacity-100 min-[380px]:min-h-11" disabled>
                    <I as={Lock} size={14} /><T cls="text-center" style={{ flexShrink: 1 }}>{status === "declined" ? "Not approved" : "Awaiting approval"}</T>
                  </Btn>
                ) : (
                  <Btn variant="outline" cls={AREA_ACTION} disabled={busy} onPress={() => onRequest(area)}>
                    <T cls="flex-1">Request access</T><I as={ArrowRight} size={14} />
                  </Btn>
                )}
              </V>
            </V>
          );
        })}
      </V>

      {onRefresh && (
        <V cls="mt-2 flex-row justify-center">
          <Btn variant="ghost" onPress={onRefresh} disabled={busy} cls="h-10 rounded-full bg-card px-4 text-xs font-semibold ring-1 ring-foreground/10">
            <I as={RefreshCw} cls="size-4" /> Check approval
          </Btn>
        </V>
      )}

      <V cls="mt-2 rounded-3xl bg-primary p-3 text-primary-foreground sm:px-6">
        <T cls="text-xs font-medium leading-[1.1rem] sm:text-sm sm:leading-6">
          <T cls="font-semibold text-brand-pink">Mission: </T>
          Making good health more personal, more accessible and more achievable. Bridging the gap between science and everyday health, we empower you with the knowledge, tools and personalised support to understand your body, take ownership of your health and feel good at every stage of life.
        </T>
      </V>
    </V>
  );
}
