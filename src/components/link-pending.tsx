"use client";

import { useLinkStatus } from "next/link";

// Put inside a <Link>: while the next page is loading, a thin bar moves across
// the top of the screen.
export function LinkPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span role="status" className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-sky-100">
      <span className="loading-bar block h-full w-1/3 bg-sky-500" />
      <span className="sr-only">Loading</span>
    </span>
  );
}
