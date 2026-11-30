import { ScrollView } from "react-native";
import { MindsetLibrary } from "@/components/MindsetLibrary";
import { Screen } from "@/components/ui";
import { V } from "@/components/tw";
import { ChallengeNavigationButton, SettingsFooter } from "@/components/web/common";

/** Web `/mindset`. */
export default function MindsetScreen() {
  return (
    <Screen edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <MindsetLibrary />
        <V cls="pt-6"><ChallengeNavigationButton destination="today" /></V>
        <V cls="-mx-6"><SettingsFooter /></V>
      </ScrollView>
    </Screen>
  );
}
