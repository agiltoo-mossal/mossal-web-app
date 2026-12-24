import { Component, Input, OnChanges } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { filter, finalize, switchMap } from 'rxjs/operators';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';
import { ConfirmationDialogComponent } from './confirmation-dialog.component';
import { ApprovalFlowService, ApprovalLevel, ApprovalModule, Approver } from './approval-flow.service.component';

@Component({
  selector: 'app-module-approval-flow',
  templateUrl: './module-approval-flow.component.html',
  styleUrl: './module-approval-flow.component.scss',
})
export class ModuleApprovalFlowComponent implements OnChanges {
  @Input() organizationId?: string;
  @Input() module: ApprovalModule = 'SALARY_ADVANCE';

  levels: ApprovalLevel[] = [];
  approvers: Approver[] = [];
  isDefault = false;
  open = true;
  readonly ordinals = ['Premier', 'Deuxième', 'Troisième'];
  loading = false;
  loadFailed = false;
  saving = false;
  private saved: ApprovalLevel[] = [];

  constructor(
    private flowService: ApprovalFlowService,
    private snackBar: SnackBarService,
    private dialog: MatDialog,
  ) {}

  ngOnChanges(): void {
    if (this.organizationId) this.load();
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.flowService
      .load(this.organizationId!, this.module)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: ({ levels, approvers }) => {
          this.approvers = approvers;
          this.isDefault = levels.length === 0;
          this.saved = this.isDefault ? [{ level: 1, approverIds: [] }] : levels;
          this.reset();
        },
        error: () => (this.loadFailed = true),
      });
  }

  reset(): void {
    this.levels = this.saved.map((l) => ({ level: l.level, approverIds: [...l.approverIds] }));
  }

  setLevelCount(count: number): void {
    this.levels = Array.from({ length: count }, (_, i) => this.levels[i] ?? { level: i + 1, approverIds: [] });
  }

  add(level: ApprovalLevel, select: HTMLSelectElement): void {
    if (select.value) level.approverIds = [...level.approverIds, select.value];
    select.value = '';
  }

  available(level: ApprovalLevel): Approver[] {
    return this.approvers.filter((a) => !level.approverIds.includes(a.id));
  }

  initials(id: string): string {
    const a = this.approvers.find((x) => x.id === id);
    return a ? a.fullName.split(' ').map((w) => w[0]).join('').slice(0, 2) : '?';
  }

  remove(level: ApprovalLevel, id: string): void {
    level.approverIds = level.approverIds.filter((a) => a !== id);
  }

  name(id: string): string {
    const a = this.approvers.find((x) => x.id === id);
    return a ? `${a.fullName} (${a.role})` : 'Approbateur inconnu';
  }

  get isValid(): boolean {
    return this.levels.every((l) => l.approverIds.length > 0);
  }

  private removedApproverIds(): string[] {
    const ids = this.saved.flatMap((old) => {
      const current = this.levels.find((l) => l.level === old.level);
      return old.approverIds.filter((id) => !current?.approverIds.includes(id));
    });
    return [...new Set(ids)];
  }

  save(): void {
    if (!this.organizationId || !this.isValid || this.saving) return;
    this.saving = true;
    const removed = this.removedApproverIds();
    const impacted$ = removed.length
      ? this.flowService.countImpacted(this.organizationId, this.module, removed)
      : of(0);

    impacted$
      .pipe(
        switchMap((count) =>
          count === 0
            ? of(true)
            : this.dialog
                .open(ConfirmationDialogComponent, {
                  width: '450px',
                  data: {
                    message: `${count} demande(s) en cours sont concernées. Les niveaux déjà validés restent acquis ; les demandes en attente seront réaffectées selon le nouveau circuit.`,
                    confirmText: 'Continuer',
                    cancelText: 'Annuler',
                  },
                })
                .afterClosed(),
        ),
        filter(Boolean),
        switchMap(() => this.flowService.save(this.organizationId!, this.module, this.levels)),
        finalize(() => (this.saving = false)),
      )
      .subscribe({
        next: () => {
          this.snackBar.showSuccessSnackBar(3000, 'Circuit de validation enregistré.');
          this.load();
        },
        error: () => this.snackBar.showErrorSnackBar(),
      });
  }
}