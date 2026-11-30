import { PersonalGreeting } from "@/components/PersonalGreeting";
import type { ReactNode } from "react";
import { ClipboardCheck, ClipboardList, Stethoscope, LayoutGrid, LockKeyhole } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PageLogoRow } from "@/components/BrandLogo";
import { ContactUsCard } from "@/components/ContactUsCard";
import { Button } from "@/components/ui/button";
import { canOpenClinicHub, formatCheckInDate } from "@/lib/clinic-availability";

export function ClinicView({
  onOpenIntake,
  onOpenCheckIn,
  onOpenCareHub,
  onAppAccess,
  headerStart,
  intakeSubmitted = false,
  nextCheckInDate = null,
  checkInOpen = false,
  uploads,
  displayName = "",
}: {
  pathologyUrl?: string | null;
  treatmentPlanUrl?: string | null;
  personalisedPodUrl?: string | null;
  onOpenIntake?: () => void;
  onOpenCheckIn?: () => void;
  onOpenCareHub?: () => void;
  onAppAccess?: () => void;
  headerStart?: ReactNode;
  intakeSubmitted?: boolean;
  nextCheckInDate?: string | null;
  checkInOpen?: boolean;
  uploads?: ReactNode;
  displayName?: string;
}) {
  const intakeCard = intakeSubmitted ? (
      <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-center gap-4">
          <span className="size-11 shrink-0 rounded-full bg-foreground flex items-center justify-center"><ClipboardList className="size-5 text-background" /></span>
          <span className="flex-1 min-w-0"><span className="block font-semibold text-sm">Intake form</span><span className="block text-xs text-muted-foreground mt-0.5">Complete</span></span>
          <span className="shrink-0 rounded-full bg-foreground px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-background">Complete</span>
        </div>
      </div>
  ) : (
      <div className="rounded-3xl bg-secondary/35 p-5 ring-1 ring-primary/15">
        <div className="flex items-center gap-2">
          <Stethoscope className="size-4 text-primary" />
          <p className="font-mono text-[10px] uppercase tracking-widest text-primary">Start here</p>
        </div>
        <p className="font-semibold mt-2 text-foreground">{intakeSubmitted ? "Intake form submitted" : "Complete your intake form"}</p>
        <p className="text-xs text-muted-foreground mt-1">Tell us about your health history, current concerns and goals so we can set good foundations now.</p>
        {onOpenIntake ? <Button className="mt-4 rounded-full" onClick={onOpenIntake}><ClipboardList className="size-4" /> {intakeSubmitted ? "View submitted intake" : "Open intake form"}</Button> : <Link
          to="/clinic/intake"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-xs font-semibold uppercase tracking-widest"
        >
          <ClipboardList className="size-4" /> {intakeSubmitted ? "View submitted intake" : "Open intake form"}
        </Link>}
      </div>
  );

  return (
    <div className="p-6 space-y-6">
      <header>
        <PageLogoRow>
          <div>
            {headerStart && <div className="mb-3">{headerStart}</div>}
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary">GOOD THINGS HAPPEN HERE</p>
            <PersonalGreeting heading name={displayName} />
          </div>
        </PageLogoRow>
        <p className="text-sm text-muted-foreground mt-3">Your health forms, results, treatment plan and personalised product details all in one place.</p>
      </header>

      {!intakeSubmitted && intakeCard}


      <div className="space-y-2">
        {!canOpenClinicHub(intakeSubmitted) ? (
          <Button disabled className="min-h-12 w-full rounded-2xl"><LockKeyhole className="size-4" /> Open Feel Good Hub</Button>
        ) : onOpenCareHub ? (
          <Button className="min-h-12 w-full rounded-2xl" onClick={onOpenCareHub}>Open Feel Good Hub</Button>
        ) : (
          <Button asChild className="min-h-12 w-full rounded-2xl"><Link to="/clinic/care">Open Feel Good Hub</Link></Button>
        )}
        {!canOpenClinicHub(intakeSubmitted) && <p className="text-center text-xs text-muted-foreground">Unlocks once your intake form is completed and submitted.</p>}
      </div>


      <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-center gap-4">
          <span className="size-11 shrink-0 rounded-full bg-primary flex items-center justify-center">
            <ClipboardCheck className="size-5 text-primary-foreground" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-sm">Check-in form</span>
            <span className="block text-xs text-muted-foreground mt-0.5">
              {nextCheckInDate ? `Next to complete: ${formatCheckInDate(nextCheckInDate)}` : "Complete your intake to set your next check-in date."}
            </span>
          </span>
        </div>
        {!checkInOpen ? <Button disabled className="mt-4 w-full rounded-full"><ClipboardCheck className="size-4" /> {nextCheckInDate ? "Locked until next check-in" : "Locked until intake is submitted"}</Button> : onOpenCheckIn ? <Button className="mt-4 w-full rounded-full" onClick={onOpenCheckIn}><ClipboardCheck className="size-4" /> Open check-in form</Button> : <Link
          to="/clinic/check-in"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-xs font-semibold uppercase tracking-widest"
        >
          <ClipboardCheck className="size-4" /> Open check-in form
        </Link>}
      </div>

      {intakeSubmitted && intakeCard}

      {uploads}
      <ContactUsCard className="mt-12" />
      {onAppAccess ? <Button variant="outline" className="min-h-12 w-full rounded-full" onClick={onAppAccess}><LayoutGrid className="size-4" /> Access areas</Button> : <Button asChild variant="outline" className="min-h-12 w-full rounded-full"><Link to="/app"><LayoutGrid className="size-4" /> Access areas</Link></Button>}
    </div>
  );
}
