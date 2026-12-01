import { T, V } from "@/components/tw";

type Props = {
  tabs: string[];
  active: string;
  onChange: (tab: string) => void;
};

export function PillTab({ tabs, active, onChange }: Props) {
  return (
    <V cls="flex-row w-full rounded-full bg-card p-1 ring-1 ring-foreground/5">
      {tabs.map((tab) => {
        const isActive = tab === active;
        return (
          <V
            key={tab}
            onPress={() => onChange(tab)}
            selected={isActive}
            cls={`flex-1 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-widest ${isActive ? "bg-foreground text-background" : "text-muted-foreground"}`}
          >
            <T cls="text-center">{tab}</T>
          </V>
        );
      })}
    </V>
  );
}
