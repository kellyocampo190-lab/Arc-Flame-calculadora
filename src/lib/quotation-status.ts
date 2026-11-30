export const quotationStatuses = ["draft", "sent", "accepted", "rejected", "expired"] as const;

export function isPastExpiry(status: string, expiryDate: string | null) {
  if (!expiryDate || (status !== "draft" && status !== "sent")) return false;
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  return expiryDate < today;
}
