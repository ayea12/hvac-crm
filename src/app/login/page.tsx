import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
      <div className="card flex w-full max-w-sm flex-col items-center gap-5">
        <h1 className="text-xl font-bold">HVAC CRM</h1>
        <LoginForm />
      </div>
      <p className="text-sm opacity-70">Portfolio project with dummy data only.</p>
    </main>
  );
}
