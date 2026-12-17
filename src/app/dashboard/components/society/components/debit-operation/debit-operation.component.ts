import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';
import { FetchOrganizationGQL } from 'src/graphql/generated';

type DebitMode = 'MANUAL' | 'AUTOMATIC';

interface AccountOperation {
  date: Date;
  label: string;
  amount: number; // positif = crédit, négatif = débit
}

@Component({
  selector: 'app-debit-operation',
  templateUrl: './debit-operation.component.html',
  styleUrls: ['./debit-operation.component.scss'],
})
export class DebitOperationComponent implements OnInit {
  readonly label = 'Frais de licence';
  // Limité à 28 pour que la date existe tous les mois
  readonly days = Array.from({ length: 28 }, (_, i) => i + 1);

  organizationId = '';
  organizationName = '';
  blocked = false;

  amount: number | null = null;
  amountText = '';
  mode: DebitMode = 'MANUAL';
  executionDay = 5;
  saving = false;

  // TODO backend : remplacer ces données mockées
  balance = 200000;
  schedule: { amount: number; day: number } | null = null;
  operations: AccountOperation[] = [
    { date: new Date(2026, 11, 1), label: 'Crédit', amount: 200000 },
    { date: new Date(2026, 10, 5), label: 'Débit – Frais de licence', amount: -25000 },
    { date: new Date(2026, 9, 5), label: 'Débit – Frais de licence', amount: -25000 },
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fetchOrganizationGQL: FetchOrganizationGQL,
    private snackBarService: SnackBarService,
  ) {}

  ngOnInit(): void {
    this.organizationId = this.route.snapshot.paramMap.get('id') ?? '';
    this.fetchOrganizationGQL
      .fetch({ organizationId: this.organizationId }, { fetchPolicy: 'no-cache' })
      .subscribe({
        next: ({ data }) => {
          this.organizationName = data.fetchOrganization?.name ?? '';
          this.blocked = !!data.fetchOrganization?.blocked;
        },
        error: () => this.snackBarService.showErrorSnackBar(),
      });
  }

  onAmountInput(input: HTMLInputElement): void {
    const digits = input.value.replace(/\D/g, '').slice(0, 12);
    this.amount = digits ? Number(digits) : null;
    this.amountText = digits ? this.format(Number(digits)) : '';
    input.value = this.amountText;
  }

  format(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  get insufficientBalance(): boolean {
    return this.mode === 'MANUAL' && (this.amount ?? 0) > this.balance;
  }

  get isValid(): boolean {
    return !!this.amount && !this.insufficientBalance && !!this.organizationName;
  }

  get nextExecution(): Date {
    const today = new Date();
    const offset = today.getDate() < this.executionDay ? 0 : 1;
    return new Date(today.getFullYear(), today.getMonth() + offset, this.executionDay);
  }

  get confirmMessage(): string {
    const amount = `${this.format(this.amount ?? 0)} XOF`;
    return this.mode === 'MANUAL'
      ? `Débiter ${amount} du compte de ${this.organizationName} ?`
      : `Programmer un débit de ${amount} le ${this.executionDay} de chaque mois pour ${this.organizationName} ?`;
  }

  submit = (): void => {
    if (!this.isValid || this.saving) {
      return;
    }
    this.saving = true;
    const amount = this.amount as number;

    // TODO backend : appeler les mutations (débit immédiat / programmation)
    if (this.mode === 'MANUAL') {
      this.balance -= amount;
      this.operations = [
        { date: new Date(), label: `Débit – ${this.label}`, amount: -amount },
        ...this.operations,
      ];
      this.snackBarService.showSuccessSnackBar(3000, 'Débit effectué avec succès !');
    } else {
      this.schedule = { amount, day: this.executionDay };
      this.snackBarService.showSuccessSnackBar(3000, 'Prélèvement automatique programmé !');
    }

    this.amount = null;
    this.amountText = '';
    this.saving = false;
  };

  back(): void {
    this.router.navigate(['/dashboard/society']);
  }
}