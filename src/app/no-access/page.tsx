import { signOut } from "@/app/login/actions";

export default function NoAccessPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">No access yet</h1>
      <p>Your login works, but it has no staff role.</p>
      <form action={signOut}>
        <button className="btn btn-secondary">Sign out</button>
      </form>
    </main>
  );
}
