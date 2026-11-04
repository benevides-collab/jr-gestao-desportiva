import type { MonthlyFeeStatus, PaymentMethod } from "@prisma/client";

export type CalendarFee = {
  id: string;
  referenceMonth: number;
  referenceYear: number;
  dueDate: string;
  amount: string;
  discountAmount: string;
  status: MonthlyFeeStatus;
  payments: Array<{ id: string; date: string; amount: string; method: PaymentMethod; notes: string | null }>;
};

export type PaymentCalendarEntry = {
  id: string;
  type: "due" | "payment";
  date: string;
  amountCents: number;
  discountCents: number;
  reference: string;
  status: MonthlyFeeStatus;
  method?: PaymentMethod;
  notes?: string | null;
};

export function moneyCents(value: string) {
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
}

export function paymentCalendarEntries(fees: CalendarFee[]): PaymentCalendarEntry[] {
  return fees.flatMap((fee): PaymentCalendarEntry[] => {
    const reference = `${String(fee.referenceMonth).padStart(2, "0")}/${fee.referenceYear}`;
    return [
      { id: `due-${fee.id}`, type: "due", date: fee.dueDate, amountCents: moneyCents(fee.amount), discountCents: moneyCents(fee.discountAmount), reference, status: fee.status },
      ...fee.payments.map((payment): PaymentCalendarEntry => ({ id: `payment-${payment.id}`, type: "payment", date: payment.date, amountCents: moneyCents(payment.amount), discountCents: 0, reference, status: fee.status, method: payment.method, notes: payment.notes })),
    ];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

export function calendarWeeks(month: string) {
  const first = new Date(`${month}-01T00:00:00.000Z`);
  const year = first.getUTCFullYear();
  const monthIndex = first.getUTCMonth();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<string | null> = Array.from({ length: first.getUTCDay() }, () => null);
  for (let day = 1; day <= days; day++) cells.push(`${month}-${String(day).padStart(2, "0")}`);
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
}

export function adjacentMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}
