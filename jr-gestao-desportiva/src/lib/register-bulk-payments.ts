import type { DatabaseTransaction } from "@/lib/prisma";

import type { parseBulkPayments } from "@/lib/bulk-payments";
import { moneyCents } from "@/lib/payment-calendar";

export async function applyBulkMonthlyPayments(tx: DatabaseTransaction, userId: string, batchId: string, batch: ReturnType<typeof parseBulkPayments>) {
  const athletes = await tx.athlete.findMany({
    where: { id: { in: batch.rows.map((row) => row.athleteId) } },
    select: { id: true, guardians: { where: { isFinancialGuardian: true }, select: { guardianId: true }, orderBy: { createdAt: "asc" }, take: 1 } },
  });
  if (athletes.length !== batch.rows.length) throw new Error("invalid-bulk-payment");
  let created = 0;
  let skipped = 0;
  for (const row of batch.rows) {
    const receiptCode = `bulk:${batchId}:${row.athleteId}`;
    if (await tx.payment.findFirst({ where: { receiptCode }, select: { id: true } })) {
      skipped++;
      continue;
    }
    const key = { athleteId: row.athleteId, referenceMonth: batch.referenceMonth, referenceYear: batch.referenceYear };
    let fee = await tx.monthlyFee.findUnique({ where: { athleteId_referenceMonth_referenceYear: key } });
    if (!fee) {
      fee = await tx.monthlyFee.create({ data: {
        ...key,
        amount: row.amount,
        dueDate: row.paidAt,
        financialGuardianId: athletes.find((athlete) => athlete.id === row.athleteId)?.guardians[0]?.guardianId,
      } });
    }
    await tx.payment.create({ data: { monthlyFeeId: fee.id, amount: row.amount, paidAt: row.paidAt, method: row.method, recordedByUserId: userId, receiptCode } });
    if (fee.status !== "exempt" && fee.status !== "canceled") {
      const payments = await tx.payment.findMany({ where: { monthlyFeeId: fee.id }, select: { amount: true } });
      const total = Math.max(0, moneyCents(fee.amount.toFixed(2)) - moneyCents(fee.discountAmount.toFixed(2)));
      const paid = payments.reduce((sum, payment) => sum + moneyCents(payment.amount.toFixed(2)), 0);
      const status = total === 0 ? "exempt" : paid >= total ? "paid" : paid > 0 ? "partial" : "open";
      await tx.monthlyFee.update({ where: { id: fee.id }, data: { status } });
    }
    created++;
  }
  return { created, skipped };
}
