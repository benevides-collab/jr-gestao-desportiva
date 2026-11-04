import { redirect } from "next/navigation";
import { saveSportEvent } from "./actions";
import { getCurrentUser } from "@/lib/auth";
import { canManageCompetitions, canViewCompetitions } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function SportEventsPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canViewCompetitions(user.role)) redirect("/acesso-negado");
  const canManage = canManageCompetitions(user.role);
  const query = await searchParams;
  const [events, modalities] = await Promise.all([
    getPrisma().sportEvent.findMany({ include: { modality: true }, orderBy: [{ modality: { name: "asc" } }, { name: "asc" }] }),
    getPrisma().modality.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);
  return <div className="space-y-6">
    <div><h1 className="text-2xl font-black text-zinc-950 sm:text-3xl">Provas</h1><p className="mt-2 text-sm text-zinc-600">Cadastre as provas de cada modalidade para vinculá-las aos atletas e registrar resultados.</p></div>
    {query.erro ? <p role="alert" className="text-sm font-semibold text-jr-red">{query.erro === "duplicada" ? "Já existe uma prova com este nome nesta modalidade." : "Preencha o nome e a modalidade."}</p> : null}
    {canManage ? <Card><CardHeader><CardTitle>Nova prova</CardTitle></CardHeader><CardContent><form action={saveSportEvent} className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
      <div className="space-y-2"><Label htmlFor="event-name">Nome da prova</Label><Input id="event-name" name="name" required placeholder="Ex.: 100 metros" /></div>
      <div className="space-y-2"><Label htmlFor="event-modality">Modalidade</Label><select id="event-modality" name="modalityId" required className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm"><option value="">Selecione</option>{modalities.map((modality) => <option key={modality.id} value={modality.id}>{modality.name}</option>)}</select></div>
      <Button type="submit">Cadastrar prova</Button>
    </form></CardContent></Card> : null}
    <Card><CardHeader><CardTitle>Provas cadastradas</CardTitle></CardHeader><CardContent className="space-y-3">
      {events.map((event) => <div key={event.id} className="rounded-md border border-zinc-200 p-4"><p className="mb-3 text-sm font-semibold text-zinc-600">{event.modality.name}</p>{canManage ? <form action={saveSportEvent} className="flex flex-wrap items-center gap-3"><input type="hidden" name="id" value={event.id} /><Input name="name" aria-label={`Nome da prova ${event.name}`} defaultValue={event.name} required className="min-w-0 flex-1" /><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={event.isActive} />Ativa</label><Button type="submit" variant="secondary">Salvar</Button></form> : <p className="font-bold">{event.name}{event.isActive ? "" : " · Inativa"}</p>}</div>)}
      {!events.length ? <p className="text-sm text-zinc-600">Nenhuma prova cadastrada.</p> : null}
    </CardContent></Card>
  </div>;
}
