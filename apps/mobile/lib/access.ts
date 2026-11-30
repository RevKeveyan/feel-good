import type { Profile } from "@feelgood/shared";
import { supabase } from "@/lib/supabase";
import { accessMap, getAppAccess } from "@/lib/clinic/api";
import type { AccessStatus, AppArea } from "@/lib/clinic/area-access";

export type AccessProfile = Pick<
  Profile,
  "id" | "display_name" | "onboarding_completed_at" | "challenge_start_date"
>;

/** Same shape the web `/app` route builds from `getAppAccess()`. */
export type AccessState = {
  profile: AccessProfile | null;
  access: Partial<Record<AppArea, AccessStatus>>;
  isAdmin: boolean;
  isPractitioner: boolean;
};

export async function fetchAccessProfile(): Promise<AccessProfile | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, onboarding_completed_at, challenge_start_date")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: String(data.id ?? auth.user.id),
    display_name: (data.display_name as string | null) ?? null,
    onboarding_completed_at: (data.onboarding_completed_at as string | null) ?? null,
    challenge_start_date: String(data.challenge_start_date ?? new Date().toISOString().slice(0, 10)),
  };
}

export async function fetchAccessState(): Promise<AccessState> {
  const [profile, app] = await Promise.all([
    fetchAccessProfile(),
    getAppAccess().catch(() => ({ access: [], isAdmin: false, isPractitioner: false })),
  ]);
  return { profile, access: accessMap(app), isAdmin: app.isAdmin, isPractitioner: app.isPractitioner };
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data, error } = await supabase.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
  if (error) return false;
  return data === true;
}

export { requestAreaAccess } from "@/lib/clinic/api";
