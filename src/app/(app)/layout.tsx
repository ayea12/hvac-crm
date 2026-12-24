import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { requireUser } from "@/lib/auth";
import { sectionsFor } from "@/lib/roles";

// The frame around every logged-in page. "(app)" in the folder name groups
// these pages without appearing in the web address.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <>
      <header className="flex flex-wrap items-center gap-4 border-b px-6 py-3">
        <strong>HVAC CRM</strong>
        <nav className="flex flex-wrap gap-4">
          {sectionsFor(user.role).map((section) => (
            <Link key={section.slug} href={`/${section.slug}`} className="underline">
              {section.label}
            </Link>
          ))}
        </nav>
        <span className="ml-auto text-sm">
          {user.fullName} ({user.role})
        </span>
        <form action={signOut}>
          <button className="rounded border px-3 py-1 text-sm">Sign out</button>
        </form>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </>
  );
}
