import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// A Supabase connection for code that runs on the server. It reads the login
// from cookies, so every database request is made AS that user and the access
// rules (RLS) apply. It uses the publishable key, never the secret key.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Pages are not allowed to write cookies. That is fine, because
            // src/proxy.ts refreshes the login before pages run.
          }
        },
      },
    },
  );
}
