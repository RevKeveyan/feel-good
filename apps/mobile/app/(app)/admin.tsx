import { useCallback, useEffect, useState } from "react";
import { AdminAreaApprovalsView } from "@/components/web/AdminAreaApprovals";
import { router } from "expo-router";
import { Btn, I, PageLogoRow, T, V } from "@/components/tw";
import { LibraryUploadPanel } from "@/components/web/ClinicLibraryView";
import { WebPage } from "@/components/web/common";
import { Check, Database, RefreshCw, Sparkles, X } from "@/components/ui/icons";
import { listMemberAccess, listTestimonials, moderateTestimonial, reviewMemberAccess, type Testimonial } from "@/lib/clinic/api";
import { uploadLibraryPdf } from "@/lib/clinic/library-upload";

type Filter = "pending" | "approved" | "rejected" | "all";

/** Web `/admin`. */
export default function AdminScreen() {
  const [rows, setRows] = useState<Testimonial[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const refresh = useCallback(async (f: Filter = filter) => {
    setLoading(true); setError(null);
    try { setRows(await listTestimonials(f)); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to load"); }
    finally { setLoading(false); }
  }, [filter]);
  useEffect(() => { void refresh(filter); }, [filter, refresh]);

  async function onModerate(id: string, action: "approve" | "reject") {
    setBusy(id);
    try {
      await moderateTestimonial(id, action);
      setRows((r) => r.filter((x) => x.id !== id));
      setFlash(`Testimonial ${action === "approve" ? "approved" : "rejected"}.`);
      setTimeout(() => setFlash(null), 2200);
    } catch (e) { setError(e instanceof Error ? e.message : "Action failed"); }
    finally { setBusy(null); }
  }

  function onSeed() {
    // The web only seeds when DEMO_BACKEND_ISOLATED is set; the live backend always refuses.
    setFlash("Mock writes are disabled in the live backend. Use an isolated demo backend.");
    setTimeout(() => setFlash(null), 3000);
  }

  const isForbidden = error?.toLowerCase().includes("forbidden");
  return (
    <WebPage>
      <V cls="px-6 pb-10 pt-6">
        <PageLogoRow>
          <V onPress={() => router.push("/(app)/choose")}><T cls="text-sm underline">← App areas</T></V>
          <T h cls="mt-4 text-2xl font-semibold">Administration</T>
        </PageLogoRow>
        <V cls="mb-8 mt-3"><T cls="text-sm text-muted-foreground">Review pending submissions and seed mock data for testing.</T></V>
        {!isForbidden && <>
          <LibraryUploadPanel onUpload={uploadLibraryPdf} />
          <Btn variant="outline" cls="mb-5 min-h-12 w-full rounded-full" onPress={() => router.push("/(app)/practitioner/care")}>Manage client care plans</Btn>
          <Btn variant="outline" cls="mb-5 min-h-12 w-full rounded-full" onPress={() => router.push("/(app)/clinic/library")}>Edit Library PDFs</Btn>
          <Btn variant="outline" cls="mb-5 min-h-12 w-full rounded-full" onPress={() => router.push("/(app)/clinic/monitoring")}>Check-in monitoring</Btn>
          <AdminAreaApprovalsView list={listMemberAccess} review={reviewMemberAccess} />
        </>}
        {flash && <V cls="mb-4 rounded-md border border-secondary bg-secondary/30 p-3"><T cls="text-sm text-foreground">{flash}</T></V>}
        {error && (
          <V cls="mb-4 rounded-md border border-primary/30 bg-primary/10 p-3">
            <T cls="text-sm text-primary">{error}</T>
            {isForbidden && <T cls="mt-3 text-xs text-primary/80">An administrator account is required to manage approvals.</T>}
          </V>
        )}
        {!isForbidden && <>
          <V cls="mb-6 flex-row flex-wrap items-center gap-2">
            {(["pending", "approved", "rejected", "all"] as Filter[]).map((f) => (
              <Btn key={f} variant={filter === f ? "default" : "outline"} size="sm" onPress={() => setFilter(f)}>{f[0]!.toUpperCase() + f.slice(1)}</Btn>
            ))}
            <V cls="ml-auto flex-row gap-2">
              <Btn size="sm" variant="outline" onPress={() => void refresh()} disabled={loading}><I as={RefreshCw} cls="size-3" /> Refresh</Btn>
              <Btn size="sm" variant="secondary" onPress={onSeed} disabled={busy === "seed"}><I as={Database} cls="size-3" />{busy === "seed" ? "Seeding…" : "Seed mock data"}</Btn>
            </V>
          </V>
          {loading ? <T cls="text-sm text-muted-foreground">Loading…</T> : rows.length === 0 ? (
            <V cls="rounded-xl border border-border bg-card p-10 shadow"><T cls="text-center text-sm text-muted-foreground">No {filter === "all" ? "" : filter} testimonials yet.</T>{filter === "pending" && <T cls="mt-3 text-center text-sm text-muted-foreground">Use <T cls="font-bold">Seed mock data</T> to create some for testing.</T>}</V>
          ) : (
            <V cls="space-y-4">
              {rows.map((t) => (
                <V key={t.id} cls="rounded-xl border border-border bg-card p-5 shadow">
                  <V cls="mb-2 flex-row items-start justify-between gap-4">
                    <V cls="flex-1">
                      <V cls="flex-row flex-wrap items-center gap-2">
                        <T cls="font-bold">{t.display_name ?? "Anonymous"}</T>
                        <V cls={`rounded-md border px-2.5 py-0.5 ${t.status === "approved" ? "border-transparent bg-primary" : t.status === "rejected" ? "border-transparent bg-destructive" : "border-transparent bg-secondary"}`}><T cls={`text-xs font-semibold ${t.status === "pending" ? "text-secondary-foreground" : "text-primary-foreground"}`}>{t.status}</T></V>
                        <V cls="flex-row items-center gap-0.5">{Array.from({ length: t.rating }).map((_, i) => <I key={i} as={Sparkles} cls="size-3 text-primary" />)}</V>
                      </V>
                      {t.headline ? <T cls="mt-1 text-sm font-medium">{t.headline}</T> : null}
                    </V>
                    <T cls="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</T>
                  </V>
                  <T cls="text-sm leading-relaxed text-foreground/90">{t.story}</T>
                  <V cls="mt-3 flex-row items-center justify-between">
                    <T cls="flex-1 text-xs text-muted-foreground">{t.permission_to_publish ? "✓ Permission to publish" : "✗ No publish permission"}</T>
                    {t.status === "pending" && (
                      <V cls="flex-row gap-2">
                        <Btn size="sm" variant="outline" onPress={() => void onModerate(t.id, "reject")} disabled={busy === t.id}><I as={X} cls="size-3" /> Reject</Btn>
                        <Btn size="sm" onPress={() => void onModerate(t.id, "approve")} disabled={busy === t.id}><I as={Check} cls="size-3" /> Approve</Btn>
                      </V>
                    )}
                  </V>
                </V>
              ))}
            </V>
          )}
        </>}
      </V>
    </WebPage>
  );
}
