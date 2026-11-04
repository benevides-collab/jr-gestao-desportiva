export const bulkPaymentMethods = [
  { value: "pix", label: "Pix" },
  { value: "bank_transfer", label: "Transferência" },
  { value: "cash", label: "Dinheiro" },
] as const;

export function parsePaymentAmount(input: string) {
  const raw = input.trim();
  let normalized: string;
  if (/^\d+\.\d{1,2}$/.test(raw)) normalized = raw;
  else if (/^\d+(?:\.\d{3})*(?:,\d{1,2})?$/.test(raw)) normalized = raw.replace(/\./g, "").replace(",", ".");
  else throw new Error("invalid-bulk-payment");
  const [whole, fraction = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 9999999999) throw new Error("invalid-bulk-payment");
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

export function parseBulkPayments(formData: FormData) {
  const monthRaw = String(formData.get("referenceMonth") ?? "");
  const yearRaw = String(formData.get("referenceYear") ?? "");
  const referenceMonth = Number(monthRaw);
  const referenceYear = Number(yearRaw);
  if (!/^\d{1,2}$/.test(monthRaw) || referenceMonth < 1 || referenceMonth > 12 || !/^\d{4}$/.test(yearRaw) || referenceYear < 1900) throw new Error("invalid-bulk-payment");
  const ids = [...new Set(formData.getAll("athleteId").map(String))];
  if (!ids.length) throw new Error("invalid-bulk-payment");
  const rows = ids.map((athleteId) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(athleteId)) throw new Error("invalid-bulk-payment");
    const amount = parsePaymentAmount(String(formData.get(`amount:${athleteId}`) ?? ""));
    const rawDate = String(formData.get(`paidAt:${athleteId}`) ?? "");
    const paidAt = new Date(`${rawDate}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || !Number.isFinite(paidAt.getTime()) || paidAt.toISOString().slice(0, 10) !== rawDate) throw new Error("invalid-bulk-payment");
    const method = bulkPaymentMethods.find((option) => option.value === formData.get(`method:${athleteId}`))?.value;
    if (!method) throw new Error("invalid-bulk-payment");
    return { athleteId, amount, paidAt, method };
  });
  return { referenceMonth, referenceYear, rows };
}
