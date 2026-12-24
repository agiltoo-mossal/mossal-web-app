import { Injectable } from '@angular/core';

export const SERVICES = [
  { code: 'SALARY_ADVANCE', label: 'Avance sur salaire' },
  { code: 'BULK_PAYMENT', label: 'Paiement en masse' },
];
export const SOCIETIES = ['Agiltoo', 'Intelcia', 'Orange', 'SG', 'Baobab', 'Axa']
  .map((name, i) => ({ id: String(i + 1), name }));

export interface Subscription {
  societyId: string;
  service: string;
  frais: number;
  taux: number;
  active: boolean;
}

const sub = (societyId: string, service: string, frais: number, active = true): Subscription =>
  ({ societyId, service, frais, taux: 1, active });

// TODO : remplacer par les queries / mutations GraphQL
@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  readonly items: Subscription[] = [
    sub('1', 'BULK_PAYMENT', 500),
    sub('2', 'SALARY_ADVANCE', 400),
    sub('3', 'SALARY_ADVANCE', 400),
    sub('4', 'BULK_PAYMENT', 500),
    sub('5', 'BULK_PAYMENT', 500),
    sub('6', 'SALARY_ADVANCE', 500, false),
  ];

  add(item: Subscription): void {
    this.items.unshift(item);
  }

  isSubscribed(societyId: string | null, service: string): boolean {
    return this.items.some((s) => s.active && s.societyId === societyId && s.service === service);
  }
}