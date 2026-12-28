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
  const box = "rounded border px-2 py-1";
  return (
    <>
      <label className="flex flex-col gap-1">
        Start date (runs for 12 months)
        <input name="start_date" type="date" required defaultValue={contract?.start_date} className={box} />
      </label>
      <label className="flex flex-col gap-1">
        Visits per property per year
        <input name="visits_per_year" type="number" min={1} max={12} required defaultValue={contract?.visits_per_year ?? 2} className={box} />
      </label>
      <label className="flex flex-col gap-1">
        Price for the year (USD)
        <input name="price" type="number" min={0} step="0.01" required defaultValue={contract?.price} className={box} />
      </label>
      <fieldset className="flex flex-col gap-1">
        <legend>Properties covered</legend>
        {properties.map((p) => (
          <label key={p.id} className="flex gap-2">
            <input type="checkbox" name="property" value={p.id} defaultChecked={covered.includes(p.id)} />
            {p.label} ({p.address})
          </label>
        ))}
      </fieldset>
    </>
  );
}
