import type { AttendanceStatus } from "@prisma/client";
import { attendanceStatusLabel } from "@/lib/attendance-status";
import { formatDate } from "@/lib/athletes";
import { formatPercent } from "@/lib/reports";

type ReportRecord = {
  id: string;
  attendanceDate: Date;
  status: AttendanceStatus;
  athlete: { id: string; fullName: string };
  trainingClass: {
    id: string;
    name: string;
    modality: { id: string; name: string };
    teacher: { fullName: string } | null;
    teachers: { staffMember: { fullName: string } }[];
  };
};

export type AttendanceReport = {
  period: string;
  athlete: string;
  status: string;
  summary: ReturnType<typeof summarizeAttendance>;
  sections: {
    title: string;
    context: string[];
    summary: string;
    columns: string[];
    rows: string[][];
  }[];
};

export function summarizeAttendance(records: { status: AttendanceStatus }[]) {
  const count = (statuses: string[]) => records.filter((r) => statuses.includes(r.status)).length;
  const present = count(["present", "partial", "late"]);
  return {
    total: records.length,
    present,
    absent: count(["absent"]),
    justified: count(["justified_absence"]),
    dispensed: count(["dispensed", "medical_leave"]),
    late: count(["late"]),
    percentage: records.length ? (present / records.length) * 100 : 0,
  };
}

export function buildAttendanceReport(
  records: ReportRecord[],
  filters: { inicio?: string; fim?: string; atleta?: string; turma?: string; status?: string },
  athleteName = "",
): AttendanceReport {
  const date = (value: string) => formatDate(new Date(`${value}T12:00:00Z`));
  const period = filters.inicio && filters.fim
    ? `${date(filters.inicio)} a ${date(filters.fim)}`
    : filters.inicio ? `A partir de ${date(filters.inicio)}`
    : filters.fim ? `Até ${date(filters.fim)}` : "Todo o período registrado";
  const groups = new Map<string, ReportRecord[]>();
  for (const record of records) {
    const key = filters.atleta || filters.turma ? record.trainingClass.id : record.trainingClass.modality.id;
    const group = groups.get(key) ?? [];
    group.push(record);
    groups.set(key, group);
  }
  const summaryText = (items: ReportRecord[]) => {
    const s = summarizeAttendance(items);
    return `${s.present} presenças em ${s.total} registros · ${formatPercent(s.percentage)} de presença`;
  };
  const sections: AttendanceReport["sections"] = [];
  for (const group of groups.values()) {
    const first = group[0].trainingClass;
    const teacherNames = [...new Set(group.flatMap(({ trainingClass: c }) => [
      ...(c.teacher ? [c.teacher.fullName] : []),
      ...c.teachers.map((t) => t.staffMember.fullName),
    ]))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    const classSection = Boolean(filters.atleta || filters.turma);
    const section: AttendanceReport["sections"][number] = {
      title: classSection ? first.name : first.modality.name,
      context: [
        ...(classSection ? [`Modalidade: ${first.modality.name}`] : []),
        `Professor(es): ${teacherNames.join(", ") || "Responsável pendente"}`,
      ],
      summary: summaryText(group),
      columns: [], rows: [],
    };
    if (filters.atleta) {
      section.columns = ["Data", "Status"];
      section.rows = group.filter((r) => !filters.status || r.status === filters.status)
        .sort((a, b) => b.attendanceDate.getTime() - a.attendanceDate.getTime())
        .map((r) => [formatDate(r.attendanceDate), attendanceStatusLabel(r.status)]);
    } else {
      section.columns = ["Atleta", ...(!classSection ? ["Turma"] : []), "Presenças", "Total de registros", "% Presença"];
      const athletes = new Map<string, ReportRecord[]>();
      for (const r of group) {
        const key = `${r.athlete.id}:${r.trainingClass.id}`;
        const items = athletes.get(key) ?? [];
        items.push(r);
        athletes.set(key, items);
      }
      section.rows = [...athletes.values()]
        .filter((items) => !filters.status || items.some((r) => r.status === filters.status))
        .sort((a, b) => a[0].athlete.fullName.localeCompare(b[0].athlete.fullName, "pt-BR") || a[0].trainingClass.name.localeCompare(b[0].trainingClass.name, "pt-BR"))
        .map((items) => {
          const s = summarizeAttendance(items);
          return [items[0].athlete.fullName, ...(!classSection ? [items[0].trainingClass.name] : []), String(s.present), String(s.total), formatPercent(s.percentage)];
        });
    }
    if (section.rows.length) sections.push(section);
  }
  sections.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  return {
    period,
    athlete: filters.atleta ? athleteName || records[0]?.athlete.fullName || "Atleta selecionado" : "",
    status: filters.status ? attendanceStatusLabel(filters.status as AttendanceStatus) : "",
    summary: summarizeAttendance(records),
    sections,
  };
}

export function attendanceReportCsv(report: AttendanceReport): string[][] {
  return [
    ["Relatório de presença"], ["Período", report.period],
    ...(report.athlete ? [["Atleta", report.athlete]] : []),
    ...(report.status ? [["Filtro de status", report.status]] : []),
    ["Presenças", String(report.summary.present), "Total de registros", String(report.summary.total), "% Presença", formatPercent(report.summary.percentage)],
    ...report.sections.flatMap((section) => [[], [section.title], ...section.context.map((text) => [text]), [section.summary], section.columns, ...section.rows]),
  ];
}
