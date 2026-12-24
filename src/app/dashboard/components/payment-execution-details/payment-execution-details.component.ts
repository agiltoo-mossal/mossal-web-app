import { Component, OnInit } from '@angular/core';
import { formatDate } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { PageEvent } from '@angular/material/paginator';
import * as XLSX from 'xlsx';
import { forkJoin } from 'rxjs';
import {
  BulkPaymentOrderStatus,
  FetchBulkPaymentOrderByIdGQL,
  FetchCurrentAdminGQL,
  FetchOrganizationGQL,
  Wallet,
} from 'src/graphql/generated';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';
import { orderExecutionDate } from '../approver-order-view/payment-statut';

type TxStatus = 'EN_ATTENTE' | 'EN_COURS' | 'SUCCES' | 'ECHEC';

interface ExecutedPayment {
  lastName: string;
  firstName: string;
  phone: string;
  amount: number;
  fees: number;
  status: TxStatus;
  operator: string;
  executedAt?: Date;
  reason: string;
  failureReason: string;
  // Référence de la transaction chez le PSP de l'organisation (Paydunya, InTouch, Mossall…).
  providerReference: string;
}

// Statut backend du paiement (BulkPaymentStatus) -> statut affiché.
const STATUS_MAP: Record<string, TxStatus> = {
  PENDING: 'EN_ATTENTE',
  VALIDATED: 'EN_COURS',
  IN_PROCESS: 'EN_COURS',
  PAYED: 'SUCCES',
  REJECTED: 'ECHEC',
  CANCELLED: 'ECHEC',
};

const STATUS_LABELS: Record<TxStatus, string> = {
  EN_ATTENTE: 'En attente',
  EN_COURS: 'En cours',
  SUCCES: 'Succès',
  ECHEC: 'Echec',
};

const STATUS_BADGES: Record<TxStatus, string> = {
  EN_ATTENTE: 'tx-attente',
  EN_COURS: 'tx-cours',
  SUCCES: 'tx-succes',
  ECHEC: 'tx-echec',
};

// Statut global de l'ordre. À compléter avec les valeurs de BulkPaymentOrderStatus
// (à défaut, la valeur brute est affichée dans le fichier).
const ORDER_STATUS_LABELS: Record<string, string> = {
  APPROVED: 'Approuvé',
};

// Neutralise l'injection de formule (CSV/Excel injection).
const neutralize = (v: string): string => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

// Nom de fichier sûr.
const fileSafe = (v: string): string => (v || 'NA').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '_');

@Component({
  selector: 'app-payment-execution-details',
  templateUrl: './payment-execution-details.component.html',
  styleUrls: [
    '../historyComponent/history.component.scss',
    './payment-execution-details.component.scss',
  ],
})
export class PaymentExecutionDetailsComponent implements OnInit {
  isLoading = true;
  orderLabel = '';
  payments: ExecutedPayment[] = [];
  filteredPayments: ExecutedPayment[] = [];

  // Lu dans le template (bouton Exporter) : ne doit pas être private.
  organizationName = '';

  private isSuperAdmin = false;
  private orderId = '';
  private organizationId = '';
  private orderReference = '';
  private orderStatus = '';
  private orderTotalAmount = 0;
  private adminName = '';

  search = '';
  executionDate = '';
  statusFilter = '';
  readonly statusOptions = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }));

  readonly pageSizeOptions = [10, 25, 50, 100];
  pageIndex = 0;
  pageSize = 10;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fetchBulkPaymentOrderByIdGQL: FetchBulkPaymentOrderByIdGQL,
    private fetchCurrentAdminGQL: FetchCurrentAdminGQL,
    private fetchOrganizationGQL: FetchOrganizationGQL,
    private snackBarService: SnackBarService,
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.isLoading = false;
      return;
    }
    this.orderId = id;

    forkJoin({
      currentUser: this.fetchCurrentAdminGQL.fetch({}, { fetchPolicy: 'no-cache' }),
      order: this.fetchBulkPaymentOrderByIdGQL.fetch({ id }, { fetchPolicy: 'network-only' }),
    }).subscribe({
      next: ({ currentUser, order: orderResult }) => {
        const admin = currentUser.data?.fetchCurrentAdmin;
        this.isSuperAdmin = (admin?.roles ?? []).includes('SUPER_ADMIN');
        this.adminName = `${admin?.firstName ?? ''} ${admin?.lastName ?? ''}`.trim();

        const order = orderResult.data?.fetchBulkPaymentOrderById;
        this.organizationId = order?.organization ?? '';

        // Le gestionnaire ne voit cette page que pour un ordre déjà validé (sinon flux d'approbation) ;
        // le super admin Mossall y accède quel que soit le statut.
        if (order && order.status !== BulkPaymentOrderStatus.Approved && !this.isSuperAdmin) {
          this.router.navigate(['/dashboard/payments/details', id], { replaceUrl: true });
          return;
        }

        this.orderLabel = order?.label ?? '';
        this.orderReference = order?.label ?? ''; // provisoire : pas de champ `reference` côté backend
        this.orderStatus = order?.status ?? '';
        this.orderTotalAmount = order?.totalAmount ?? 0;

        this.loadOrganizationName();

        // Date d'approbation du dernier approbateur (positionnement des fonds), commune à tout l'ordre.
        const executedAt = order ? orderExecutionDate(order.status, order.approvals) : undefined;
        this.payments = (order?.payments ?? []).map((p) => ({
          lastName: p.lastName,
          firstName: p.firstName,
          phone: this.formatPhone(p.phoneNumber),
          amount: p.amount,
          fees: p.fee ?? 0,
          status: STATUS_MAP[p.status] ?? 'EN_ATTENTE',
          operator: p.wallet === Wallet.Wave ? 'Wave' : 'Orange Money',
          executedAt,
          reason: this.orderLabel,
          failureReason: p.failureReason ?? '',
          // Fonds positionnés seulement pour un ordre approuvé : pas de référence sinon.
          providerReference: order.status === BulkPaymentOrderStatus.Approved ? (p.providerReference ?? '') : '',
        }));
        this.applyFilters();
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.snackBarService.showErrorSnackBar(4000, 'Impossible de charger le détail du paiement.');
      },
    });
  }

  // Nom de la société de l'ordre (et non celle de l'admin connecté, qui diffère pour un super admin).
  private loadOrganizationName(): void {
    if (!this.organizationId) {
      this.organizationName = 'NA';
      return;
    }
    this.fetchOrganizationGQL
      .fetch({ organizationId: this.organizationId }, { fetchPolicy: 'cache-first' })
      .subscribe({
        next: (res) => (this.organizationName = res.data?.fetchOrganization?.name ?? 'NA'),
        error: () => (this.organizationName = 'NA'),
      });
  }

  private formatPhone(phone: string): string {
    const d = (phone ?? '').replace(/\D/g, '').slice(-9);
    return d.length === 9 ? `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}` : (phone ?? '');
  }

  // Le récapitulatif porte sur tout l'ordre, indépendamment des filtres.
  get summary() {
    const total = this.payments.length;
    const isPending = (p: ExecutedPayment) => p.status === 'EN_ATTENTE' || p.status === 'EN_COURS';
    const isSuccess = (p: ExecutedPayment) => p.status === 'SUCCES';
    const isFailure = (p: ExecutedPayment) => p.status === 'ECHEC';
    const sum = (f: (p: ExecutedPayment) => boolean) =>
      this.payments.filter(f).reduce((acc, p) => acc + p.amount, 0);
    const count = (f: (p: ExecutedPayment) => boolean) => this.payments.filter(f).length;
    const pct = (n: number) => (total ? Math.round((n * 100) / total) : 0);

    return {
      total,
      successCount: count(isSuccess),
      successPct: pct(count(isSuccess)),
      failureCount: count(isFailure),
      failurePct: pct(count(isFailure)),
      pendingCount: count(isPending),
      pendingPct: pct(count(isPending)),
      totalSent: sum(isSuccess),
      totalFailed: sum(isFailure),
      totalPending: sum(isPending),
    };
  }

  get paginatedPayments(): ExecutedPayment[] {
    const start = this.pageIndex * this.pageSize;
    return this.filteredPayments.slice(start, start + this.pageSize);
  }

  applyFilters(): void {
    const search = this.search.trim().toLowerCase();
    const searchDigits = search.replace(/\s/g, '');

    this.filteredPayments = this.payments.filter((p) => {
      const matchSearch =
        !search ||
        `${p.lastName} ${p.firstName}`.toLowerCase().includes(search) ||
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(search) ||
        (!!searchDigits && p.phone.replace(/\s/g, '').includes(searchDigits));
      const matchStatus = !this.statusFilter || p.status === this.statusFilter;
      const matchDate =
        !this.executionDate || (!!p.executedAt && formatDate(p.executedAt, 'yyyy-MM-dd', 'fr') === this.executionDate);
      return matchSearch && matchStatus && matchDate;
    });
    this.pageIndex = 0;
  }

  resetFilters(): void {
    this.search = '';
    this.executionDate = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
  }

  statusLabel(s: TxStatus): string {
    return STATUS_LABELS[s];
  }

  statusBadge(s: TxStatus): string {
    return STATUS_BADGES[s];
  }

  // Export indépendant des filtres de l'écran : on part de this.payments, pas de filteredPayments.
  // (Si le PO décide que les filtres s'appliquent, remplacer par this.filteredPayments dans la feuille « Bénéficiaires ».)
  exportList(): void {
    if (!this.payments.length) return;

    // Cohérence : le total des lignes doit être égal au montant total de l'ordre.
    // On accepte soit la somme des montants, soit montants + frais (à confirmer avec le backend).
    const totalAmount = this.payments.reduce((a, p) => a + p.amount, 0);
    const totalWithFees = this.payments.reduce((a, p) => a + p.amount + p.fees, 0);
    if (totalAmount !== this.orderTotalAmount && totalWithFees !== this.orderTotalAmount) {
      this.snackBarService.showErrorSnackBar(
        4000,
        "Export impossible : le total des lignes diffère du montant de l'ordre.",
      );
      return;
    }

    // TODO audit : quand la mutation backend `logBulkPaymentExport(orderId)` sera livrée,
    // l'appeler (avec this.orderId) avant de générer le fichier.

    const now = new Date();
    const fmtDate = (d?: Date) => (d ? formatDate(d, 'dd/MM/yyyy', 'fr') : '');
    const txt = (v: string): XLSX.CellObject => ({ t: 's', v: neutralize(v) });
    // Téléphone : toujours une chaîne (garde les zéros / le "+"), format texte.
    const phone = (v: string): XLSX.CellObject => ({ t: 's', v, z: '@' });

    // --- Feuille « Bénéficiaires » ---
    const header = [
      'Nom',
      'Prénom',
      'Téléphone',
      'Opérateur',
      'Montant (XOF)',
      'Frais (XOF)',
      'Coût total (XOF)',
      'Motif du paiement',
      'Statut',
      "Motif d'échec",
      "Date d'exécution",
      'Id transaction partenaire',
    ];
    const body = this.payments.map((p) => [
      txt(p.lastName),
      txt(p.firstName),
      phone(p.phone),
      txt(p.operator),
      p.amount,
      p.fees,
      p.amount + p.fees,
      txt(p.reason),  
      txt(this.statusLabel(p.status)), // même libellé que l'écran
      txt(p.failureReason),
      fmtDate(p.executedAt),
      txt(p.providerReference),
    ]);
   
    const wsDetail = XLSX.utils.aoa_to_sheet([header, ...body]);
    wsDetail['!cols'] = [18, 18, 16, 14, 16, 14, 18, 30, 14, 30, 18, 28].map((wch) => ({ wch }));

    // --- Feuille « Récapitulatif » ---
    const statusRows = (Object.keys(STATUS_LABELS) as TxStatus[]).map((s) => {
      const list = this.payments.filter((p) => p.status === s);
      return [STATUS_LABELS[s], list.length, list.reduce((a, p) => a + p.amount, 0)];
    });
    const operatorRows = [...new Set(this.payments.map((p) => p.operator))].map((op) => {
      const list = this.payments.filter((p) => p.operator === op);
      const amount = list.reduce((a, p) => a + p.amount, 0);
      const fees = list.reduce((a, p) => a + p.fees, 0);
      return [op, list.length, amount, fees, amount + fees];
    });

    const recap: any[][] = [
      ['Récapitulatif'],
      [],
      ['Référence', txt(this.orderReference)],
      ['Libellé', txt(this.orderLabel)],
      ['Société', txt(this.organizationName)],
      ['Statut global', txt(ORDER_STATUS_LABELS[this.orderStatus] ?? this.orderStatus)],
      [],
      ['Statut', 'Nombre', 'Montant (XOF)'],
      ...statusRows,
      ['Total', this.payments.length, totalAmount],
      [],
      ['Opérateur', 'Nombre', 'Montant (XOF)', 'Frais (XOF)', 'Coût total (XOF)'],
      ...operatorRows,
      [],
      ['Généré le', formatDate(now, 'dd/MM/yyyy HH:mm', 'fr')],
      ['Généré par', txt(this.adminName)],
    ];
    const wsRecap = XLSX.utils.aoa_to_sheet(recap);
    wsRecap['!cols'] = [{ wch: 22 }, { wch: 28 }, { wch: 18 }, { wch: 16 }, { wch: 18 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Bénéficiaires');
    XLSX.utils.book_append_sheet(wb, wsRecap, 'Récapitulatif');

    XLSX.writeFile(wb, `${fileSafe(this.organizationName)}_${fileSafe(this.orderReference)}_detail.xlsx`);
  }

  retour(): void {
    if (this.isSuperAdmin) {
      this.router.navigate(['/dashboard/society/paiements', this.organizationId]);
    } else {
      this.router.navigate(['/dashboard/organization/payments/history']);
    }
  }
}

