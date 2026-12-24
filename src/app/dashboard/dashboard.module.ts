import { ResetApprovalFlowDialogComponent } from './components/flux-approbation.component/reset-approval-flow-dialog/reset-approval-flow-dialog.component';
import { MatSelectModule } from '@angular/material/select';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardComponent } from './dashboard.component';
import { DashboardRoutingModule } from './dashboard-routing.module';
import { OverviewComponent } from './components/overview/overview.component';
import { RouterModule } from '@angular/router';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatIconModule } from '@angular/material/icon';

import { RequestsListComponent } from './components/requests-list/requests-list.component';
import { Ng2GoogleChartsModule } from 'ng2-google-charts';
import { UserDetailsModule } from '../shared/components/user-details/user-details.module';
import { HeaderModule } from '../shared/components/header/header.module';
import { DropdownModule } from '../shared/directives/dropdown/dropdown.module';
import { UserComponent } from './components/user/user.component';
import { NotificationsComponent } from './components/notifications/notifications.component';
import { RequiresConfirmationModule } from '../shared/directives/requires-confirmation/requires-confirmation.module';
import { MatDialogModule } from '@angular/material/dialog';
import { NgApexchartsModule } from 'ng-apexcharts';
import { RefundChartsComponent } from './components/overview/components/refund-charts/refund-charts.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SidebarModule } from '../shared/components/sidebar/sidebar.module';
import { FrenchDatePipe } from '../shared/pipes/french-date/french-date.pipe';
import { SortDescPipe } from '../shared/pipes/sort-desc/sort-desc.pipe';
import { NotificationsService } from './components/notifications/notifications.service';
import { RangeFilterPipe } from '../shared/pipes/range-filter/range-filter.pipe';
import { DateRangerFilterPipe } from '../shared/pipes/date-range-filter/date-ranger-filter.pipe';
import { PropertyMatchPipe } from '../shared/pipes/property-match/property-match.pipe';
import { FilterModule } from '../shared/pipes/filter/filter.module';
import { DemandeStatusModule } from '../shared/pipes/demande-status/demande-status.module';
import { OrganizationComponent } from './components/organization/organization.component';
import { ActivitiesComponent } from './components/activities/activities.component';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { CardDashboardComponent } from '../shared/card-dashboard/card-dashboard.component';
import { OrganizationFileModule } from '../shared/components/organization-file/organization-file.module';
import { MatTabsModule } from '@angular/material/tabs';
import { OrganizationSettingGeneralComponent } from './components/organization-setting-general/organization-setting-general.component';
import { OrganizationSettingEmergencyComponent } from './components/organization-setting-emergency/organization-setting-emergency.component';
import { ToggleSlideModule } from '../shared/components/toggle-slide/toggle-slide.module';
import { OrganizationSettingEventComponent } from './components/organization-setting-event/organization-setting-event.component';
import { OrganizationSettingSalaryComponent } from './components/organization-setting-salary/organization-setting-salary.component';
import { OrganizationSettingSalaryRefundComponent } from './components/organization-setting-salary-refund/organization-setting-salary-refund.component';
import { TableSalaryModule } from '../shared/components/table-salary/table-salary.module';
import { RequestEmergencyComponent } from './components/request-emergency/request-emergency.component';
import { CreateEventModule } from '../shared/components/create-event/create-event.module';
import { SettingModule } from '../shared/components/settings/settings.module';
import { RequestEventComponent } from './components/request-event/request-event.component';
import { RequestSalaryComponent } from './components/request-salary/request-salary.component';
import { RequestMonthlyRepayableAdvanceComponent } from './components/request-monthly-repayable-advance/request-monthly-repayable-advance.component';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { RequestDetailsComponent } from './components/request-details/request-details.component';
import { DashboardAdminComponent } from './dashboard-admin/dashboard-admin.component';
import { UserAdminMossallComponent } from './components/user_admin_mossall/user_admin_mossall.component';
import { ConfirmationDialogComponent } from './components/organization-setting-general/confirmation-dialog.component';
import { OrganizationBalanceModule } from './components/society/components/organization-balance/organization-balance.module';
import { OverviewComponent as PaymentsOverviewComponent } from './components/payments/overview/overview.component';
import { AvancesComponent } from './components/avancesComponent/avances.component';
import { ImportFichierComponent } from './components/import-fichier-component/import-fichier.component';
import { ManualPaymentComponent } from './components/manual-payment.component/manual-payment.component';
import { FluxApprobationComponent } from './components/flux-approbation.component/flux-approbation.component';
import { PaymentDetailsComponent } from './components/admin_mossall/components/payment-details/payment-details.component';
import { HistoryComponent } from './components/historyComponent/history.component';
import { PaymentExecutionDetailsComponent } from './components/payment-execution-details/payment-execution-details.component';
import { TrackingApprovalsComponent } from './components/tracking-approvals/tracking-approvals.component';
import { TrackingApprovalsDetailsComponent } from './components/tracking-approvals-details/tracking-approvals-details.component';
import { RejectPaymentDialogComponent } from './components/reject-payment-dialog/reject-payment-dialog.component';
import { ReasonDialogComponent } from './components/reason-dialog/reason-dialog.component';
import { ApproverOrderViewComponent } from './components/approver-order-view/approver-order-view.component';
import { ApproveConfirmationDialogComponent } from './components/approve-confirmation-dialog/approve-confirmation-dialog.component';
import { ApproverRemovalWarningDialogComponent } from './components/flux-approbation.component/approver-removal-warning-dialog/approver-removal-warning-dialog.component';
import { ModuleApprovalFlowComponent } from './components/organization-setting-general/module-approval-flow.component';


@NgModule({
  declarations: [
    DashboardComponent,
    OverviewComponent,
    RequestsListComponent,
    UserComponent,
    UserAdminMossallComponent,
    RequestEmergencyComponent,
    NotificationsComponent,
    RefundChartsComponent,
    OrganizationComponent,
    ActivitiesComponent,
    CardDashboardComponent,
    OrganizationSettingGeneralComponent,
    OrganizationSettingEmergencyComponent,
    OrganizationSettingEventComponent,
    OrganizationSettingSalaryComponent,
    OrganizationSettingSalaryRefundComponent,
    RequestEventComponent,
    RequestSalaryComponent,
    RequestMonthlyRepayableAdvanceComponent,
    RequestDetailsComponent,
    DashboardAdminComponent,
    ConfirmationDialogComponent,
    PaymentsOverviewComponent,
    AvancesComponent,
    ImportFichierComponent,
    ManualPaymentComponent,
    FluxApprobationComponent,
    PaymentDetailsComponent,
    HistoryComponent,
    PaymentExecutionDetailsComponent,
    TrackingApprovalsComponent,
    TrackingApprovalsDetailsComponent,
    RejectPaymentDialogComponent,
    ReasonDialogComponent,
    ApproverOrderViewComponent,
    ApproveConfirmationDialogComponent,
    ResetApprovalFlowDialogComponent,
    ApproverOrderViewComponent,
    ApproverRemovalWarningDialogComponent,
    ModuleApprovalFlowComponent
  ],
  imports: [
    CreateEventModule,
    CommonModule,
    DashboardRoutingModule,
    RouterModule,
    FlexLayoutModule,
    MatTabsModule,
    MatIconModule,
    Ng2GoogleChartsModule,
    UserDetailsModule,
    HeaderModule,
    DropdownModule,
    RequiresConfirmationModule,
    MatDialogModule,
    ReactiveFormsModule,
    NgApexchartsModule,
    FormsModule,
    SidebarModule,
    FrenchDatePipe,
    SortDescPipe,
    RangeFilterPipe,
    DateRangerFilterPipe,
    PropertyMatchPipe,
    FilterModule,
    DemandeStatusModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatInputModule,
    MatFormFieldModule,
    OrganizationFileModule,
    ToggleSlideModule,
    TableSalaryModule,
    SettingModule,
    MatDialogModule, // Pour la gestion des dialogues (modales)
    MatFormFieldModule, // Pour les champs de formulaire stylés
    MatInputModule, // Pour les champs d'entrée
    MatButtonModule, // Pour les boutons
    MatDatepickerModule, // Pour le sélecteur de dates
    MatNativeDateModule, // Fournit la gestion des dates natives
    MatIconModule,
    MatDialogModule,
    OrganizationBalanceModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatNativeDateModule ,
    MatDatepickerModule ,
  ],
  providers: [NotificationsService],
})
export class DashboardModule { }
