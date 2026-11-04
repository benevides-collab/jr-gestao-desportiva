import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/athletes";
import { medalLabel } from "@/lib/competitions";
import { loadCompetitionEventResults } from "@/lib/competition-event-results";
import { canViewCompetitionReports } from "@/lib/permissions";
import { csvResponse } from "@/lib/reports";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canViewCompetitionReports(user.role)) return new Response("Acesso negado.", { status: 403 });
  const params = new URL(request.url).searchParams;
  const records = await loadCompetitionEventResults(user, params.get("atleta") ?? "", params.get("prova") ?? "");
  return csvResponse("resultados-por-prova", [["Atleta", "Competição", "Data", "Modalidade", "Prova", "Resultado", "Colocação", "Medalha"], ...records.map((record) => [record.competitionAthlete.athlete.fullName, record.competitionAthlete.competition.name, formatDate(record.competitionAthlete.competition.startsAt), record.sportEvent.modality.name, record.sportEvent.name, record.result ?? "", record.placement ?? "", medalLabel(record.medal)])]);
}
