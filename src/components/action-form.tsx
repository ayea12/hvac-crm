"use client";

import { startTransition, useActionState, useEffect, useId, useRef } from "react";

export type FormState = { error: string; saved: number };
export type FormAction = (previous: FormState, formData: FormData) => Promise<FormState>;

const looks = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-danger",
  dangerOutline: "btn-danger-outline",
};

// A form that shows an error message and a busy button. Used by every add,
// edit and delete form.
export function ActionForm({
  action,
  submitLabel,
  clearOnSave = false,
  confirmMessage,
  danger = false,
  secondary = false,
  small = false,
  children,
}: {
  action: FormAction;
  submitLabel: string;
  clearOnSave?: boolean; // empty the fields after adding something
  confirmMessage?: string; // ask "are you sure?" first
  danger?: boolean;
  secondary?: boolean;
  small?: boolean;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { error: "", saved: 0 });
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (clearOnSave && state.saved) formRef.current?.reset();
  }, [clearOnSave, state.saved]);

  // Sending the data ourselves keeps what you typed if saving fails.
  function send() {
    const data = new FormData(formRef.current!);
    startTransition(() => formAction(data));
  }

  // A delete button with no boxes above it starts as a quiet outline; the solid
  // red button is inside the "are you sure?" window.
  const look = danger ? (children ? "danger" : "dangerOutline") : secondary ? "secondary" : "primary";

  return (
    <form
      ref={formRef}
      className={`flex flex-col ${children ? "w-full max-w-4xl gap-4" : "gap-2"}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirmMessage) dialogRef.current?.showModal();
        else send();
      }}
    >
      {children}
      {state.error && (
        <p role="alert" className="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`btn self-start ${small ? "btn-sm" : ""} ${looks[look]}`}>
        {pending && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
        {pending ? "Working..." : submitLabel}
      </button>

      {confirmMessage && (
        <dialog
          ref={dialogRef}
          aria-labelledby={titleId}
          className="m-auto w-[min(92vw,26rem)] rounded-xl border bg-white p-5 text-left shadow-xl backdrop:bg-slate-900/50"
        >
          <h2 id={titleId} className="section-title">{submitLabel}?</h2>
          <p className="mt-2 text-sm text-slate-600">{confirmMessage}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" autoFocus className="btn btn-secondary" onClick={() => dialogRef.current?.close()}>
              Go back
            </button>
            <button
              type="button"
              className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
              onClick={() => {
                dialogRef.current?.close();
                send();
              }}
            >
              Yes, continue
            </button>
          </div>
        </dialog>
      )}
    </form>
  );
}
