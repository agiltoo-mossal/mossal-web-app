import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-credit-confirm-dialog',
  template: `
    <h2 mat-dialog-title style="color:#000066">Confirmer le crédit</h2>
    <mat-dialog-content>
      <p><strong>Société :</strong> {{ data.society }}</p>
      <p><strong>Montant :</strong> {{ data.amount | number:'1.0-0':'fr' }} XOF</p>
      <p><strong>Référence :</strong> {{ data.reference }}</p>
      <p><strong>Mode :</strong> {{ data.modeLabel }}</p>
      <p><strong>Nouveau solde estimé :</strong> {{ data.estimatedBalance | number:'1.0-0':'fr' }} XOF</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button type="button" (click)="ref.close(false)">Annuler</button>
      <button type="button" class="submit-button" (click)="ref.close(true)">Confirmer</button>
    </mat-dialog-actions>
  `,
})
export class CreditConfirmDialogComponent {
  constructor(
    public ref: MatDialogRef<CreditConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}
}