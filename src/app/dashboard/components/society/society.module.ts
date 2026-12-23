import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SocietyComponent } from './society.component';
import { SocietyRoutingModule } from './society-routing.module';
import { OverviewComponent } from './components/overview/overview.component';
import { CreateSocietyComponent } from './components/create-society/create-society.component';
import { UserDetailsModule } from 'src/app/shared/components/user-details/user-details.module';
import { MatIconModule } from '@angular/material/icon';
import { FlexLayoutModule } from '@angular/flex-layout';
import { DropdownModule } from 'src/app/shared/directives/dropdown/dropdown.module';
import { EditSocietyComponent } from './components/edit-society/edit-society.component';
import { FormSocietyComponent } from './components/form-society/form-society.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FilterModule } from 'src/app/shared/pipes/filter/filter.module';
import { RequiresConfirmationModule } from 'src/app/shared/directives/requires-confirmation/requires-confirmation.module';
import { FileUploadComponent } from 'src/app/shared/components/file-upload/file-upload.component';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FileUploadModule } from 'src/app/shared/components/file-upload/file-upload.module';
// import { DetailSocietyComponent } from './components/detail-society/detail-society.component';
import { DemandeStatusModule } from 'src/app/shared/pipes/demande-status/demande-status.module';
import { AddCreditComponent } from './components/add-credit/add-credit.component';
import { DetailSocietyComponent } from './components/detail-society/detail-society.component';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Ng2GoogleChartsModule } from 'ng2-google-charts';
import { OperationChartsComponent } from './components/operation-charts/operation-charts.component';
import { FrenchDatePipe } from 'src/app/shared/pipes/french-date/french-date.pipe';
import { OrganizationBalanceModule } from './components/organization-balance/organization-balance.module';
import { SocietyDemandesComponent } from './components/society-demandes/society-demandes.component';
import { SocietyPaymentsComponent } from './components/society-payments/society-payments.component';
import { SocietyCreditHistoryComponent } from './components/society-credit-history/society-credit-history.component';
import { CreditConfirmDialogComponent } from './components/add-credit/credit-confirm-dialog.component';
import { MatDialogModule } from '@angular/material/dialog';
import { DebitOperationComponent } from './components/debit-operation/debit-operation.component';

@NgModule({
  declarations: [
    SocietyComponent,
    OverviewComponent,
    CreateSocietyComponent,
    EditSocietyComponent,
    FormSocietyComponent,
    DetailSocietyComponent, 
    AddCreditComponent,
    DebitOperationComponent,
    CreditConfirmDialogComponent,
    OperationChartsComponent,
    SocietyDemandesComponent,
    SocietyPaymentsComponent,
    SocietyCreditHistoryComponent,
  ],
  imports: [
    CommonModule,
    SocietyRoutingModule,
    UserDetailsModule,
    MatIconModule,
    FlexLayoutModule,
    DropdownModule,
    ReactiveFormsModule,
    FilterModule,
    FormsModule,
    RequiresConfirmationModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatInputModule,
    MatFormFieldModule,
    FileUploadModule,
    DemandeStatusModule,
    MatIconModule,
    Ng2GoogleChartsModule,
    NgApexchartsModule,
    FrenchDatePipe,
    OrganizationBalanceModule,
    CommonModule,                   
    MatDialogModule, 

  ],
  exports: [SocietyComponent],
})
export class SocietyModule { }
