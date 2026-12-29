import { signOut } from "@/app/login/actions";
import { NavLinks } from "@/components/nav-links";
import { requireUser } from "@/lib/auth";
import { sectionsFor } from "@/lib/roles";

// The frame around every logged-in page: a sidebar on wide screens, a top bar
// on phones. The menu only lists what this role may open.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const items = sectionsFor(user.role).map(({ slug, label }) => ({ slug, label }));

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-3 border-b bg-white p-3 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:gap-6 md:border-r md:border-b-0 md:p-5">
        <p className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden className="h-3 w-3 rounded-sm bg-blue-600" />
          HVAC CRM
        </p>
        <NavLinks items={items} />
        <div className="flex items-center justify-between gap-3 md:mt-auto md:flex-col md:items-stretch md:border-t md:pt-4">
          <div className="text-sm">
            <p className="font-medium">{user.fullName}</p>
            <p className="capitalize text-slate-500">{user.role}</p>
          </div>
          <form action={signOut}>
            <button className="btn btn-secondary w-full">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
