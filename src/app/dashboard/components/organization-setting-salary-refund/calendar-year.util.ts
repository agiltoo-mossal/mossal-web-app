import { addMonths, endOfYear } from 'date-fns';

/** Règle d'échéance : à aligner avec le backend. */
export function dueDate(months: number, from: Date = new Date()): Date {
  return addMonths(from, months);
}

/** Durées (en mois) que le collaborateur peut choisir. Tableau vide = demande bloquée. */
export function allowedDurations(
  configuredMonths: number,
  limitToCalendarYear: boolean,
  from: Date = new Date()
): number[] {
  const all = Array.from(
    { length: Math.max(0, Math.floor(configuredMonths || 0)) },
    (_, i) => i + 1
  );
  if (!limitToCalendarYear) return all;
  return all.filter((months) => dueDate(months, from) <= endOfYear(from));
}