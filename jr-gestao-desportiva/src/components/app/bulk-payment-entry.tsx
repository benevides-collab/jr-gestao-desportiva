"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

import { registerBulkMonthlyPayments } from "@/app/(admin)/admin/mensalidades/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bulkPaymentMethods } from "@/lib/bulk-payments";
import { athleteStatusLabels } from "@/lib/athletes";

function SavePayments({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={disabled || pending}>{pending ? "Registrando..." : "Registrar pagamentos selecionados"}</Button>;
}

export function BulkPaymentEntry({ athletes, today, batchId, initialStatus = "all" }: { athletes: Array<{ id: string; name: string; status: string; statusValue: string; amount: string }>; today: string; batchId: string; initialStatus?: string }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialStatus in athleteStatusLabels ? initialStatus : "all");
  const [selected, setSelected] = useState<string[]>([]);
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const matches = (name: string) => normalize(name).includes(normalize(search));
  const visible = (athlete: typeof athletes[number]) => matches(athlete.name) && (status === "all" || athlete.statusValue === status);
  return (
    <Card>
      <CardHeader><CardTitle>Lançar pagamentos dos atletas</CardTitle></CardHeader>
      <CardContent>
        <form action={registerBulkMonthlyPayments} className="space-y-5">
          <input type="hidden" name="batchId" value={batchId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="bulk-month">Mês da contribuição</Label><Input id="bulk-month" name="referenceMonth" type="number" min={1} max={12} defaultValue={Number(today.slice(5, 7))} required /></div>
            <div className="space-y-2"><Label htmlFor="bulk-year">Ano da contribuição</Label><Input id="bulk-year" name="referenceYear" type="number" min={1900} max={9999} defaultValue={Number(today.slice(0, 4))} required /></div>
          </div>
          <p className="text-sm text-zinc-600">Selecione os atletas e informe o valor recebido, a data e a forma de pagamento de cada um. Os valores serão registrados na competência escolhida.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="bulk-search">Buscar atleta</Label><Input id="bulk-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Digite o nome do atleta" /></div>
            <div className="space-y-2"><Label htmlFor="bulk-status">Status do atleta</Label><select id="bulk-status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-950"><option value="all">Todos os status</option>{Object.entries(athleteStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
          </div>
          <p className="text-sm font-semibold text-zinc-700" aria-live="polite">{athletes.filter(visible).length} atletas na busca · {selected.length} selecionados no lote</p>
          <p className="text-xs text-zinc-600">Os atletas selecionados permanecem no lote ao alterar os filtros.</p>
          <div className="max-h-[65vh] overflow-y-auto rounded-md border border-zinc-200">
            {athletes.map((athlete) => {
              const checked = selected.includes(athlete.id);
              return <div key={athlete.id} hidden={!visible(athlete)} className="space-y-3 border-b border-zinc-200 p-4 last:border-b-0">
                <label className="flex min-h-11 items-center gap-3 text-sm font-bold text-zinc-950">
                  <input type="checkbox" name="athleteId" value={athlete.id} checked={checked} onChange={() => setSelected((current) => checked ? current.filter((id) => id !== athlete.id) : [...current, athlete.id])} className="size-4 rounded border-zinc-300 accent-jr-red" aria-expanded={checked} aria-controls={`bulk-fields-${athlete.id}`} />
                  <span>{athlete.name}<span className="ml-2 text-xs font-normal text-zinc-500">{athlete.status}</span></span>
                </label>
                <fieldset id={`bulk-fields-${athlete.id}`} disabled={!checked} hidden={!checked}>
                  <legend className="sr-only">Pagamento de {athlete.name}</legend>
                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="space-y-2"><Label htmlFor={`bulk-amount-${athlete.id}`}>Valor pago</Label><Input id={`bulk-amount-${athlete.id}`} name={`amount:${athlete.id}`} inputMode="decimal" placeholder="0,00" defaultValue={athlete.amount} required /></div>
                    <div className="space-y-2"><Label htmlFor={`bulk-date-${athlete.id}`}>Data do pagamento</Label><Input id={`bulk-date-${athlete.id}`} name={`paidAt:${athlete.id}`} type="date" defaultValue={today} required /></div>
                    <div className="space-y-2"><Label htmlFor={`bulk-method-${athlete.id}`}>Forma de pagamento</Label><select id={`bulk-method-${athlete.id}`} name={`method:${athlete.id}`} defaultValue="pix" required className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-950">{bulkPaymentMethods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}</select></div>
                  </div>
                </fieldset>
              </div>;
            })}
          </div>
          {selected.length > 0 ? <p className="text-sm text-zinc-600">Atletas selecionados: {athletes.filter((athlete) => selected.includes(athlete.id)).map((athlete) => athlete.name).join(", ")}.</p> : null}
          <div className="flex justify-end"><SavePayments disabled={selected.length === 0} /></div>
        </form>
      </CardContent>
    </Card>
  );
}
