import { signOut } from "@/app/login/actions";
import { EmptyState } from "@/components/ui";

export default function NoAccessPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 p-6">
      <div className="card w-full max-w-sm">
        <h1 className="sr-only">No access yet</h1>
        <EmptyState icon="team" title="No access yet" hint="Your login works, but it has no staff role.">
          <form action={signOut} className="mt-2">
            <button className="btn btn-secondary">Sign out</button>
          </form>
        </EmptyState>
      </div>
    </main>
  );
}
