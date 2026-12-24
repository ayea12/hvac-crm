import { notFound } from "next/navigation";
import { requireRole, requireUser } from "@/lib/auth";
import { sections } from "@/lib/roles";

// A temporary page for sections we have not built yet. "[section]" matches any
// word in the address. A real folder, such as team/, takes priority over it.
export default async function PlaceholderPage({ params }: PageProps<"/[section]">) {
  await requireUser();
  const { section: slug } = await params;
  const section = sections.find((item) => item.slug === slug);
  if (!section) notFound();
  await requireRole(section.roles);

  return (
    <>
      <h1 className="text-2xl font-semibold">{section.label}</h1>
      <p className="mt-2">Coming in a later phase.</p>
    </>
  );
}
