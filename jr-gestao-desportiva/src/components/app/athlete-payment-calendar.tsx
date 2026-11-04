"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency, monthlyFeeStatusLabel, paymentMethodLabel } from "@/lib/finance";
import { adjacentMonth, calendarWeeks, paymentCalendarEntries, type CalendarFee } from "@/lib/payment-calendar";

const dateLabel = (date: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00.000Z`));

export function AthletePaymentCalendar({ fees, today }: { fees: CalendarFee[]; today: string }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const entries = useMemo(() => paymentCalendarEntries(fees), [fees]);
  const monthEntries = entries.filter((entry) => entry.date.startsWith(`${month}-`));
  const payments = monthEntries.filter((entry) => entry.type === "payment");
  const paidCents = payments.reduce((sum, entry) => sum + entry.amountCents, 0);
  const visible = selectedDay ? monthEntries.filter((entry) => entry.date === selectedDay) : monthEntries;
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00.000Z`));
  function changeMonth(value: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value) || Number(value.slice(0, 4)) < 100) return;
    setMonth(value);
    setSelectedDay(null);
  }

  return (
    <Card>
      <CardHeader><CardTitle>Calendário financeiro</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-2">
            <Label htmlFor="payment-calendar-month">Mês do histórico</Label>
            <Input id="payment-calendar-month" type="month" value={month} min="0100-01" max="9999-12" onChange={(event) => changeMonth(event.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="icon" aria-label="Mês anterior" onClick={() => changeMonth(adjacentMonth(month, -1))}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
            <Button type="button" variant="secondary" onClick={() => changeMonth(today.slice(0, 7))}>Mês atual</Button>
            <Button type="button" variant="secondary" size="icon" aria-label="Próximo mês" onClick={() => changeMonth(adjacentMonth(month, 1))}><ChevronRight className="size-4" aria-hidden="true" /></Button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
          <div className="rounded-md bg-emerald-50 p-3"><p className="text-sm text-emerald-800">Pago em {monthLabel}</p><p className="text-xl font-black text-emerald-900">{formatCurrency(paidCents / 100)}</p></div>
          <div className="rounded-md bg-zinc-50 p-3"><p className="text-sm text-zinc-600">Pagamentos registrados no mês</p><p className="text-xl font-black text-zinc-950">{payments.length}</p></div>
        </div>
        <p className="text-sm text-zinc-600">Selecione um dia para consultar os detalhes. Os vencimentos exibem o valor lançado na contribuição.</p>
        <div className="flex flex-wrap gap-3 text-xs font-semibold"><span className="text-amber-800">Vencimento · valor lançado</span><span className="text-emerald-800">Pagamento · valor recebido</span></div>
        <div className="overflow-x-auto pb-2" tabIndex={0} aria-label="Calendário com rolagem horizontal">
          <table className="w-full min-w-[630px] table-fixed border-separate border-spacing-1" aria-label={`Calendário financeiro de ${monthLabel}`}>
            <thead><tr>{["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => <th key={day} scope="col" className="py-2 text-center text-xs font-bold text-zinc-600">{day}</th>)}</tr></thead>
            <tbody>{calendarWeeks(month).map((week, row) => <tr key={row}>{week.map((date, column) => {
              if (!date) return <td key={column} />;
              const dayEntries = monthEntries.filter((entry) => entry.date === date);
              const paid = dayEntries.filter((entry) => entry.type === "payment").reduce((sum, entry) => sum + entry.amountCents, 0);
              const due = dayEntries.filter((entry) => entry.type === "due");
              const selected = selectedDay === date;
              return <td key={date} className="align-top"><button type="button" onClick={() => setSelectedDay(selected ? null : date)} aria-pressed={selected} aria-label={`${dateLabel(date)}, ${dayEntries.length} registro(s)`} className={`flex min-h-28 w-full flex-col gap-1 rounded-md border p-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-jr-red ${selected ? "border-jr-red bg-jr-red/5" : "border-zinc-200 bg-white hover:bg-zinc-50"}`}>
                <span className={`font-black ${date === today ? "text-jr-red" : "text-zinc-800"}`}>{Number(date.slice(8))}{date === today ? " · Hoje" : ""}</span>
                {due.map((entry) => <span key={entry.id} className="rounded bg-amber-50 p-1 text-[11px] font-semibold text-amber-900">Valor {formatCurrency(entry.amountCents / 100)}<span className="block text-[10px]">{monthlyFeeStatusLabel(entry.status)}</span></span>)}
                {dayEntries.some((entry) => entry.type === "payment") ? <span className="rounded bg-emerald-50 p-1 text-[11px] font-semibold text-emerald-900">Pago {formatCurrency(paid / 100)}</span> : null}
              </button></td>;
            })}</tr>)}</tbody>
          </table>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-zinc-950">{selectedDay ? `Registros de ${dateLabel(selectedDay)}` : `Histórico de ${monthLabel}`}</h3>
            {selectedDay ? <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedDay(null)}>Ver mês completo</Button> : null}
          </div>
          {visible.length === 0 ? <p className="text-sm text-zinc-600">Nenhum vencimento ou pagamento registrado {selectedDay ? "neste dia" : "neste mês"}.</p> : visible.map((entry) => <div key={entry.id} className={`rounded-md border p-3 text-sm ${entry.type === "payment" ? "border-emerald-200 bg-emerald-50" : "border-zinc-200 bg-zinc-50"}`}>
            <div className="flex flex-wrap justify-between gap-2"><p className="font-bold">{entry.type === "payment" ? "Pagamento" : "Vencimento"} · {dateLabel(entry.date)}</p><p className="font-black">{formatCurrency(entry.amountCents / 100)}</p></div>
            <p className="mt-1 text-zinc-700">Competência: {entry.reference}{entry.type === "due" ? ` · ${monthlyFeeStatusLabel(entry.status)}` : ` · ${paymentMethodLabel(entry.method)}`}</p>
            {entry.type === "due" && entry.discountCents > 0 ? <p className="mt-1 text-zinc-700">Desconto: {formatCurrency(entry.discountCents / 100)} · Valor líquido: {formatCurrency(Math.max(0, entry.amountCents - entry.discountCents) / 100)}</p> : null}
            {entry.notes ? <p className="mt-1 text-zinc-600">{entry.notes}</p> : null}
          </div>)}
        </div>
      </CardContent>
    </Card>
  );
}
