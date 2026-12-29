import { Icon } from "@/components/icons";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col lg:flex-row">
      <div className="flex flex-col justify-center gap-6 bg-blue-600 p-8 text-white lg:w-2/5 lg:p-14">
        <p className="flex items-center gap-3 text-lg font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-blue-600"><Icon name="logo" /></span>
          HVAC CRM
        </p>
        <div>
          <p className="text-2xl font-semibold tracking-tight lg:text-3xl">Maintenance contracts, visits and renewals in one place.</p>
          <p className="mt-3 text-sm text-white/90">For office staff and technicians.</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-slate-50 p-6">
        <div className="card flex w-full max-w-sm flex-col gap-5 !p-7">
          <div>
            <h1 className="text-xl font-semibold">Sign in</h1>
            <p className="muted">Use your staff email and password.</p>
          </div>
          <LoginForm />
        </div>
        <p className="muted">Portfolio project with dummy data only.</p>
      </div>
    </main>
  );
}
