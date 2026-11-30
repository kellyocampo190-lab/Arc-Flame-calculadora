"use client";

import { useActionState } from "react";
import { updateQuotationStatus } from "@/app/quotations/actions";
import { quotationStatuses } from "@/lib/quotation-status";

export function QuotationStatusForm({ id, status }: { id: string; status: string }) {
  const [message, action, pending] = useActionState(updateQuotationStatus.bind(null, id, status), "");
  return (
    <form action={action} className="mt-5 flex flex-wrap items-end gap-3">
      <label className="text-sm font-semibold text-stone-700">
        Quotation status
        <select name="status" defaultValue={status} key={status}
          className="mt-1 block rounded-lg border border-stone-300 bg-white px-3 py-2">
          {quotationStatuses.map(value => (
            <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
          ))}
        </select>
      </label>
      <button disabled={pending} className="rounded-lg bg-amber-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
        {pending ? "Saving…" : "Save status"}
      </button>
      <span role="status" className="self-center text-sm">{message}</span>
    </form>
  );
}
