import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { Check, X, RotateCcw, RefreshCw } from "lucide-react";
import { ClientListFilters } from "@/components/ClientListFilters";
import { matchesClientSearch, matchesDateRange } from "@/lib/client-list-filters";
import { Button } from "@/components/ui/button";
import { listMemberAccess, reviewMemberAccess } from "@/lib/area-access.functions";
import { accessLabel, type AccessStatus, type AppArea } from "@/lib/area-access";

export function AdminAreaApprovals() {
  const list = useServerFn(listMemberAccess);
  const review = useServerFn(reviewMemberAccess);
  return <AdminAreaApprovalsView list={list} review={review} />;
}

export function AdminAreaApprovalsView({ list, review }: {
  list: () => Promise<Awaited<ReturnType<typeof listMemberAccess>>>;
  review: (input: { data: { userId: string; area: AppArea; status: AccessStatus } }) => Promise<unknown>;
}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof listMemberAccess>> | null>(null);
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
    try { await review({ data: { userId, area, status } }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to update approval."); }
    finally { setBusy(null); }
  }
  return <section className="mb-10">
    <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="min-w-0 text-lg font-semibold">Registration approvals</h2>
      <Button variant="ghost" size="icon" title="Refresh approvals" aria-label="Refresh approvals" onClick={load} className="shrink-0 bg-card ring-1 ring-foreground/10"><RefreshCw className="size-4" /></Button>
    </div>
    <ClientListFilters query={query} onQuery={setQuery} dates={{ from, to, onFrom: setFrom, onTo: setTo, label: "Registration request date" }} />
    {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
    {!data && !error && <p className="text-sm text-muted-foreground">Loading approvals…</p>}
    <div className="space-y-3">
      {data?.profiles.filter((profile) => matchesClientSearch(query, profile.display_name, profile.id) && ((!from && !to) || data.access.some((row) => row.user_id === profile.id && matchesDateRange(row.requested_at, from, to)))).map((profile) => <article key={profile.id} className="rounded-2xl border border-border bg-card p-4">
        <h3 className="break-words font-semibold">{profile.display_name || "Unnamed member"}</h3>
        <p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">{profile.id}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {(["challenge", "clinic"] as const).map((area) => {
            const row = data.access.find((r) => r.user_id === profile.id && r.area === area);
            const status = row?.status as AccessStatus | undefined;
            return <div key={area} className="rounded-2xl bg-background p-4 ring-1 ring-foreground/5">
              <p className="text-sm font-semibold">{area === "challenge" ? "The Feel Good Challenge" : "Clinic Clients"}</p>
              <p className="mt-1 text-xs text-muted-foreground">{accessLabel(status)}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {status !== "approved" && <Button size="sm" className="min-h-12 w-full" disabled={busy !== null} onClick={() => update(profile.id, area, "approved")}><Check className="size-4" />Approve</Button>}
                {status !== "declined" && <Button size="sm" variant="outline" className={`min-h-12 w-full ${status === "approved" ? "col-span-2" : ""}`} disabled={busy !== null} onClick={() => update(profile.id, area, "declined")}><X className="size-4" />{status === "approved" ? "Revoke" : "Decline"}</Button>}
                {status === "declined" && <Button size="sm" variant="ghost" className="col-span-2 min-h-12 w-full" disabled={busy !== null} onClick={() => update(profile.id, area, "pending")}><RotateCcw className="size-4" />Review again</Button>}
              </div>
            </div>;
          })}
        </div>
      </article>)}
    </div>
    {data && !data.profiles.some((profile) => matchesClientSearch(query, profile.display_name, profile.id) && ((!from && !to) || data.access.some((row) => row.user_id === profile.id && matchesDateRange(row.requested_at, from, to)))) && <p className="text-sm text-muted-foreground">No registrations match your search or dates.</p>}
  </section>;
}