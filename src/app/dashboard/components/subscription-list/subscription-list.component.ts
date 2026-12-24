import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SERVICES, SOCIETIES, Subscription, SubscriptionService } from './subscription.service';
import { MatMenuModule } from '@angular/material/menu';

@Component({
  selector: 'app-subscription-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatMenuModule],
  templateUrl: './subscription-list.component.html',
  styleUrls: ['./subscription-list.component.scss'],
})
export class SubscriptionListComponent {
  readonly services = SERVICES;
  readonly colors = ['#2aa7a0', '#6a3fb5', '#f2721c', '#222', '#d9236e', '#8a3ffc'];
  search = '';
  type = '';
  statut = '';

  constructor(private subscriptions: SubscriptionService) {}

  get rows() {
    const q = this.search.trim().toLowerCase();
    return this.subscriptions.items
      .map((item) => ({
        item,
        name: SOCIETIES.find((s) => s.id === item.societyId)?.name ?? '',
        label: SERVICES.find((s) => s.code === item.service)?.label ?? item.service,
        color: this.colors[(Number(item.societyId) - 1) % this.colors.length],
      }))
      .filter((r) =>
        r.name.toLowerCase().includes(q) &&
        (!this.type || r.item.service === this.type) &&
        (!this.statut || r.item.active === (this.statut === 'actif')));
  }

    resilier(item: Subscription): void {
        item.active = false;
    }
    reactiver(item: Subscription): void {
        item.active = true;
    }

    dejaActif(item: Subscription): boolean {
    return this.subscriptions.isSubscribed(item.societyId, item.service);
    }
}