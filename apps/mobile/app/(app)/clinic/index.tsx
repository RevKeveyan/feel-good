import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { getMyClinicFormStatus } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";
import { twColors } from "@/lib/tw";

/** Web `/clinic`: sends the client to the Hub once the intake is submitted, otherwise to the forms. */
export default function ClinicIndex() {
  useEffect(() => {
    void getMyClinicFormStatus()
      .then((status) => router.replace(status.intakeSubmitted ? "/(app)/clinic/care" : "/(app)/clinic/forms"))
      .catch((error) => { notify.error(error instanceof Error ? error.message : "Unable to open Clinic."); router.replace("/(app)/choose"); });
  }, []);
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: twColors.background }}><ActivityIndicator color="#000" /></View>;
}
