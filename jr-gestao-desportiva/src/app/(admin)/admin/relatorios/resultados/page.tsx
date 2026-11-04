import { redirect } from "next/navigation";
import Link from "next/link";
import { FilterActions, ReportPageHeader, SelectFilter } from "@/components/app/report-components";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/athletes";
import { medalLabel } from "@/lib/competitions";
import { loadCompetitionEventResults } from "@/lib/competition-event-results";
import { canViewCompetitionReports } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";

export default async function ResultsReport({ searchParams }: { searchParams: Promise<{ atleta?: string; prova?: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canViewCompetitionReports(user.role)) redirect("/acesso-negado");
  const query = await searchParams;
  const [rows, athletes, events] = await Promise.all([
    loadCompetitionEventResults(user, query.atleta, query.prova),
    getPrisma().athlete.findMany({ select: { id: true, fullName: true }, orderBy: { fullName: "asc" } }),
    getPrisma().sportEvent.findMany({ include: { modality: true }, orderBy: [{ modality: { name: "asc" } }, { name: "asc" }] }),
  ]);
  const params = new URLSearchParams();
  if (query.atleta) params.set("atleta", query.atleta);
  if (query.prova) params.set("prova", query.prova);
  return <div className="space-y-6">
    <ReportPageHeader title="Resultados por atleta e prova" description="Consulte os resultados, as colocações e as medalhas com o nome e a data de cada competição." exportHref={`/admin/relatorios/resultados/exportar?${params}`} />
    <Card><CardContent className="pt-5"><form className="grid gap-4 md:grid-cols-2">
      <SelectFilter label="Atleta" name="atleta" value={query.atleta ?? ""} options={[{ value: "", label: "Todos os atletas" }, ...athletes.map((athlete) => ({ value: athlete.id, label: athlete.fullName }))]} />
      <SelectFilter label="Prova" name="prova" value={query.prova ?? ""} options={[{ value: "", label: "Todas as provas" }, ...events.map((event) => ({ value: event.id, label: `${event.modality.name} — ${event.name}` }))]} />
      <FilterActions clearHref="/admin/relatorios/resultados" />
    </form></CardContent></Card>
    <Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-zinc-100 text-xs uppercase text-zinc-600"><tr>{["Atleta", "Competição", "Data", "Modalidade", "Prova", "Resultado", "Colocação", "Medalha"].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-zinc-200">{rows.map((row) => <tr key={row.id}>
      <td className="px-4 py-3"><Link href={`/admin/atletas/${row.competitionAthlete.athleteId}?aba=competicoes`}>{row.competitionAthlete.athlete.fullName}</Link></td>
      <td className="px-4 py-3"><Link href={`/admin/competicoes/${row.competitionAthlete.competitionId}`}>{row.competitionAthlete.competition.name}</Link></td>
      <td className="px-4 py-3">{formatDate(row.competitionAthlete.competition.startsAt)}</td><td className="px-4 py-3">{row.sportEvent.modality.name}</td><td className="px-4 py-3">{row.sportEvent.name}</td><td className="px-4 py-3">{row.result ?? "-"}</td><td className="px-4 py-3">{row.placement ?? "-"}</td><td className="px-4 py-3">{medalLabel(row.medal)}</td>
    </tr>)}</tbody></table>{!rows.length ? <p className="p-5 text-sm text-zinc-600">Nenhum resultado por prova encontrado para os filtros selecionados.</p> : null}</CardContent></Card>
  </div>;
}
