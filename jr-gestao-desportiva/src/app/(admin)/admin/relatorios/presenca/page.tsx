import { redirect } from "next/navigation";
import { AttendanceReportActions } from "@/components/app/attendance-report-actions";
import { buildAttendanceReport } from "@/lib/attendance-report";

import {
  FilterActions,
  ReportPageHeader,
  SelectFilter,
  SummaryCard,
  TextFilter,
} from "@/components/app/report-components";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  attendanceStatusOptions,
  scopedTrainingClassWhere,
} from "@/lib/attendance";
import { getCurrentUser } from "@/lib/auth";
import { canViewAttendanceReports } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";
import { formatPercent } from "@/lib/reports";

type PageProps = {
  searchParams: Promise<Record<string, string | undefined>>;
};

export default async function AttendanceReportPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();

  if (!user || !canViewAttendanceReports(user.role)) {
    redirect("/acesso-negado");
  }

  const query = await searchParams;
  const dateFrom = query.inicio ?? "";
  const dateTo = query.fim ?? "";
  const modalityId = query.modalidade ?? "";
  const trainingClassId = query.turma ?? "";
  const teacherId = query.professor ?? "";
  const athleteId = query.atleta ?? "";
  const status = query.status ?? "";
  const classScope = await scopedTrainingClassWhere(user);

  const where = {
    ...(dateFrom || dateTo
      ? {
          attendanceDate: {
            ...(dateFrom ? { gte: new Date(`${dateFrom}T00:00:00.000Z`) } : {}),
            ...(dateTo ? { lte: new Date(`${dateTo}T23:59:59.999Z`) } : {}),
          },
        }
      : {}),
    ...(athleteId ? { athleteId } : {}),
    trainingClass: {
      AND: [classScope],
      ...(trainingClassId ? { id: trainingClassId } : {}),
      ...(modalityId ? { modalityId } : {}),
      ...(teacherId
        ? {
            OR: [
              { teacherId },
              { teachers: { some: { staffMemberId: teacherId } } },
            ],
          }
        : {}),
    },
  };

  const [records, athletes, modalities, classes, teachers] = await Promise.all([
    getPrisma().attendance.findMany({
      where,
      include: {
        athlete: { select: { id: true, fullName: true } },
        trainingClass: { include: { modality: true, teacher: true, teachers: { include: { staffMember: true } } } },
      },
      orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }],
    }),
    getPrisma().athlete.findMany({
      select: { id: true, fullName: true, preferredName: true },
      orderBy: { fullName: "asc" },
    }),
    getPrisma().modality.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    getPrisma().trainingClass.findMany({
      where: { isActive: true, ...classScope },
      include: { modality: true },
      orderBy: { name: "asc" },
    }),
    getPrisma().staffMember.findMany({
      where: { isActive: true, type: { in: ["teacher", "professor", "coordinator"] } },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const report = buildAttendanceReport(records, query, athletes.find((a) => a.id === athleteId)?.fullName);
  const summary = report.summary;
  const exportHref = `/admin/relatorios/presenca/exportar?${new URLSearchParams(
    Object.entries(query).filter(([, value]) => value) as [string, string][],
  ).toString()}`;

  return (
    <div className="space-y-6">
      <ReportPageHeader
        title="Relatório de presença"
        description="Frequência dos atletas no período selecionado."
      />
      <AttendanceReportActions key={new URLSearchParams(Object.entries(query).filter(([, value]) => value) as [string, string][]).toString()} report={report} exportHref={exportHref} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <SummaryCard label="Total de registros" value={String(summary.total)} />
        <SummaryCard label="Presenças" value={String(summary.present)} />
        <SummaryCard
          label="Faltas"
          value={String(summary.absent)}
        />
        <SummaryCard
          label="Justificadas"
          value={String(summary.justified)}
        />
        <SummaryCard
          label="Dispensados"
          value={String(summary.dispensed)}
        />
        <SummaryCard
          label="Atrasos"
          value={String(summary.late)}
        />
        <SummaryCard label="% Presença" value={formatPercent(summary.percentage)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 lg:grid-cols-4">
            <TextFilter label="Data inicial" name="inicio" value={dateFrom} type="date" />
            <TextFilter label="Data final" name="fim" value={dateTo} type="date" />
            <SelectFilter
              label="Atleta"
              name="atleta"
              value={athleteId}
              options={[
                { value: "", label: "Todos" },
                ...athletes.map((athlete) => ({
                  value: athlete.id,
                  label: athlete.preferredName
                    ? `${athlete.fullName} (${athlete.preferredName})`
                    : athlete.fullName,
                })),
              ]}
            />
            <SelectFilter
              label="Status"
              name="status"
              value={status}
              options={[
                { value: "", label: "Todos" },
                ...attendanceStatusOptions.map((option) => ({
                  value: option.value,
                  label: option.label,
                })),
              ]}
            />
            <SelectFilter
              label="Modalidade"
              name="modalidade"
              value={modalityId}
              options={[
                { value: "", label: "Todas" },
                ...modalities.map((modality) => ({ value: modality.id, label: modality.name })),
              ]}
            />
            <SelectFilter
              label="Turma"
              name="turma"
              value={trainingClassId}
              options={[
                { value: "", label: "Todas" },
                ...classes.map((item) => ({
                  value: item.id,
                  label: `${item.name} - ${item.modality.name}`,
                })),
              ]}
            />
            <SelectFilter
              label="Professor"
              name="professor"
              value={teacherId}
              options={[
                { value: "", label: "Todos" },
                ...teachers.map((teacher) => ({ value: teacher.id, label: teacher.fullName })),
              ]}
            />
            <FilterActions clearHref="/admin/relatorios/presenca" />
          </form>
        </CardContent>
      </Card>

      <div className="space-y-5" aria-label="Resultado do relatório">
        <div>
          <p className="text-sm font-semibold text-zinc-700">Período: {report.period}</p>
          {report.athlete ? <p className="mt-1 text-sm text-zinc-600">Atleta: {report.athlete}</p> : null}
          <p className="mt-2 text-xs text-zinc-500">Presenças incluem atrasos e participação parcial. A frequência considera os registros do período; dias sem treino não contam como falta.</p>
          {report.status ? <p className="mt-1 text-xs text-zinc-500">Status: {report.status}. O filtro seleciona as linhas; os totais e percentuais consideram o período completo.</p> : null}
        </div>
        {report.sections.map((section, sectionIndex) => (
          <Card key={sectionIndex}>
            <CardHeader className="border-b border-zinc-200">
              <CardTitle>{section.title}</CardTitle>
              {section.context.map((text) => <p key={text} className="text-sm text-zinc-600">{text}</p>)}
              <p className="text-sm font-bold text-jr-red">{section.summary}</p>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{section.title} — {report.period}</caption>
                <thead className="bg-zinc-50 text-xs uppercase text-zinc-600">
                  <tr>{section.columns.map((column) => <th key={column} scope="col" className="px-4 py-3">{column}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {section.rows.map((row, index) => (
                    <tr key={index}>{row.map((cell, column) => <td key={column} className={`px-4 py-3 ${column === 0 ? "font-semibold text-zinc-950" : "text-zinc-600"}`}>{cell}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ))}
        {!report.sections.length ? <Card><CardContent className="p-6 text-sm text-zinc-600">Nenhum registro encontrado para os filtros selecionados.</CardContent></Card> : null}
      </div>
    </div>
  );
}
