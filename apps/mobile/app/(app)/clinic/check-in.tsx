import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { MonthlyCheckInFormView } from "@/components/web/MonthlyCheckInForm";
import { WebPage, type ScrollRef } from "@/components/web/common";

type ScrollRefTarget = NonNullable<ScrollRef["current"]>;
import { getMyMonthlyCheckIns, saveMonthlyCheckInDraft, submitMonthlyCheckIn, type MyMonthlyCheckIns } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";

/** Web `/clinic/check-in`. */
export default function MonthlyCheckInScreen() {
  const scrollRef = useRef<ScrollRefTarget>(null);
  const [data, setData] = useState<MyMonthlyCheckIns | null>(null);
  const refetch = useCallback(async () => setData(await getMyMonthlyCheckIns()), []);
  useFocusEffect(useCallback(() => {
    void refetch().catch((e) => { notify.error(e instanceof Error ? e.message : "Unable to load your check-in history."); router.replace("/(app)/choose"); });
  }, [refetch]));
  return (
    <WebPage scrollRef={scrollRef}>
      {data && <MonthlyCheckInFormView data={data} scrollRef={scrollRef} refetch={refetch} saveDraft={saveMonthlyCheckInDraft} submit={submitMonthlyCheckIn} />}
    </WebPage>
  );
}
