// The input boxes, shared by the "add" and "edit" forms.
function Field({ label, name, value, required, type = "text" }: {
  label: string; name: string; value?: string | null; required?: boolean; type?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      {label}
      <input name={name} type={type} required={required} defaultValue={value ?? ""} className="rounded border px-2 py-1" />
    </label>
  );
}

export type Customer = { id: string; name: string; type: "home" | "business"; email: string | null; phone: string | null; notes: string | null };
export type Equipment = { id: string; type: string; brand: string | null; model: string | null; serial_number: string | null };
export type Property = { id: string; label: string; address: string; equipment: Equipment[] };

export function CustomerFields({ customer }: { customer?: Customer }) {
  return (
    <>
      <Field label="Name" name="name" value={customer?.name} required />
      <label className="flex flex-col gap-1">
        Type
        <select name="type" defaultValue={customer?.type ?? "home"} className="rounded border bg-transparent px-2 py-1">
          <option value="home">Home</option>
          <option value="business">Business</option>
        </select>
      </label>
      <Field label="Email" name="email" type="email" value={customer?.email} />
      <Field label="Phone" name="phone" value={customer?.phone} />
      <label className="flex flex-col gap-1">
        Notes
        <textarea name="notes" defaultValue={customer?.notes ?? ""} className="rounded border px-2 py-1" />
      </label>
    </>
  );
}

export function PropertyFields({ property }: { property?: Property }) {
  return (
    <>
      <Field label="Label (e.g. Main shop)" name="label" value={property?.label} required />
      <Field label="Address" name="address" value={property?.address} required />
    </>
  );
}

export function EquipmentFields({ equipment }: { equipment?: Equipment }) {
  return (
    <>
      <Field label="Type (e.g. Boiler)" name="type" value={equipment?.type} required />
      <Field label="Brand" name="brand" value={equipment?.brand} />
      <Field label="Model" name="model" value={equipment?.model} />
      <Field label="Serial number" name="serial_number" value={equipment?.serial_number} />
    </>
  );
}
