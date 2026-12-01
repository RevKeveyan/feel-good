import { useCallback, useEffect, useState } from "react";
import { Btn, I, T, V } from "@/components/tw";
import { ClientListFilters } from "@/components/web/common";
import { Check, RefreshCw, RotateCcw, X } from "@/components/ui/icons";
import { matchesClientSearch, matchesDateRange } from "@/lib/clinic/client-list-filters";
import { accessLabel, type AccessStatus, type AppArea } from "@/lib/clinic/area-access";
import type { MemberAccess } from "@/lib/clinic/api";

/** Web `components/AdminAreaApprovals.tsx`. */
export function AdminAreaApprovalsView({ list, review }: {
  list: () => Promise<MemberAccess>;
  review: (input: { userId: string; area: AppArea; status: AccessStatus }) => Promise<unknown>;
}) {
  const [data, setData] = useState<MemberAccess | null>(null);
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setData(await list()); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load approvals."); }
  }, [list]);
  useEffect(() => { void load(); }, [load]);
  async function update(userId: string, area: AppArea, status: AccessStatus) {
    setBusy(`${userId}-${area}`);
    try { await review({ userId, area, status }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to update approval."); }
    finally { setBusy(null); }
  }
  const visible = data?.profiles.filter((profile) => matchesClientSearch(query, profile.display_name, profile.email) && ((!from && !to) || data.access.some((row) => row.user_id === profile.id && matchesDateRange(row.requested_at, from, to)))) ?? [];
  return (
    <V cls="mb-10">
      <V cls="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <T cls="min-w-0 text-lg font-semibold">Registration approvals</T>
        <Btn variant="ghost" size="icon" accessibilityLabel="Refresh approvals" onPress={() => void load()} cls="shrink-0 bg-card ring-1 ring-foreground/10"><I as={RefreshCw} cls="size-4" /></Btn>
      </V>
      <ClientListFilters query={query} onQuery={setQuery} searchPlaceholder="Type a name or email" dates={{ from, to, onFrom: setFrom, onTo: setTo, label: "Registration request date" }} />
      {error ? <T cls="mb-4 text-sm text-destructive">{error}</T> : null}
      {!data && !error && <T cls="text-sm text-muted-foreground">Loading approvals…</T>}
      <V cls="space-y-3">
        {visible.map((profile) => (
          <V key={profile.id} cls="rounded-2xl border border-border bg-card p-4">
            <T cls="font-semibold">{profile.display_name || "Unnamed member"}</T>
            <T cls="mt-1 text-xs text-muted-foreground">{profile.email ?? "Email unavailable"}</T>
            <V cls="mt-4 grid gap-4">
              {(["challenge", "clinic"] as const).map((area) => {
                const row = data?.access.find((r) => r.user_id === profile.id && r.area === area);
                const status = row?.status as AccessStatus | undefined;
                return (
                  <V key={area} cls="rounded-2xl bg-background p-4 ring-1 ring-foreground/5">
                    <T cls="text-sm font-semibold">{area === "challenge" ? "The Feel Good Challenge" : "Clinic Clients"}</T>
                    <T cls="mt-1 text-xs text-muted-foreground">{accessLabel(status)}</T>
                    <V cls="mt-3 flex-row flex-wrap gap-2">
                      {status !== "approved" && <Btn size="sm" cls="min-h-12 flex-1" disabled={busy !== null} onPress={() => void update(profile.id, area, "approved")}><I as={Check} cls="size-4" />Approve</Btn>}
                      {status !== "declined" && <Btn size="sm" variant="outline" cls="min-h-12 flex-1" disabled={busy !== null} onPress={() => void update(profile.id, area, "declined")}><I as={X} cls="size-4" />{status === "approved" ? "Revoke" : "Decline"}</Btn>}
                      {status === "declined" && <Btn size="sm" variant="ghost" cls="min-h-12 w-full" disabled={busy !== null} onPress={() => void update(profile.id, area, "pending")}><I as={RotateCcw} cls="size-4" />Review again</Btn>}
                    </V>
                  </V>
                );
              })}
            </V>
          </V>
        ))}
      </V>
      {data && visible.length === 0 && <T cls="text-sm text-muted-foreground">No registrations match your search or dates.</T>}
    </V>
  );
}

