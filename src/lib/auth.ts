import { redirect } from "next/navigation";
import { cache } from "react";
import { homeFor, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; fullName: string; role: Role };

// Who is logged in? Sends visitors to /login if nobody is.
// "cache" means we only ask once while building a single page.
export const requireUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();

  // getClaims checks that the login token is genuine.
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  if (!profile) redirect("/no-access");

  return { id, fullName: profile.full_name, role: profile.role as Role };
});

// Use at the top of a page that only some roles may open.
export async function requireRole(allowed: Role[]) {
  const user = await requireUser();
  if (!allowed.includes(user.role)) redirect(homeFor(user.role));
  return user;
}
