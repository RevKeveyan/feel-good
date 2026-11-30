import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { ClinicIntakeFormView } from "@/components/web/ClinicIntakeForm";
import { WebPage, type ScrollRef } from "@/components/web/common";

type ScrollRefTarget = NonNullable<ScrollRef["current"]>;
import { getMyClinicIntake, saveClinicIntakeDraft, submitClinicIntake, type MyClinicIntake } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";

/** Web `/clinic/intake`. */
export default function ClinicIntakeScreen() {
  const scrollRef = useRef<ScrollRefTarget>(null);
  const [data, setData] = useState<MyClinicIntake | null>(null);
  const refetch = useCallback(async () => setData(await getMyClinicIntake()), []);
  useFocusEffect(useCallback(() => {
    void refetch().catch((e) => { notify.error(e instanceof Error ? e.message : "Unable to load your intake form."); router.replace("/(app)/choose"); });
  }, [refetch]));
  return (
    <WebPage scrollRef={scrollRef}>
      {data && <ClinicIntakeFormView data={data} scrollRef={scrollRef} saveDraft={saveClinicIntakeDraft} submit={submitClinicIntake} refetch={refetch} onComplete={() => router.replace("/(app)/clinic/care")} />}
    </WebPage>
  );
}
