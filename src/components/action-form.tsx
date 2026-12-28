"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";

export type FormState = { error: string; saved: number };
export type FormAction = (previous: FormState, formData: FormData) => Promise<FormState>;

// A form that shows an error message and a busy button. Used by every add,
// edit and delete form.
export function ActionForm({
  action,
  submitLabel,
  clearOnSave = false,
  confirmMessage,
  danger = false,
  children,
}: {
  action: FormAction;
  submitLabel: string;
  clearOnSave?: boolean; // empty the fields after adding something
  confirmMessage?: string; // ask "are you sure?" first
  danger?: boolean;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { error: "", saved: 0 });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (clearOnSave && state.saved) formRef.current?.reset();
  }, [clearOnSave, state.saved]);

  return (
    <form
      ref={formRef}
      className="flex max-w-md flex-col gap-2"
      // Sending the data ourselves keeps what you typed if saving fails.
      onSubmit={(event) => {
        event.preventDefault();
        if (confirmMessage && !window.confirm(confirmMessage)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {children}
      {state.error && (
        <p role="alert" className="text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={`self-start rounded px-3 py-1 text-white disabled:opacity-50 ${danger ? "bg-red-700" : "bg-blue-700"}`}
      >
        {pending ? "Working..." : submitLabel}
      </button>
    </form>
  );
}
