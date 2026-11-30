import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Btn, I, T, V } from "@/components/tw";
import { ClinicalReviewQueueView } from "@/components/web/ClinicalReviewQueue";
import { WebPage } from "@/components/web/common";
import { ShieldAlert } from "@/components/ui/icons";
import { getClinicalReviewQueue, submitClinicalReview, type ReviewQueue } from "@/lib/clinic/api";

/** Web `/practitioner`. */
export default function PractitionerScreen() {
  const [data, setData] = useState<ReviewQueue | null>(null);
  const [error, setError] = useState("");
  const refetch = useCallback(async () => setData(await getClinicalReviewQueue()), []);
  useFocusEffect(useCallback(() => { void refetch().catch((e) => setError(e instanceof Error ? e.message : String(e))); }, [refetch]));
  if (error) {
    const forbidden = error.includes("Forbidden");
    return (
      <WebPage>
        <V cls="px-6 py-16">
          <V cls="w-full rounded-3xl border border-border bg-card p-8 items-center shadow-sm">
            <V cls="mb-5"><I as={ShieldAlert} size={40} cls="text-primary" /></V>
            <T cls="font-heading text-2xl font-semibold text-center">{forbidden ? "Practitioner access required" : "Unable to open the review queue"}</T>
            <T cls="mt-3 text-sm leading-6 text-muted-foreground text-center">{forbidden ? "This workspace is only available to authorised practitioners and administrators." : "Please try again. If the problem continues, return to your app areas."}</T>
            <Btn cls="mt-6 rounded-full" onPress={() => router.replace("/(app)/choose")}>Back to app areas</Btn>
          </V>
        </V>
      </WebPage>
    );
  }
  return <WebPage>{data && <ClinicalReviewQueueView data={data} refetch={refetch} review={submitClinicalReview} />}</WebPage>;
}
