import { useEffect, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { notify, type Toast } from "@/lib/notify";
import { I, T, V } from "@/components/tw";
import { CheckCircle2, Info, ShieldAlert } from "@/components/ui/icons";

/** Sonner `position="top-center"` look: white card, hairline border, soft shadow, 14px text. */
export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  const insets = useSafeAreaInsets();
  useEffect(() => notify.subscribe(setItems), []);
  if (!items.length) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 8, left: 16, right: 16, gap: 8, zIndex: 1000 }}>
      {items.map((t) => (
        <V key={t.id} cls="flex-row items-start gap-2 rounded-lg border border-border bg-card p-4 shadow-lg">
          <I as={t.kind === "success" ? CheckCircle2 : t.kind === "error" ? ShieldAlert : Info} cls={`size-4 ${t.kind === "error" ? "text-primary" : "text-foreground"}`} />
          <V cls="flex-1 min-w-0">
            <T cls="text-sm font-medium">{t.title}</T>
            {t.description ? <T cls="text-sm text-muted-foreground">{t.description}</T> : null}
          </V>
        </V>
      ))}
    </View>
  );
}
