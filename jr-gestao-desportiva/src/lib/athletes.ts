import type { AthleteStatus, Gender } from "@prisma/client";

export const athleteStatusLabels: Record<AthleteStatus, string> = {
  active: "Ativo",
  inactive: "Inativo",
  away: "Afastado",
  trial: "Experimental",
};

export const genderLabels: Record<Gender, string> = {
  female: "Feminino",
  male: "Masculino",
  non_binary: "Não binário",
  not_informed: "Não informado",
};

export function calculateAge(birthDate: Date | null | undefined) {
  if (!birthDate || !Number.isFinite(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }

  return age;
}

export function isMinor(birthDate: Date | null | undefined) {
  const age = calculateAge(birthDate);
  return age === null ? null : age < 18;
}

export function parseBirthDate(value: string) {
  const raw = value.trim();
  if (!raw) return null;
  const date = new Date(`${raw}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
    throw new Error("INVALID_BIRTH_DATE");
  }
  return date;
}

export function formatDate(date: Date | null | undefined) {
  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
  }).format(date);
}

export function toDateInputValue(date: Date | null | undefined) {
  if (!date) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

export function isFutureDate(date: Date) {
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  return date > today;
}
