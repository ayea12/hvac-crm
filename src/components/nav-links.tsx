"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Runs in the browser so it can highlight the page you are on.
export function NavLinks({ items }: { items: { slug: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
      {items.map((item) => {
        const on = path === `/${item.slug}` || path.startsWith(`/${item.slug}/`);
        return (
          <Link
            key={item.slug}
            href={`/${item.slug}`}
            aria-current={on ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${on ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
