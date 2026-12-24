import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { SERVICES, SOCIETIES, SubscriptionService } from '../subscription-list/subscription.service';

interface Echeance {
  facturation: Date;
  prelevement: Date;
}

@Component({
  selector: 'app-subscription-add',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './subscription-add.component.html',
  styleUrls: ['./subscription-add.component.scss'],
})
export class SubscriptionAddComponent {
  readonly societies = SOCIETIES;
  readonly tauxTechnique = 1;
  readonly montantExemple = 10000;
  readonly jours = Array.from({ length: 28 }, (_, i) => i + 1);

  model = this.initialModel();
  message = '';

  constructor(private subscriptions: SubscriptionService, private router: Router) {}

  get availableServices() {
    return SERVICES.filter((s) => !this.subscriptions.isSubscribed(this.model.societyId, s.code));
  }

  get frais(): number | null {
    const taux = this.model.taux;
    if (taux === null || taux < 0 || taux > 100) return null;
    return Math.round((this.montantExemple * taux) / 100);
  }

  get echeancier(): Echeance[] {
    if (!this.model.date) return [];
    const [y, m, d] = this.model.date.split('-').map(Number);
    const { jourFacturation: jf, jourPrelevement: jp } = this.model;
    const first = d <= jf ? m - 1 : m;
    const decalage = jp < jf ? 1 : 0;
    return [0, 1, 2].map((i) => ({
      facturation: new Date(y, first + i, jf),
      prelevement: new Date(y, first + i + decalage, jp),
    }));
  }

  moisLabel(date: Date): string {
    const label = date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  submit(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }
    const { societyId, service, frais, taux } = this.model;
    this.subscriptions.add({
      societyId: societyId!,
      service: service!,
      frais: frais!,
      taux: taux!,
      active: true,
    });
    this.router.navigate(['/dashboard/subscriptions']);
  }

  private initialModel() {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      societyId: null as string | null,
      service: null as string | null,
      frais: null as number | null,
      taux: null as number | null,
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      jourFacturation: 1,
      jourPrelevement: 5,
    };
  }
}