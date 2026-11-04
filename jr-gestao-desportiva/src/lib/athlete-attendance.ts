import type { AttendanceStatus } from "@prisma/client";

type AttendanceRecord = {
  status: AttendanceStatus;
  trainingClass: { modality: { id: string; name: string } };
};

export function attendanceSummary(records: Array<{ status: AttendanceStatus }>) {
  const present = records.filter((item) => ["present", "partial", "late"].includes(item.status)).length;
  return {
    total: records.length,
    present,
    absent: records.filter((item) => item.status === "absent").length,
    justified: records.filter((item) => item.status === "justified_absence").length,
    percentage: records.length ? Math.round(present / records.length * 100) : 0,
  };
}

export function attendanceByModality(records: AttendanceRecord[]) {
  const groups = new Map<string, { id: string; name: string; records: AttendanceRecord[] }>();
  for (const record of records) {
    const modality = record.trainingClass.modality;
    const group = groups.get(modality.id) ?? { ...modality, records: [] };
    group.records.push(record);
    groups.set(modality.id, group);
  }
  return [...groups.values()].map(({ id, name, records }) => ({ id, name, ...attendanceSummary(records) }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
