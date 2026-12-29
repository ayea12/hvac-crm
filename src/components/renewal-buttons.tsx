import { markLost, renewContract } from "@/app/(app)/renewals/actions";
import { ActionForm } from "@/components/action-form";

export function RenewalButtons({ id, lost = false }: { id: string; lost?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <ActionForm action={renewContract.bind(null, id)} submitLabel="Renew" />
      {!lost && (
        <details>
          <summary className="cursor-pointer text-sm underline">Mark as lost</summary>
          <div className="mt-2">
            <ActionForm action={markLost.bind(null, id)} submitLabel="Save as lost" danger>
              <label className="flex flex-col gap-1">
                Reason
                <input name="reason" required maxLength={500} className="rounded border px-2 py-1" />
              </label>
            </ActionForm>
          </div>
        </details>
      )}
    </div>
  );
}
