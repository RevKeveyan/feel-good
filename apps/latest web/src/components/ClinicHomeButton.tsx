import { Home } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

/**
 * Bottom "home" control shared by every Clinic screen.
 * Signed-in screens link to the Feel Good Hub; preview screens pass a callback
 * so the button stays inside the local preview instead of touching client records.
 */
export function ClinicHomeButton({ onHome, className = "" }: { onHome?: () => void; className?: string }) {
  const inner = (
    <>
      <Home className="size-4" /> Feel Good Hub
    </>
  );
  if (onHome) {
    return (
      <div className={className}>
        <Button variant="outline" className="min-h-12 w-full rounded-full" onClick={onHome}>
          {inner}
        </Button>
      </div>
    );
  }
  return (
    <div className={className}>
      <Button asChild variant="outline" className="min-h-12 w-full rounded-full">
        <Link to="/clinic/care">{inner}</Link>
      </Button>
    </div>
  );
}
