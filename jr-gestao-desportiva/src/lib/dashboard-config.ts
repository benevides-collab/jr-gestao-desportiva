import { profiles, type Profile } from "@/lib/roles";

export type DashboardCardCategory =
  | "athletes"
  | "documents"
  | "attendance"
  | "training"
  | "competitions"
  | "finance";

export type DashboardCardId =
  | "activeAthletes"
  | "minorAthletes"
  | "minorAthletesWithoutLegalGuardian"
  | "athletesWithoutSchool"
  | "athletesWithoutClass"
  | "incompleteAthleteRecords"
  | "birthdaysThisMonth"
  | "pendingDocuments"
  | "expiredDocuments"
  | "documentsExpiringSoon"
  | "documentsUnderReview"
  | "athletesWithoutValidMedicalCertificate"
  | "expiredMedicalCertificates"
  | "pendingCallsToday"
  | "attendanceToday"
  | "recentAbsences"
  | "classesWithLowAttendance"
  | "classesToday"
  | "upcomingTrainingSessions"
  | "classesWithoutTeacher"
  | "classesOverCapacity"
  | "upcomingCompetitions"
  | "calledAthletesWithPendingIssues"
  | "competitionsWithoutTeacher"
  | "recentResults"
  | "openMonthlyFees"
  | "overdueMonthlyFees"
  | "receivedThisMonth"
  | "expectedThisMonth"
  | "exemptAthletes";

export type DashboardCardDefinition = {
  id: DashboardCardId;
  category: DashboardCardCategory;
  label: string;
  description: string;
  allowedProfiles: Profile[];
  defaultEnabledProfiles: Profile[];
  sensitive?: boolean;
};

export const dashboardCategories: Array<{
  id: DashboardCardCategory;
  label: string;
}> = [
  { id: "athletes", label: "Atletas" },
  { id: "documents", label: "Documentos" },
  { id: "attendance", label: "Presença" },
  { id: "training", label: "Turmas e treinos" },
  { id: "competitions", label: "Competições" },
  { id: "finance", label: "Financeiro" },
];

export const dashboardCardDefinitions: DashboardCardDefinition[] = [
  card("activeAthletes", "athletes", "Total de atletas", "Atletas com status ativo."),
  card("minorAthletes", "athletes", "Atletas menores de idade", "Atletas ativos menores de 18 anos."),
  card("minorAthletesWithoutLegalGuardian", "athletes", "Atletas sem responsável legal", "Menores de idade sem responsável legal vinculado."),
  card("athletesWithoutSchool", "athletes", "Atletas sem escola cadastrada", "Atletas ativos sem escola atual."),
  card("athletesWithoutClass", "athletes", "Atletas sem turma", "Atletas ativos sem vínculo de turma."),
  card("incompleteAthleteRecords", "athletes", "Atletas com cadastro incompleto", "Cadastros sem contato ou endereço."),
  card("birthdaysThisMonth", "athletes", "Aniversariantes do mês", "Atletas ativos que fazem aniversário no mês."),
  card("pendingDocuments", "documents", "Documentos pendentes", "Documentos pendentes, enviados ou em análise."),
  card("expiredDocuments", "documents", "Documentos vencidos", "Documentos aprovados com validade vencida."),
  card("documentsExpiringSoon", "documents", "Documentos vencendo em 30 dias", "Documentos com vencimento próximo."),
  card("documentsUnderReview", "documents", "Documentos aguardando análise", "Documentos enviados ou em análise."),
  card("athletesWithoutValidMedicalCertificate", "documents", "Atletas sem atestado válido", "Atletas sem atestado aprovado e dentro da validade.", true),
  card("expiredMedicalCertificates", "documents", "Atestados vencidos", "Atestados médicos vencidos.", true),
  card("pendingCallsToday", "attendance", "Chamadas pendentes do dia", "Turmas ativas do dia com atletas e sem chamada registrada."),
  card("attendanceToday", "attendance", "Presenças registradas hoje", "Registros de presença criados hoje."),
  card("recentAbsences", "attendance", "Faltas recentes", "Faltas registradas nos últimos 7 dias."),
  card("classesWithLowAttendance", "attendance", "Turmas com baixa frequência", "Indicador pendente de definição do critério de baixa frequência."),
  card("classesToday", "training", "Turmas do dia", "Turmas com treino previsto hoje."),
  card("upcomingTrainingSessions", "training", "Próximos treinos", "Horários ativos de treino cadastrados."),
  card("classesWithoutTeacher", "training", "Turmas sem professor", "Turmas sem professor responsável."),
  card("classesOverCapacity", "training", "Turmas acima da capacidade", "Turmas com atletas acima da capacidade informada."),
  card("upcomingCompetitions", "competitions", "Competições próximas", "Competições planejadas ou confirmadas."),
  card("calledAthletesWithPendingIssues", "competitions", "Atletas convocados com pendência", "Convocações com documentação, médico ou responsável pendente."),
  card("competitionsWithoutTeacher", "competitions", "Competições sem professor responsável", "Competições sem responsável técnico."),
  card("recentResults", "competitions", "Resultados recentes", "Participações e resultados recentes."),
  card("openMonthlyFees", "finance", "Contribuições em aberto", "Contribuições com status em aberto.", true),
  card("overdueMonthlyFees", "finance", "Contribuições atrasadas", "Contribuições vencidas em aberto ou parcial.", true),
  card("receivedThisMonth", "finance", "Total recebido no mês", "Pagamentos registrados no mês.", true),
  card("expectedThisMonth", "finance", "Total previsto no mês", "Valor líquido previsto para o mês.", true),
  card("exemptAthletes", "finance", "Atletas isentos", "Contribuições marcadas como isentas.", true),
];

export function dashboardCardsForProfile(profile: Profile) {
  return dashboardCardDefinitions.filter(
    (item) =>
      (profile === "SUPER_ADMIN" || item.allowedProfiles.includes(profile)) &&
      item.defaultEnabledProfiles.includes(profile),
  );
}

export function dashboardCardIsAllowed(profile: Profile, cardId: DashboardCardId) {
  const definition = dashboardCardDefinitions.find((item) => item.id === cardId);

  if (!definition) {
    return false;
  }

  return profile === "SUPER_ADMIN" || definition.allowedProfiles.includes(profile);
}

function card(
  id: DashboardCardId,
  category: DashboardCardCategory,
  label: string,
  description: string,
  sensitive = false,
): DashboardCardDefinition {
  return {
    id,
    category,
    label,
    description,
    allowedProfiles: [...profiles],
    defaultEnabledProfiles: [],
    sensitive,
  };
}
