"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import { LinkPending } from "@/components/link-pending";

// Runs in the browser so it can highlight the page you are on.
export function NavLinks({ items }: { items: { slug: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="grid grid-cols-3 gap-1 sm:flex sm:flex-wrap lg:flex-col lg:flex-nowrap">
      {items.map((item) => {
        const on = path === `/${item.slug}` || path.startsWith(`/${item.slug}/`);
        return (
          <Link
            key={item.slug}
            href={`/${item.slug}`}
            aria-current={on ? "page" : undefined}
            className={`flex flex-col items-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-medium sm:flex-row sm:gap-2.5 sm:px-3 sm:text-sm lg:py-2.5 ${on ? "bg-blue-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
          >
            <Icon name={item.slug as IconName} className={`h-[18px] w-[18px]`} />
            {item.label}
            <LinkPending />
          </Link>
        );
      })}
    </nav>
  );
}
