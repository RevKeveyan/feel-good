import { useEffect, useState } from "react";
import { greetingForHour } from "@/lib/greeting";

export function PersonalGreeting({ name, heading = false }: { name: string; heading?: boolean }) {
  const [greeting, setGreeting] = useState("Welcome");
  useEffect(() => {
    const update = () => setGreeting(greetingForHour(new Date().getHours()));
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, []);
  const first = name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : "";
  if (heading) return <h1 className="mt-1 font-display text-3xl italic tracking-tight">{greeting}{first}</h1>;
  return <p className="mt-3 text-sm text-muted-foreground">{greeting}{name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ""}.</p>;
}