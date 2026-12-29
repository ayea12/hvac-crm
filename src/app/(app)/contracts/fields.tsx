export type PropertyChoice = { id: string; label: string; address: string };

export function ContractFields({
  properties,
  covered,
  contract,
}: {
  properties: PropertyChoice[];
  covered: string[];
  contract?: { start_date: string; visits_per_year: number; price: number };
}) {
  return (
    <>
      <div className="grid items-end gap-4 sm:grid-cols-3">
        <label className="field">
          Start date (runs for 12 months)
          <input name="start_date" type="date" required defaultValue={contract?.start_date} />
        </label>
        <label className="field">
          Visits per property per year
          <input name="visits_per_year" type="number" min={1} max={12} required defaultValue={contract?.visits_per_year ?? 2} />
        </label>
        <label className="field">
          Price for the year (USD)
          <input name="price" type="number" min={0} step="0.01" required defaultValue={contract?.price} />
        </label>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Properties covered</legend>
        {properties.map((p) => (
          <label key={p.id} className="flex items-start gap-3 rounded-lg border bg-white p-3 text-sm has-checked:border-blue-600 has-checked:bg-blue-50">
            <input type="checkbox" name="property" value={p.id} defaultChecked={covered.includes(p.id)} />
            <span><strong className="font-medium">{p.label}</strong> <span className="text-slate-500">({p.address})</span></span>
          </label>
        ))}
      </fieldset>
    </>
  );
}
