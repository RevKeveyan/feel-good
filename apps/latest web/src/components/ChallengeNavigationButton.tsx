import { Link } from "@tanstack/react-router";
import { CalendarDays, LayoutGrid, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  destination: "/all-days" | "/today" | "/app";
  onClick?: () => void;
};

export function ChallengeNavigationButton({ destination, onClick }: Props) {
  const label = destination === "/all-days" ? "All days" : destination === "/today" ? "Today's dashboard" : "App access";
  const Icon = destination === "/all-days" ? CalendarDays : destination === "/today" ? Home : LayoutGrid;
  const content = <><Icon />{label}</>;
  return onClick ? (
    <Button variant="outline" className="w-full rounded-full text-xs font-semibold" onClick={onClick}>{content}</Button>
  ) : (
    <Button variant="outline" className="w-full rounded-full text-xs font-semibold" asChild><Link to={destination}>{content}</Link></Button>
  );
}