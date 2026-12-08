import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  BulkPaymentOrderStatus,
  FetchPaginatedBulkPaymentOrdersByOrganizationGQL,
  FetchPaginatedBulkPaymentOrdersByOrganizationQuery,
  QueryDataConfigInput,
} from 'src/graphql/generated';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';

type OrderRow =
  FetchPaginatedBulkPaymentOrdersByOrganizationQuery['fetchPaginatedBulkPaymentOrdersByOrganization']['results'][number];

// Mêmes libellés/couleurs que payments/overview.component.ts (gestionnaire).
const STATUS_LABELS: Record<BulkPaymentOrderStatus, string> = {
  [BulkPaymentOrderStatus.Draft]: 'Brouillon',
  [BulkPaymentOrderStatus.Pending]: 'En attente',
  [BulkPaymentOrderStatus.Approved]: 'Validé',
  [BulkPaymentOrderStatus.Rejected]: 'Rejeté',
  [BulkPaymentOrderStatus.Cancelled]: 'Annulé',
};

const STATUS_BADGES: Record<BulkPaymentOrderStatus, string> = {
  [BulkPaymentOrderStatus.Draft]: 'badge-brouillon',
  [BulkPaymentOrderStatus.Pending]: 'badge-attente',
  [BulkPaymentOrderStatus.Approved]: 'badge-valide',
  [BulkPaymentOrderStatus.Rejected]: 'badge-rejete',
  [BulkPaymentOrderStatus.Cancelled]: 'badge-rejete',
};

/**
 * Super admin Mossall : liste des ordres de paiement en masse d'une société
 * (Sociétés -> Action -> « Liste des paiements »).
 */
@Component({
  selector: 'app-society-payments',
  templateUrl: './society-payments.component.html',
  styleUrls: [
    '../../../historyComponent/history.component.scss',
    './society-payments.component.scss',
  ],
})
export class SocietyPaymentsComponent implements OnInit {
  organizationId = '';
  orders: OrderRow[] = [];
  isLoading = true;

  // Valeurs saisies dans les filtres ; appliquées seulement au clic sur « Appliquer ».
  pendingSearch = '';
  pendingStartDate = '';
  pendingEndDate = '';
  pendingStatus: BulkPaymentOrderStatus | '' = '';
  pendingApprover = '';
  private applied = {
    search: '',
    startDate: '',
    endDate: '',
    status: '' as BulkPaymentOrderStatus | '',
    approver: '',
  };

  // Les brouillons ne sont jamais affichés au super admin Mossall (ni dans la liste, ni comme filtre).
  readonly statusOptions = Object.entries(STATUS_LABELS)
    .filter(([value]) => value !== BulkPaymentOrderStatus.Draft)
    .map(([value, label]) => ({ value, label }));

  readonly pageSize = 12;
  pageIndex = 0;
  totalItems = 0;
  totalPages = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fetchOrdersGQL: FetchPaginatedBulkPaymentOrdersByOrganizationGQL,
    private snackBarService: SnackBarService,
  ) {}

  ngOnInit(): void {
    this.organizationId = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.organizationId) {
      this.isLoading = false;
      return;
    }
    this.load();
  }

  private buildVariables(page: number, limit: number) {
    const queryFilter: QueryDataConfigInput = { page, limit };
    if (this.applied.search) queryFilter.search = this.applied.search;
    if (this.applied.status) queryFilter.status = this.applied.status;
    if (this.applied.startDate) queryFilter.startDate = this.applied.startDate;
    if (this.applied.endDate) queryFilter.endDate = this.applied.endDate;

    return {
      organizationId: this.organizationId,
      queryFilter,
      approverName: this.applied.approver || undefined,
    };
  }

  load(): void {
    this.isLoading = true;
    this.fetchOrdersGQL
      .fetch(this.buildVariables(this.pageIndex + 1, this.pageSize), { fetchPolicy: 'no-cache' })
      .subscribe({
        next: ({ data }) => {
          const result = data?.fetchPaginatedBulkPaymentOrdersByOrganization;
          this.orders = result?.results ?? [];
          this.totalItems = result?.pagination.totalItems ?? 0;
          this.totalPages = result?.pagination.pageCount ?? 0;
          this.isLoading = false;
        },
        error: () => {
          this.orders = [];
          this.isLoading = false;
          this.snackBarService.showErrorSnackBar(4000, 'Impossible de charger la liste des paiements.');
        },
      });
  }

  onApply(): void {
    this.applied = {
      search: this.pendingSearch.trim(),
      startDate: this.pendingStartDate,
      endDate: this.pendingEndDate,
      status: this.pendingStatus,
      approver: this.pendingApprover.trim(),
    };
    this.pageIndex = 0;
    this.load();
  }

  onReset(): void {
    this.pendingSearch = '';
    this.pendingStartDate = '';
    this.pendingEndDate = '';
    this.pendingStatus = '';
    this.pendingApprover = '';
    this.onApply();
  }

  // ---------- Affichage ----------

  totalCost(o: OrderRow): number {
    return (o.totalAmount ?? 0) + (o.totalFees ?? 0);
  }

  // Noms distincts de tous les approbateurs désignés sur l'ordre, tous niveaux confondus.
  approverNames(o: OrderRow): string {
    const names = new Set<string>();
    for (const level of o.approversByLevel ?? []) {
      for (const a of level?.approvers ?? []) {
        const name = `${a?.firstName ?? ''} ${a?.lastName ?? ''}`.trim();
        if (name) names.add(name);
      }
    }
    return names.size ? [...names].join(' / ') : '—';
  }

  statusLabel(s: BulkPaymentOrderStatus): string {
    return STATUS_LABELS[s] ?? s;
  }

  statusBadge(s: BulkPaymentOrderStatus): string {
    return STATUS_BADGES[s] ?? 'badge-brouillon';
  }

  // ---------- Pagination ----------

  get displayRangeStart(): number {
    return this.totalItems ? this.pageIndex * this.pageSize + 1 : 0;
  }

  get displayRangeEnd(): number {
    return Math.min((this.pageIndex + 1) * this.pageSize, this.totalItems);
  }

  get pageNumbers(): (number | '...')[] {
    const total = this.totalPages;
    const current = this.pageIndex + 1;
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | '...')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  }

  goToPage(p: number | '...'): void {
    if (p === '...' || p - 1 === this.pageIndex) return;
    this.pageIndex = p - 1;
    this.load();
  }

  prevPage(): void {
    if (this.pageIndex > 0) this.goToPage(this.pageIndex);
  }

  nextPage(): void {
    if (this.pageIndex < this.totalPages - 1) this.goToPage(this.pageIndex + 2);
  }

  retour(): void {
    this.router.navigate(['/dashboard/society']);
  }

  // Le super admin Mossall voit toujours l'écran d'exécution (tuiles + liste des bénéficiaires),
  // quel que soit le statut de l'ordre — contrairement au gestionnaire, qui n'y accède que pour
  // un ordre Validé (sinon il voit le flux d'approbation).
  voirDetails(o: OrderRow): void {
    this.router.navigate(['/dashboard/organization/payments/history', o.id]);
  }
}
