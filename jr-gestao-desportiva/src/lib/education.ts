import type { AthleteEducationStatus } from "@prisma/client";

export const educationStatusOptions: { value: AthleteEducationStatus; label: string }[] = [
  { value: "not_informed", label: "Não informado" },
  { value: "studying", label: "Estuda" },
  { value: "not_studying", label: "Não estuda" },
  { value: "graduated", label: "Formado" },
  { value: "working", label: "Trabalha" },
];

export function educationStatusLabel(value: AthleteEducationStatus) {
  return educationStatusOptions.find((option) => option.value === value)?.label ?? "Não informado";
}
