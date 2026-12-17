import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';

@Component({
  selector: 'app-debit-relance',
  templateUrl: './debit-relance.component.html',
  styleUrls: ['./debit-relance.component.scss'],
})
export class DebitRelanceComponent {
  // TODO backend : remplacer toutes ces données mockées
  organization = 'Axa SN';
  debitDate = '17/12/2026';
  debitAmount = 20000;
  balance = 10000;
  remaining = 20000;
  autoEnabled = true;

  recipients = [
    { label: 'Organisation — Axa SN', detail: 'contact@axa.sn', name: 'Axa SN', checked: true },
    { label: 'Administrateur — Bineta DIAGNE', detail: 'Super Admin · 77 487 98 54', name: 'Bineta DIAGNE', checked: true },
  ];
  channels = [
    { label: 'E-mail', checked: true },
    { label: 'Notification Mossall', checked: true },
    { label: 'SMS', checked: false },
  ];
  history = [
    { date: '15/12', number: 1, status: 'Envoyée' },
    { date: '17/12', number: 2, status: 'Envoyée' },
    { date: '19/12', number: 3, status: 'Prochaine' },
  ];

  subject = 'Frais de licence Mossall — provision insuffisante (relance n°3)';
  message = `Bonjour Madame DIAGNE,

Le prélèvement des frais de licence Mossall du ${this.debitDate} (${this.format(this.debitAmount)} XOF) n’a pas pu être effectué : le solde du compte ${this.organization} est de ${this.format(this.balance)} XOF.

Merci d’alimenter le compte ou de nous transmettre votre justificatif de virement avant le 01/01/2027.

L’équipe Mossall`;

  receptionDate = new Date().toLocaleDateString('en-CA'); // yyyy-MM-dd
  received: number | null = null;
  receivedText = '';
  reference = '';
  file: File | null = null;
  fileError = '';

  constructor(private router: Router, private snackBarService: SnackBarService) {}

  format(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  get recipientNames(): string {
    return this.recipients.filter((r) => r.checked).map((r) => r.name).join(', ');
  }

  get canSend(): boolean {
    return (
      this.remaining > 0 &&
      this.recipients.some((r) => r.checked) &&
      this.channels.some((c) => c.checked) &&
      !!this.subject.trim() &&
      !!this.message.trim()
    );
  }

  get canRegularize(): boolean {
    return (
      !!this.receptionDate &&
      !!this.received &&
      this.received <= this.remaining &&
      !!this.reference.trim()
    );
  }

  onAmountInput(input: HTMLInputElement): void {
    const digits = input.value.replace(/\D/g, '').slice(0, 12);
    this.received = digits ? Number(digits) : null;
    this.receivedText = digits ? this.format(Number(digits)) : '';
    input.value = this.receivedText;
  }

  onFile(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    const valid =
      ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) &&
      file.size <= 5 * 1024 * 1024;
    this.fileError = valid ? '' : 'Choisissez un PDF, JPG ou PNG de 5 Mo maximum.';
    this.file = valid ? file : null;
  }

  send = (): void => {
    if (!this.canSend) {
      return;
    }
    // TODO backend : mutation d'envoi de la relance
    this.snackBarService.showSuccessSnackBar(3000, 'Relance envoyée !');
  };

  regularize = (): void => {
    if (!this.canRegularize) {
      return;
    }
    // TODO backend : mutation de régularisation + envoi du justificatif
    this.remaining -= this.received as number;
    if (this.remaining === 0) {
      this.autoEnabled = false;
      this.history = this.history.filter((h) => h.status !== 'Prochaine');
    }
    this.received = null;
    this.receivedText = '';
    this.reference = '';
    this.file = null;
    this.snackBarService.showSuccessSnackBar(3000, 'Régularisation enregistrée !');
  };

  back(): void {
    this.router.navigate(['/dashboard/society']);
  }
}