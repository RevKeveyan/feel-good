import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import { router } from "expo-router";
import { CLINIC_DOC_LABELS, CLINIC_DOC_TYPES, type ClinicDocType } from "@feelgood/shared";
import { Btn, I, PageLogoRow, T, V } from "@/components/tw";
import { FileText, LayoutGrid } from "@/components/ui/icons";
import { ContactUsCard, WebPage } from "@/components/web/common";
import { ClinicFormsUnavailableError, getMyClinicFormStatus } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";
import { supabase } from "@/lib/supabase";
import { twColors } from "@/lib/tw";

const DOCUMENT_KINDS: Record<ClinicDocType, string> = {
  pathology: "pathology",
  treatment: "treatment_plan",
  supplements: "personalised_pod",
};

/** Web `/clinic`: sends the client to the Hub once the intake is submitted, otherwise to the forms. */
export default function ClinicIndex() {
  const [showDocuments, setShowDocuments] = useState(false);
  useEffect(() => {
    let active = true;
    void getMyClinicFormStatus()
      .then((status) => {
        if (active) router.replace(status.intakeSubmitted ? "/(app)/clinic/care" : "/(app)/clinic/forms");
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ClinicFormsUnavailableError) {
          setShowDocuments(true);
          return;
        }
        notify.error(error instanceof Error ? error.message : "Unable to open Clinic.");
        router.replace("/(app)/choose");
      });
    return () => { active = false; };
  }, []);
  if (showDocuments) return <ClinicDocuments />;
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: twColors.background }}><ActivityIndicator color="#000" /></View>;
}

function ClinicDocuments() {
  const [paths, setPaths] = useState<Partial<Record<ClinicDocType, string>> | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: auth, error } = await supabase.auth.getUser();
      if (error || !auth.user) throw new Error("Sign in to view your Clinic documents.");
      const [documents, legacy] = await Promise.all([
        supabase.from("client_documents").select("kind, storage_path").eq("user_id", auth.user.id).in("kind", Object.values(DOCUMENT_KINDS)),
        supabase.from("clinic_documents").select("doc_type, storage_path").eq("user_id", auth.user.id),
      ]);
      if (documents.error && legacy.error) throw new Error("Unable to load your Clinic documents.");

      const available: Partial<Record<ClinicDocType, string>> = {};
      for (const type of CLINIC_DOC_TYPES) {
        const path = documents.data?.find((row) => row.kind === DOCUMENT_KINDS[type])?.storage_path
          ?? legacy.data?.find((row) => row.doc_type === type)?.storage_path;
        if (path) available[type] = path;
      }
      if (active) setPaths(available);
    }
    void load().catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, []);

  async function openPDF(path: string) {
    try {
      const { data, error } = await supabase.storage.from("clinic-docs").createSignedUrl(path, 120);
      if (error || !data?.signedUrl) throw new Error("Unable to open this document.");
      await Linking.openURL(data.signedUrl);
    } catch {
      notify.error("Unable to open this document.");
    }
  }

  return (
    <WebPage>
      <V cls="space-y-4 p-6">
        <PageLogoRow><T h cls="font-display text-2xl">Clinic</T></PageLogoRow>
        <T cls="text-sm text-muted-foreground">Clinic forms are currently unavailable. You can still open your Clinic PDFs.</T>
        {loadError && <T cls="text-sm text-destructive">Unable to load your Clinic documents.</T>}
        {!paths && !loadError && <ActivityIndicator color={twColors.foreground} />}
        {paths && CLINIC_DOC_TYPES.map((type) => {
          const path = paths[type];
          return (
            <Btn
              key={type}
              variant="outline"
              cls="h-auto min-h-12 w-full justify-start rounded-full"
              disabled={!path}
              onPress={() => path && void openPDF(path)}
            >
              <I as={FileText} size={16} />
              <V cls="flex-1">
                <T>{CLINIC_DOC_LABELS[type]}</T>
                {!path && <T cls="text-xs font-normal">Not uploaded</T>}
              </V>
            </Btn>
          );
        })}
        <ContactUsCard cls="mt-6" />
        <Btn variant="outline" cls="min-h-12 w-full rounded-full" onPress={() => router.replace("/(app)/choose")}>
          <I as={LayoutGrid} /> App areas
        </Btn>
      </V>
    </WebPage>
  );
}
