/**
 * Règle d'échéance, identique à l'échéancier créé par le backend à la validation
 * d'une demande (remboursement.service.ts) : une échéance par mois, le jour limite
 * des demandes de l'organisation. La première tombe ce mois-ci si ce jour n'est pas
 * encore atteint, sinon le mois suivant.
 */
const DEFAULT_DEADLINE_DAY = 15;

function firstDueMonth(deadlineDay: number, from: Date): number {
  return from.getDate() < deadlineDay ? from.getMonth() : from.getMonth() + 1;
}

/** Date de la dernière échéance pour un remboursement en `months` mois. */
export function dueDate(
  months: number,
  deadlineDay: number = DEFAULT_DEADLINE_DAY,
  from: Date = new Date()
): Date {
  return new Date(
    from.getFullYear(),
    firstDueMonth(deadlineDay, from) + months - 1,
    deadlineDay
  );
}

/** Nombre d'échéances restantes d'ici le 31 décembre. 0 = demande bloquée. */
export function remainingMonthsInYear(
  deadlineDay: number = DEFAULT_DEADLINE_DAY,
  from: Date = new Date()
): number {
  return 12 - firstDueMonth(deadlineDay, from);
}

/** Durées (en mois) que le collaborateur peut choisir. Tableau vide = demande bloquée. */
export function allowedDurations(maxMonths: number): number[] {
  return Array.from(
    { length: Math.max(0, Math.floor(maxMonths || 0)) },
    (_, i) => i + 1
  );
}
