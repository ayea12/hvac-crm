import { markLost, renewContract } from "@/app/(app)/renewals/actions";
import { ActionForm } from "@/components/action-form";
import { Disclosure } from "@/components/ui";

export function RenewalButtons({ id, lost = false }: { id: string; lost?: boolean }) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      <ActionForm action={renewContract.bind(null, id)} submitLabel="Renew" small />
      {!lost && (
        <Disclosure title="Mark as lost" icon="missed">
          <ActionForm action={markLost.bind(null, id)} submitLabel="Save as lost" danger small>
            <label className="field">
              Reason
              <input name="reason" required maxLength={500} className="sm:min-w-56" />
            </label>
          </ActionForm>
        </Disclosure>
      )}
    </div>
  );
}
