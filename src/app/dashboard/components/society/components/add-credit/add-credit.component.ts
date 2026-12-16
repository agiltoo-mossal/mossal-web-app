import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';
import { AddCreditGQL, FetchOrganizationGQL, Organization } from 'src/graphql/generated';
import { CreditConfirmDialogComponent } from './credit-confirm-dialog.component';

@Component({
  selector: 'app-add-credit',
  templateUrl: './add-credit.component.html',
  styleUrl: './add-credit.component.scss'
})
export class AddCreditComponent {
  societyId: string;
  formText = "Ajout d'une opération de crédit";
  creditForm: FormGroup;
  isLoading = false;
  society = '';

  constructor(
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router,
    private dialog: MatDialog,
    private snackBarService: SnackBarService,
    private addCreditGQL: AddCreditGQL,
    private fetchOrganizationGQL: FetchOrganizationGQL,
  ) {
    this.societyId = this.route.snapshot.paramMap.get('id');
    this.getOrganization();

    this.creditForm = this.fb.group({
      amount: ['', [Validators.required, Validators.pattern(/^[1-9]\d*$/)]],
      operation: ['', Validators.required],
      reference: ['', [Validators.required, Validators.maxLength(100)]],
    });

    // efface l'erreur "référence déjà utilisée" dès que l'utilisateur modifie le champ
    this.creditForm.get('reference').valueChanges.subscribe(() => {
      const ctrl = this.creditForm.get('reference');
      if (ctrl.hasError('duplicate')) {
        const { duplicate, ...rest } = ctrl.errors;
        ctrl.setErrors(Object.keys(rest).length ? rest : null);
      }
    });
  }

  get amount(): number {
    return Number(this.creditForm.get('amount').value) || 0;
  }

  getOrganization(): void {
    this.fetchOrganizationGQL
      .fetch({ organizationId: this.societyId }, { fetchPolicy: 'no-cache' })
      .subscribe({
        next: (result) => {
          const org = result.data.fetchOrganization as Organization;
          this.society = org.name;
        },
        error: () => this.snackBarService.showErrorSnackBar(5000, 'Erreur lors du chargement'),
      });
  }

  submitForm(): void {
    if (this.creditForm.invalid || this.isLoading) {
      this.creditForm.markAllAsTouched();
      return;
    }

    const { operation, reference } = this.creditForm.value;

    this.dialog
      .open(CreditConfirmDialogComponent, {
        width: '460px',
        data: {
          society: this.society,
          amount: this.amount,
          operation,
          reference,
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.addCredit();
      });
  }

  cancel(): void {
    this.router.navigate(['/dashboard/society']);
  }

  private addCredit(): void {
    if (this.isLoading) return;
    this.isLoading = true;

    const { amount, operation, reference } = this.creditForm.value;
    const creditInput = {
      amount: Number(amount),
      operation,
      reference,
    };

    this.addCreditGQL
      .mutate({ creditInput, organizationId: this.societyId })
      .subscribe({
        next: (result) => {
          this.isLoading = false;
          if (result.data) {
            this.router.navigate(['/dashboard/society']);
            this.snackBarService.showSuccessSnackBar(
              3000,
              `Le compte de ${this.society} a été crédité de ${Number(amount).toLocaleString('fr-FR')} XOF.`
            );
          }
        },
        error: (error) => {
          this.isLoading = false;
          console.error('addCredit error:', error);
          console.error('graphQLErrors:', JSON.stringify(error?.graphQLErrors, null, 2));
          console.error('networkError:', error?.networkError?.error ?? error?.networkError);          const msg = (error?.graphQLErrors?.[0]?.message ?? error?.message ?? '').toLowerCase();

          if (msg.includes('référence') || msg.includes('reference') || msg.includes('duplicate')) {
            this.creditForm.get('reference').setErrors({ duplicate: true });
            this.creditForm.get('reference').markAsTouched();
          } else if (msg.includes('plafond') || msg.includes('limit')) {
            this.snackBarService.showErrorSnackBar(5000, error.graphQLErrors[0].message);
          } else {
            this.snackBarService.showErrorSnackBar(5000, 'Une erreur est survenue. Veuillez réessayer.');
          }
        },
      });
  }
}



// import { Component } from '@angular/core';
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { ActivatedRoute, Router } from '@angular/router';
// import { SnackBarService } from 'src/app/shared/services/snackbar.service';
// import { AddCreditGQL, FetchOrganizationGQL, Organization } from 'src/graphql/generated';

// @Component({
//   selector: 'app-add-credit',
//   templateUrl: './add-credit.component.html',
//   styleUrl: './add-credit.component.scss'
// })
// export class AddCreditComponent {
//   societyId: string;
//   formText: string = "Ajout d'une opération de crédit";
//   creditForm: FormGroup;
//   isLoading: boolean = false;
//   society: string = '';

//   constructor(private route: ActivatedRoute,
//     private fb: FormBuilder,
//     private router: Router,
//     private snackBarService: SnackBarService,
//     private addCreditGQL: AddCreditGQL,
//     private fetchOrganizationGQL: FetchOrganizationGQL,

//   ) {
//     this.route.paramMap.subscribe((params) => {
//       this.societyId = params.get('id');
//       console.log('societyId ID:', this.societyId);
//     });

//     this.getOrganization();

//     this.creditForm = this.fb.group({
//       amount: [
//         '',
//         [
//           Validators.required,
//           Validators.pattern(/^[1-9]\d*(\.\d+)?$/)
//         ]
//       ],
//       operation: ['', Validators.required],
//     });
//   }

//   submitForm(): void {
//     console.log('Form invalid:', this.creditForm.invalid, 'Loading:', this.isLoading);

//     if (this.creditForm.invalid || this.isLoading) {
//       this.creditForm.markAllAsTouched();
//       return;
//     }

//     this.isLoading = true;

//     this.addCredit();
//   }

//   getOrganization(): void {
//     this.fetchOrganizationGQL
//       .fetch(
//         { organizationId: this.societyId },
//         { fetchPolicy: 'no-cache' }
//       )
//       .subscribe({
//         next: (result) => {
//           const organization = result.data.fetchOrganization as Organization;
//           this.society = organization.name;
//           console.log('Organisation récupérée:', this.society);
//         },
//         error: (error) => {
//           console.error('Erreur:', error);
//           this.snackBarService.showErrorSnackBar(5000, 'Erreur lors du chargement');
//         }
//       });
//   }

//   private addCredit(): void {
//     this.addCreditGQL
//       .mutate({ creditInput: this.creditForm.value, organizationId: this.societyId })
//       .subscribe({
//         next: (result) => {
//           this.isLoading = false;
//           if (result.data) {
//             this.router.navigate(['/dashboard/society']);
//             this.snackBarService.showSuccessSnackBar(3000,
//               "Opération ajoutée avec succès."
//             );
//           }
//         },
//         error: (error) => {
//           console.error('Erreur lors de la création:', error);
//           this.snackBarService.showSnackBar('Une erreur est survenue lors de la création');
//           this.isLoading = false;
//         }
//       });
//   }

// }