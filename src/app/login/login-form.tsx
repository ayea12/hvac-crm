"use client";

// "use client" means this component also runs in the browser, so it can show
// an error message and a busy button without reloading the page.
import { useActionState } from "react";
import { signIn } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, {
    error: "",
    email: "",
  });

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <label className="field">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          defaultValue={state.email}
          
        />
      </label>
      <label className="field">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          
        />
      </label>
      {state.error && (
        <p role="alert" className="alert">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
