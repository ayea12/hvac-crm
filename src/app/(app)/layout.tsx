import { signOut } from "@/app/login/actions";
import { Icon } from "@/components/icons";
import { NavLinks } from "@/components/nav-links";
import { Avatar } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { sectionsFor } from "@/lib/roles";

// The frame around every logged-in page: a navy sidebar on wide screens, a
// navy top bar on phones and tablets. The menu only lists what this role may open.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const items = sectionsFor(user.role).map(({ slug, label }) => ({ slug, label }));

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="on-navy flex flex-wrap items-center gap-3 bg-navy p-3 text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-6 lg:overflow-y-auto lg:p-4">
        <div className="flex items-center gap-3 lg:px-2 lg:pt-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400 text-navy">
            <Icon name="logo" />
          </span>
          <p className="leading-tight">
            <span className="block text-base font-bold tracking-tight">HVAC CRM</span>
            <span className="hidden text-xs text-slate-400 sm:block">Maintenance</span>
          </p>
        </div>

        <div className="order-last w-full lg:order-none">
          <NavLinks items={items} />
        </div>

        <div className="ml-auto flex items-center gap-3 lg:mt-auto lg:ml-0 lg:flex-col lg:items-stretch lg:border-t lg:border-white/10 lg:pt-4">
          <div className="flex items-center gap-3 lg:px-2">
            <span className="hidden sm:block"><Avatar name={user.fullName} onNavy /></span>
            <div className="min-w-0 text-sm leading-tight">
              <p className="truncate font-medium">{user.fullName}</p>
              <p className="text-xs capitalize text-slate-400">{user.role}</p>
            </div>
          </div>
          <form action={signOut}>
            <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10">
              <Icon name="signout" className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
