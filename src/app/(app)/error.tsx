"use client";

import { EmptyState } from "@/components/ui";

// Shown if a page fails to load, for example when the database can't be reached.
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="page">
      <div className="card">
        <EmptyState icon="alert" title="Something went wrong" hint="We couldn't load this page. Your data has not been changed.">
          <button onClick={() => retry()} className="btn btn-primary mt-2">Try again</button>
        </EmptyState>
      </div>
    </div>
  );
}
