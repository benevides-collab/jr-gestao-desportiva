import type { AttendanceStatus } from "@prisma/client";

export const attendanceStatusOptions: {
  value: AttendanceStatus;
  label: string;
}[] = [
  { value: "present", label: "Presente" },
  { value: "absent", label: "Falta" },
  { value: "justified_absence", label: "Falta justificada" },
  { value: "dispensed", label: "Dispensado" },
  { value: "late", label: "Atraso" },
  { value: "medical_leave", label: "Dispensa médica" },
  { value: "partial", label: "Participou parcialmente" },
];

export function attendanceStatusLabel(value: AttendanceStatus | string | null | undefined) {
  return attendanceStatusOptions.find((option) => option.value === value)?.label ?? "-";
}
