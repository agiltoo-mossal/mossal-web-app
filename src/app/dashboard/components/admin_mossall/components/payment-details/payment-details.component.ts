import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import * as XLSX from 'xlsx';
import { BulkPaymentOrderStatus, BulkPaymentOrderType, FetchBulkPaymentOrderByIdGQL, FetchCurrentAdminGQL, Organization, Wallet } from 'src/graphql/generated';
import { CancelBulkPaymentOrderGQL, RelaunchApproversGQL } from 'src/graphql/generated';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';
import { MatDialog } from '@angular/material/dialog';
import { ReasonDialogComponent, ReasonDialogData } from '../../../reason-dialog/reason-dialog.component';
import { formatDate } from '@angular/common';
import { isPaymentSent, orderExecutionDate } from '../../../approver-order-view/payment-statut';


export interface Beneficiary {
  lastName: string;
  firstName: string;
  phone: string;
  amount: number;
  fees: number;
  operator: string;
}

export interface ApprovalStep {
  level: number;
  approbateurNom: string;
  position: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  isCurrentLevel: boolean;
  notifiedAt?: Date;
  rejectReason?: string;
}

export interface PaymentOrderDetails {
  label: string;
  beneficiariesCount: number;
  amount: number;
  operatorsCount: number;
  createdAt: Date;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  type: BulkPaymentOrderType;
  approvals: ApprovalStep[];
  beneficiaries: Beneficiary[];
  rejectedReason?: string;
  lastRelaunchAt?: Date;
  cancelledByName?: string;
  // Nombre de paiements déjà partis chez le prestataire (en cours ou payés).
  sentPaymentsCount: number;
  // Renseignée uniquement pour un ordre validé.
  executionDate?: Date;
}

@Component({
  selector: 'app-payment-details',
  templateUrl: './payment-details.component.html',
  styleUrls: ['./payment-details.component.scss']
})
export class PaymentDetailsComponent implements OnInit {
  currentStep = 1;
  organization: Organization | null = null;

  payment: PaymentOrderDetails | null = null;
  isLoading = true;
  orderId: string | null = null;

  isBeneficiairesOpen = true;

  isRelaunching = false;
  isCancelling = false;

  // Le super admin Mossall ne voit cet écran qu'en lecture seule (pas de modification/annulation/
  // relance d'un ordre d'une organisation dont il n'est pas le gestionnaire).
  isReadOnly = false;


  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fetchBulkPaymentOrderByIdGQL: FetchBulkPaymentOrderByIdGQL,
    private relaunchApproversGQL: RelaunchApproversGQL,
    private cancelBulkPaymentOrderGQL: CancelBulkPaymentOrderGQL,
    private snackBarService: SnackBarService,
    private fetchCurrentAdminGQL: FetchCurrentAdminGQL,
    private dialog: MatDialog,

  ) { }

  ngOnInit(): void {
    this.loadOrganizationBalance();

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.isLoading = false;
      return;
    }
    this.orderId = id;

    this.fetchBulkPaymentOrderByIdGQL
      .fetch({ id }, { fetchPolicy: 'network-only' })
      .subscribe({
        next: (res) => {
          const order = res.data?.fetchBulkPaymentOrderById;
          if (!order) { this.isLoading = false; return; }

          const approversByLevel = order.approversByLevel ?? [];
          const approvals = order.approvals ?? [];

          const lastRelaunchAt = order.lastRelaunchAt ? new Date(order.lastRelaunchAt) : undefined;

          const approvalSteps: ApprovalStep[] = approversByLevel.map((levelEntry) => {
            const level = levelEntry.level;
            const levelApprovers = levelEntry.approvers ?? [];
            const approval = approvals.find(a => a.level === level);
            const isCurrentLevel = level === (order.currentApprovalLevel ?? 1);

            let status: 'APPROVED' | 'PENDING' | 'REJECTED';
            if (approval?.approvedAt) {
              status = 'APPROVED';
            } else if (order.status === BulkPaymentOrderStatus.Rejected && level === order.currentApprovalLevel) {
              status = 'REJECTED';
            } else {
              status = 'PENDING';
            }

            return {
              level,
              approbateurNom: levelApprovers.map(a => `${a.firstName} ${a.lastName}`).join(' / '),
              position: [...new Set(levelApprovers.map(a => a.position).filter(Boolean))].join(' / '),
              status,
              isCurrentLevel,
              // Pour le niveau en cours, la date de notification reflète une éventuelle relance.
              notifiedAt: isCurrentLevel && lastRelaunchAt ? lastRelaunchAt : new Date(order.createdAt),
              rejectReason: status === 'REJECTED' ? (order.rejectedReason ?? undefined) : undefined,

            };
          });

          const payments = order.payments ?? [];
          const operators = new Set(payments.map(p => p.wallet)).size;

          const walletLabel: Record<string, string> = {
            [Wallet.Wave]: 'Wave',
            [Wallet.OrangeMoney]: 'Orange Money'
          };

          this.payment = {
            label: order.label,
            beneficiariesCount: payments.length,
            amount: order.totalAmount,
            operatorsCount: operators,
            createdAt: new Date(order.createdAt),
            status: order.status === BulkPaymentOrderStatus.Approved
              ? 'APPROVED'
              : order.status === BulkPaymentOrderStatus.Rejected
                ? 'REJECTED'
                : order.status === BulkPaymentOrderStatus.Cancelled
                  ? 'CANCELLED'
                  : 'PENDING',
            type: order.type ?? BulkPaymentOrderType.Manual,
            approvals: approvalSteps,
            rejectedReason: order.rejectedReason ?? undefined,
            lastRelaunchAt,
            cancelledByName: order.cancelledByUser
              ? `${order.cancelledByUser.firstName} ${order.cancelledByUser.lastName}`
              : undefined,
            executionDate: orderExecutionDate(order.status, approvals),
            sentPaymentsCount: payments.filter(p => isPaymentSent(p.status)).length,
            beneficiaries: payments.map(p => ({
              lastName: p.lastName,
              firstName: p.firstName,
              phone: p.phoneNumber,
              amount: p.amount,
              fees: p.fee ?? 0,
              operator: walletLabel[p.wallet] ?? p.wallet,
            })),
          };

          this.isLoading = false;
        },
        error: () => { this.isLoading = false; },
      });
  }

  beneficiaryTotal(b: Beneficiary): number {
    return (b.amount ?? 0) + (b.fees ?? 0);
  }

  goToHome(): void {
    this.router.navigate(['/dashboard/organization/payments']);
  }

  private loadOrganizationBalance(): void {
    this.fetchCurrentAdminGQL.fetch({}, { fetchPolicy: 'no-cache' }).subscribe({
      next: (result) => {
        if (result.data) {
          this.organization = result.data.fetchCurrentAdmin.organization as Organization;
          this.isReadOnly = (result.data.fetchCurrentAdmin.roles ?? []).includes('SUPER_ADMIN');
        }
      },
      // Si l'appel échoue, on n'affiche pas l'avertissement plutôt que de bloquer le parcours.
      error: () => { this.organization = null; },
    });
  }

  get statutLabel(): string {
    const labels: Record<string, string> = {
      APPROVED: 'Validé',
      REJECTED: 'Rejeté',
      PENDING: 'En attente',
      CANCELLED: 'Annulé',
    };
    return labels[this.payment?.status ?? ''] ?? '';
  }


  get isPending(): boolean {
    return this.payment?.status === 'PENDING';
  }

  get isApproved(): boolean {
    return this.payment?.status === 'APPROVED';
  }

  get isRejected(): boolean {
    return this.payment?.status === 'REJECTED';
  }

  get isCancelled(): boolean {
    return this.payment?.status === 'CANCELLED';
  }

  get lastApprovedApprover(): ApprovalStep | undefined {
    if (!this.payment) return undefined;
    const approved = this.payment.approvals.filter(a => a.status === 'APPROVED');
    return approved.length > 0 ? approved[approved.length - 1] : undefined;
  }

  get currentApproverWaiting(): ApprovalStep | undefined {
    return this.payment?.approvals.find(a => a.status === 'PENDING');
  }

  get rejectedApprover(): ApprovalStep | undefined {
    return this.payment?.approvals.find(a => a.status === 'REJECTED');
  }

  get hasSomeoneApproved(): boolean {
    return !!this.lastApprovedApprover;
  }

  // Modifier un ordre partiellement approuvé annule les validations déjà données (le backend les archive)
  // et relance le circuit au niveau 1.
  get isModifiable(): boolean {
    return this.isPending && !this.hasSentPayments;
  }

  // Dès qu'un paiement est parti, l'ordre ne peut plus être ni modifié (il serait renvoyé)
  // ni annulé (des fonds ont déjà été versés). Le backend applique la même règle.
  get hasSentPayments(): boolean {
    return (this.payment?.sentPaymentsCount ?? 0) > 0;
  }

  get isCancellable(): boolean {
    return this.isPending && !this.hasSentPayments;
  }

  get isBalanceInsufficient(): boolean {
    if (!this.organization || !this.payment) return false;
    return this.organization.balance < this.payment.amount;
  }

  get balanceAfterExecution(): number {
    if (!this.organization || !this.payment) return 0;
    return this.organization.balance - this.payment.amount;
  }
  // Nombre d'heures avant de pouvoir relancer à nouveau (0 si la relance est déjà possible).
  get hoursUntilNextRelaunch(): number {
    if (!this.payment?.lastRelaunchAt) return 0;
    const elapsedHours = (Date.now() - this.payment.lastRelaunchAt.getTime()) / (1000 * 60 * 60);
    return Math.max(0, Math.ceil(24 - elapsedHours));
  }

  get canRelaunch(): boolean {
    return this.hoursUntilNextRelaunch === 0;
  }

  relancerApprobateurs(): void {
    if (!this.orderId || !this.canRelaunch || this.isRelaunching) return;
    this.isRelaunching = true;
    this.relaunchApproversGQL.mutate({ id: this.orderId }).subscribe({
      next: ({ data }) => {
        this.isRelaunching = false;
        const relaunchedAt = data?.relaunchApprovers?.lastRelaunchAt
          ? new Date(data.relaunchApprovers.lastRelaunchAt)
          : new Date();
        if (this.payment) {
          this.payment.lastRelaunchAt = relaunchedAt;
          const currentStep = this.payment.approvals.find(a => a.isCurrentLevel);
          if (currentStep) currentStep.notifiedAt = relaunchedAt;
        }
        this.snackBarService.showSuccessSnackBar(4000, 'Les approbateurs ont été relancés avec succès');
      },
      error: (err) => {
        this.isRelaunching = false;
        const message = err?.message?.replace('GraphQL error: ', '') || 'Erreur lors de la relance des approbateurs.';
        this.snackBarService.showErrorSnackBar(4000, message);
      },
    });
  }

  renouvelerPaiement = (): void => {
    if (!this.orderId) return;
    this.router.navigate(['/dashboard/organization/payments/manual'], {
      queryParams: { renewFrom: this.orderId },
    });
  };

  // Les deux modes de création (saisie manuelle / import de fichier) partagent la même
  // table de bénéficiaires modifiable dans manual-payment ; le composant d'import ne sait
  // que traiter un fichier fraîchement déposé et ne peut pas recharger un ordre existant.
  modifierOrdre(): void {
    if (!this.orderId || !this.isModifiable) return;
    this.router.navigate(['/dashboard/organization/payments/manual'], {
      queryParams: { editOrderId: this.orderId },
    });
  }

  annulerOrdre(): void {
    if (!this.orderId || !this.isCancellable || this.isCancelling) return;

    const data: ReasonDialogData = {
      title: "Annuler l'ordre de paiement",
      icon: 'error_outline',
      message: `Êtes-vous sûr de vouloir annuler l'ordre '${this.payment?.label ?? ''}' ?`,
      reasonLabel: "Motif d'annulation",
      requiredMessage: "Le motif d'annulation est obligatoire.",
      warning: 'Cette action est irréversible.',
      confirmLabel: "Confirmer l'annulation",
      variant: 'danger',
    };
    this.dialog
      .open(ReasonDialogComponent, { width: '720px', data })
      .afterClosed()
      .subscribe((reason?: string) => {
        if (reason) this.cancelOrder(reason);
      });
  }

  private cancelOrder(reason: string): void {
    if (!this.orderId) return;
    this.isCancelling = true;
    this.cancelBulkPaymentOrderGQL.mutate({ id: this.orderId, reason }).subscribe({
      next: () => {
        this.isCancelling = false;
        this.snackBarService.showSuccessSnackBar(4000, 'Ordre de paiement annulé.');
        this.router.navigate(['/dashboard/organization/payments']);
      },
      error: (err) => {
        this.isCancelling = false;
        const message = err?.message?.replace('GraphQL error: ', '') || 'Erreur lors de l\'annulation de l\'ordre.';
        this.snackBarService.showErrorSnackBar(4000, message);
      },
    });
  }

  toggleBeneficiairesList(): void {
    this.isBeneficiairesOpen = !this.isBeneficiairesOpen;
  }

  downloadBeneficiaryList(): void {
    if (!this.payment?.beneficiaries?.length) return;

    const STATUT_LABELS: Record<string, string> = {
      APPROVED: 'Validé',
      REJECTED: 'Rejeté',
      PENDING: 'En attente',
    };
    // const statutGlobal = STATUT_LABELS[this.payment.status] ?? this.payment.status;
    const statutGlobal = this.statutLabel;
    // const rows = [
    //   ['Nom', 'Prénom', 'Téléphone', 'Montant', 'Opérateur', 'Statut'],
    //   ...this.payment.beneficiaries.map(b => [b.lastName, b.firstName, b.phone, b.amount, b.operator, statutGlobal]),
    // ];

    const executionDate = this.payment.executionDate
      ? formatDate(this.payment.executionDate, 'dd/MM/yyyy', 'fr')
      : undefined;
    const rows = [
      [
        'Nom', 'Prénom', 'Téléphone', 'Montant', 'Total des frais', 'Montant total', 'Opérateur', 'Statut',
        ...(executionDate ? ["Date d'exécution"] : []),
      ],
      ...this.payment.beneficiaries.map(b => [
        b.lastName, b.firstName, b.phone, b.amount, b.fees, this.beneficiaryTotal(b), b.operator, statutGlobal,
        ...(executionDate ? [executionDate] : []),
      ]),
    ];

    const beneficiaries = this.payment.beneficiaries;
    const sumBy = (pick: (b: Beneficiary) => number, filter: (b: Beneficiary) => boolean = () => true) =>
      beneficiaries.filter(filter).reduce((sum, b) => sum + (pick(b) ?? 0), 0);
    // toLocaleString('fr-FR') sépare les milliers par une espace insécable fine : on la remplace par une espace simple.
    const xof = (n: number) => `${n.toLocaleString('fr-FR').replace(/\s/g, ' ')} XOF`;

    const totalSent = sumBy(b => b.amount);
    const waveFees = sumBy(b => b.fees, b => b.operator === 'Wave');
    const orangeFees = sumBy(b => b.fees, b => b.operator === 'Orange Money');
    const totalFees = sumBy(b => b.fees);

    const summaryRows = [
      ['Indicateur', 'Valeur'],
      ['Montant total envoyé', xof(totalSent)],
      ['Frais Wave', xof(waveFees)],
      ['Frais Orange Money', xof(orangeFees)],
      ['Total frais opérateurs', xof(totalFees)],
      ['Coût total réel', xof(totalSent + totalFees)],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
    summarySheet['!cols'] = [{ wch: 26 }, { wch: 20 }];
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Bénéficiaires': worksheet, 'Récapitulatif financier': summarySheet },
      SheetNames: ['Bénéficiaires', 'Récapitulatif financier'],
    };
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8',
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    // Le nom du fichier doit correspondre exactement au libellé de l'ordre.
    const filename = (this.payment.label ?? 'ordre').replace(/[\\/]/g, '-');
    a.download = `${filename}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  back(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    } else {
      this.router.navigate(['..'], { relativeTo: this.route });
    }
  }
}
