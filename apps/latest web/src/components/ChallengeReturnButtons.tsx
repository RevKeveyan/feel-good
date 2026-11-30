import { Link } from "@tanstack/react-router";
import { Home, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ChallengeReturnButtonsProps = {
  onAppAccess?: () => void;
  onFeelGoodHub?: () => void;
  hideAppAccess?: boolean;
  hideFeelGoodHub?: boolean;
  appAccessLabel?: string;
};

export function ChallengeReturnButtons({ onAppAccess, onFeelGoodHub, hideAppAccess = false, hideFeelGoodHub = false, appAccessLabel = "App access" }: ChallengeReturnButtonsProps) {
  const classes = "w-full rounded-full text-xs font-semibold";
  return (
    <nav aria-label="Return navigation" className="grid gap-3 px-6 pb-2 pt-6">
      {!hideAppAccess && (onAppAccess ? (
        <Button variant="outline" className={classes} onClick={onAppAccess}><LayoutGrid /> {appAccessLabel}</Button>
      ) : (
        <Button variant="outline" className={classes} asChild><Link to="/app"><LayoutGrid /> {appAccessLabel}</Link></Button>
      ))}
      {!hideFeelGoodHub && (onFeelGoodHub ? (
        <Button variant="outline" className={classes} onClick={onFeelGoodHub}><Home /> Feel Good Hub</Button>
      ) : (
        <Button variant="outline" className={classes} asChild><Link to="/clinic"><Home /> Feel Good Hub</Link></Button>
      ))}
    </nav>
  );
}