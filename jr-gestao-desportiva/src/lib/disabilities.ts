import type { AthleteDisability } from "@prisma/client";

export const disabilityOptions: { value: AthleteDisability; label: string }[] = [
  { value: "di", label: "DI" },
  { value: "tea", label: "TEA" },
  { value: "sd", label: "SD" },
  { value: "physical", label: "Física" },
];

export function parseDisabilities(values: FormDataEntryValue[]): AthleteDisability[] {
  const selected = new Set(values);
  if (values.some((value) => !disabilityOptions.some((option) => option.value === value))) {
    throw new Error("Deficiência inválida.");
  }
  return disabilityOptions.filter((option) => selected.has(option.value)).map((option) => option.value);
}

export function disabilityLabels(values: AthleteDisability[]) {
  return disabilityOptions.filter((option) => values.includes(option.value)).map((option) => option.label).join(", ") || "Não informado";
}
