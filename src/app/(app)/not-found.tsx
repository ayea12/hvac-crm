import { EmptyState } from "@/components/ui";

// Shown for a record that doesn't exist, or one you may not see.
export default function NotFound() {
  return (
    <div className="page">
      <div className="card">
        <EmptyState icon="search" title="We couldn't find that" hint="It may have been removed, or you may not have access to it. Use the menu to carry on." />
      </div>
    </div>
  );
}
