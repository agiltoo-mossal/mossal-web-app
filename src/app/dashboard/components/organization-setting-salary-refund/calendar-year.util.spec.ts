import {
  allowedDurations,
  dueDate,
  remainingMonthsInYear,
} from './calendar-year.util';

describe('calendar-year.util', () => {
  it('compte le mois en cours avant le jour limite', () => {
    expect(remainingMonthsInYear(25, new Date(2026, 7, 17))).toBe(5);
    expect(remainingMonthsInYear(25, new Date(2026, 11, 17))).toBe(1);
    expect(remainingMonthsInYear(25, new Date(2027, 0, 1))).toBe(12);
  });

  it('démarre au mois suivant à partir du jour limite', () => {
    expect(remainingMonthsInYear(17, new Date(2026, 7, 17))).toBe(4);
    expect(remainingMonthsInYear(10, new Date(2026, 11, 17))).toBe(0);
  });

  it('place la dernière échéance possible en décembre', () => {
    const from = new Date(2026, 7, 17);
    expect(dueDate(5, 25, from)).toEqual(new Date(2026, 11, 25));
    expect(dueDate(6, 25, from)).toEqual(new Date(2027, 0, 25));
    expect(dueDate(4, 10, from)).toEqual(new Date(2026, 11, 10));
  });

  it('liste les durées possibles', () => {
    expect(allowedDurations(3)).toEqual([1, 2, 3]);
    expect(allowedDurations(0)).toEqual([]);
  });
});
