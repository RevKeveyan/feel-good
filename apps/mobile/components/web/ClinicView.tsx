import { useState, type ReactNode } from "react";
import { Linking } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { Btn, I, PageLogoRow, T, V } from "@/components/tw";
import { ContactUsCard, PersonalGreeting } from "@/components/web/common";
import { ClipboardCheck, ClipboardList, FileText, ImageIcon, LayoutGrid, LockKeyhole, Stethoscope, Upload, X } from "@/components/ui/icons";
import { canOpenClinicHub, formatCheckInDate } from "@/lib/clinic/clinic-availability";
import { validateClientFile } from "@/lib/clinic/client-uploads";

/** Web `components/ClinicView.tsx`. */
export function ClinicView({
  onOpenIntake, onOpenCheckIn, onOpenCareHub, onAppAccess, headerStart,
  intakeSubmitted = false, nextCheckInDate = null, checkInOpen = false, uploads, displayName = "",
}: {
  onOpenIntake?: () => void;
  onOpenCheckIn?: () => void;
  onOpenCareHub?: () => void;
  onAppAccess?: () => void;
  headerStart?: ReactNode;
  intakeSubmitted?: boolean;
  nextCheckInDate?: string | null;
  checkInOpen?: boolean;
  uploads?: ReactNode;
  displayName?: string;
}) {
  const openIntake = onOpenIntake ?? (() => router.push("/(app)/clinic/intake"));
  const intakeCard = intakeSubmitted ? (
    <V cls="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <V cls="flex-row items-center gap-4">
        <V cls="size-11 shrink-0 rounded-full bg-foreground items-center justify-center"><I as={ClipboardList} cls="size-5 text-background" /></V>
        <V cls="flex-1 min-w-0"><T cls="font-semibold text-sm">Intake form</T><T cls="text-xs text-muted-foreground mt-0.5">Complete</T></V>
        <V cls="shrink-0 rounded-full bg-foreground px-3 py-1"><T cls="text-[10px] font-semibold uppercase tracking-widest text-background">Complete</T></V>
      </V>
    </V>
  ) : (
    <V cls="rounded-3xl bg-secondary/35 p-5 ring-1 ring-primary/15">
      <V cls="flex-row items-center gap-2">
        <I as={Stethoscope} cls="size-4 text-primary" />
        <T cls="font-mono text-[10px] uppercase tracking-widest text-primary">Start here</T>
      </V>
      <T cls="font-semibold mt-2 text-foreground">Complete your intake form</T>
      <T cls="text-xs text-muted-foreground mt-1">Tell us about your health history, current concerns and goals so we can set good foundations now.</T>
      <V cls="mt-4 flex-row">
        <Btn cls="rounded-full" onPress={openIntake}><I as={ClipboardList} cls="size-4" /> Open intake form</Btn>
      </V>
    </V>
  );

  return (
    <V cls="p-6 space-y-6">
      <V>
        <PageLogoRow>
          {headerStart && <V cls="mb-3">{headerStart}</V>}
          <T cls="font-mono text-[10px] uppercase tracking-widest text-primary">GOOD THINGS HAPPEN HERE</T>
          <PersonalGreeting heading name={displayName} />
        </PageLogoRow>
        <T cls="text-sm text-muted-foreground mt-3">Your health forms, results, treatment plan and personalised product details all in one place.</T>
      </V>

      {!intakeSubmitted && intakeCard}

      <V cls="space-y-2">
        {!canOpenClinicHub(intakeSubmitted) ? (
          <Btn disabled cls="min-h-12 w-full rounded-2xl"><I as={LockKeyhole} cls="size-4" /> Open Feel Good Hub</Btn>
        ) : (
          <Btn cls="min-h-12 w-full rounded-2xl" onPress={onOpenCareHub ?? (() => router.push("/(app)/clinic/care"))}>Open Feel Good Hub</Btn>
        )}
        {!canOpenClinicHub(intakeSubmitted) && <T cls="text-center text-xs text-muted-foreground">Unlocks once your intake form is completed and submitted.</T>}
      </V>

      <V cls="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <V cls="flex-row items-center gap-4">
          <V cls="size-11 shrink-0 rounded-full bg-primary items-center justify-center"><I as={ClipboardCheck} cls="size-5 text-primary-foreground" /></V>
          <V cls="flex-1 min-w-0">
            <T cls="font-semibold text-sm">Check-in form</T>
            <T cls="text-xs text-muted-foreground mt-0.5">{nextCheckInDate ? `Next to complete: ${formatCheckInDate(nextCheckInDate)}` : "Complete your intake to set your next check-in date."}</T>
          </V>
        </V>
        {!checkInOpen
          ? <Btn disabled cls="mt-4 w-full rounded-full"><I as={ClipboardCheck} cls="size-4" /> {nextCheckInDate ? "Locked until next check-in" : "Locked until intake is submitted"}</Btn>
          : <Btn cls="mt-4 w-full rounded-full" onPress={onOpenCheckIn ?? (() => router.push("/(app)/clinic/check-in"))}><I as={ClipboardCheck} cls="size-4" /> Open check-in form</Btn>}
      </V>

      {intakeSubmitted && intakeCard}

      {uploads}
      <ContactUsCard cls="mt-12" />
      <Btn variant="outline" cls="min-h-12 w-full rounded-full" onPress={onAppAccess ?? (() => router.push("/(app)/choose"))}><I as={LayoutGrid} cls="size-4" /> Access areas</Btn>
    </V>
  );
}

export type ClientUpload = { id: string; file_name: string; url?: string };
export type PickedFile = { uri: string; name: string; size: number; type: string };
type QueueItem = { id: string; file: PickedFile; status: "ready" | "uploading" | "uploaded" | "failed"; error?: string };

function guessType(name: string, mime?: string | null) {
  if (mime) return mime;
  const ext = name.toLowerCase().split(".").pop();
  return ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "heic" ? "image/heic" : ext === "heif" ? "image/heif" : "image/jpeg";
}

/** Web `components/ClientUploads.tsx`. */
export function ClientUploads({ files, onUpload, preview = false }: { files: ClientUpload[]; onUpload: (file: PickedFile) => Promise<unknown>; preview?: boolean }) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pending = queue.filter((item) => item.status !== "uploaded");

  async function choose() {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true, type: ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] });
    if (result.canceled) return;
    const errors: string[] = [];
    const valid: QueueItem[] = [];
    for (const asset of result.assets) {
      const file: PickedFile = { uri: asset.uri, name: asset.name, size: asset.size ?? 0, type: guessType(asset.name, asset.mimeType) };
      const error = validateClientFile(file);
      if (error) errors.push(`${file.name}: ${error}`);
      else valid.push({ id: `${Date.now()}-${Math.random()}`, file, status: "ready" });
    }
    setQueue((previous) => [...previous.filter((item) => item.status !== "uploaded"), ...valid]);
    setMessage(errors.join(" "));
  }

  async function upload() {
    setBusy(true);
    setMessage("");
    let completed = 0;
    for (const item of pending) {
      setQueue((previous) => previous.map((row) => row.id === item.id ? { ...row, status: "uploading", error: undefined } : row));
      try {
        await onUpload(item.file);
        completed++;
        setQueue((previous) => previous.map((row) => row.id === item.id ? { ...row, status: "uploaded" } : row));
      } catch (error) {
        setQueue((previous) => previous.map((row) => row.id === item.id ? { ...row, status: "failed", error: error instanceof Error ? error.message : "Upload failed. Try again." } : row));
      }
    }
    setMessage(`${completed} of ${pending.length} files ${preview ? "added in preview" : "uploaded"}.`);
    setBusy(false);
  }

  return (
    <V cls="border-t border-border pt-6">
      <V cls="flex-row items-center justify-between gap-3"><T cls="font-heading text-lg font-semibold">Your documents</T><T cls="shrink-0 text-xs text-muted-foreground">{files.length} total</T></V>
      <T cls="mt-2 text-xs leading-5 text-muted-foreground">PDFs or photos, up to 20 MB each. {preview ? "Sample files stay in this preview." : "Private files shared with your care team. Fictional test files only until Australian storage is ready."}</T>
      <Btn variant="outline" disabled={busy} cls="mt-4 min-h-12 w-full rounded-full" onPress={() => void choose()}><I as={Upload} cls="size-4" /> Choose PDFs or photos</Btn>
      {queue.length > 0 && (
        <V cls="mt-4 space-y-2">
          <T cls="text-xs font-semibold">{busy ? `Uploading ${queue.filter((item) => item.status === "uploaded").length + 1} of ${queue.length}` : `${pending.length} files ready to upload`}</T>
          {queue.map((item) => (
            <V key={item.id} cls="flex-row items-center gap-3 rounded-lg border border-border bg-card p-3">
              <I as={FileText} cls="size-4 shrink-0 text-primary" />
              <V cls="min-w-0 flex-1"><T cls="text-sm">{item.file.name}</T><T cls="text-xs text-muted-foreground">{item.error ?? item.status}</T></V>
              {!busy && item.status !== "uploaded" && <Btn variant="ghost" size="icon" accessibilityLabel={`Remove ${item.file.name}`} onPress={() => setQueue((previous) => previous.filter((row) => row.id !== item.id))}><I as={X} cls="size-4" /></Btn>}
            </V>
          ))}
        </V>
      )}
      {pending.length > 0 && <Btn disabled={busy} cls="mt-3 min-h-12 w-full rounded-full" onPress={() => void upload()}>{busy ? "Uploading" : `Upload ${pending.length} ${pending.length === 1 ? "file" : "files"}`}</Btn>}
      {message ? <T cls="mt-3 text-xs leading-5">{message}</T> : null}
      <V cls="mt-4 space-y-2">
        {files.map((file) => (
          <V key={file.id} cls="flex-row items-center gap-3 rounded-lg border border-border bg-card p-3">
            <I as={file.file_name.toLowerCase().endsWith(".pdf") ? FileText : ImageIcon} cls="size-4 shrink-0 text-primary" />
            <T cls="min-w-0 flex-1 text-sm">{file.file_name}</T>
            {file.url && <Btn size="sm" variant="outline" onPress={() => void Linking.openURL(file.url!)}>View</Btn>}
          </V>
        ))}
      </V>
    </V>
  );
}
