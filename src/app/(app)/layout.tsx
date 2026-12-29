import { signOut } from "@/app/login/actions";
import { Icon } from "@/components/icons";
import { NavLinks } from "@/components/nav-links";
import { Avatar } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { sectionsFor } from "@/lib/roles";

// The frame around every logged-in page: a white sidebar on wide screens, a
// white top bar on phones and tablets. The menu only lists what this role may open.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const items = sectionsFor(user.role).map(({ slug, label }) => ({ slug, label }));

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="flex flex-wrap items-center gap-3 border-b bg-white p-3 lg:border-r lg:border-b-0 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-6 lg:overflow-y-auto lg:p-4">
        <div className="flex items-center gap-3 lg:px-2 lg:pt-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Icon name="logo" />
          </span>
          <p className="leading-tight">
            <span className="block text-base font-bold tracking-tight">HVAC CRM</span>
            <span className="hidden text-xs text-slate-500 sm:block">Maintenance</span>
          </p>
        </div>

        <div className="order-last w-full lg:order-none">
          <NavLinks items={items} />
        </div>

        <div className="ml-auto flex items-center gap-3 lg:mt-auto lg:ml-0 lg:flex-col lg:items-stretch lg:border-t lg:pt-4">
          <div className="flex items-center gap-3 lg:px-2">
            <span className="hidden sm:block"><Avatar name={user.fullName} /></span>
            <div className="min-w-0 text-sm leading-tight">
              <p className="truncate font-medium">{user.fullName}</p>
              <p className="text-xs capitalize text-slate-500">{user.role}</p>
            </div>
          </div>
          <form action={signOut}>
            <button className="flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Icon name="signout" className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-3 sm:p-4 lg:p-6">{children}</main>
    </div>
  );
}
