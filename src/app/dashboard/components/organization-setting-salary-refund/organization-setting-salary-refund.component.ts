import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { differenceInDays } from 'date-fns';
import { lastValueFrom } from 'rxjs';
import { SnackBarService } from 'src/app/shared/services/snackbar.service';
import {
  AmountUnit,
  CategorySociopro,
  CategorySocioproService,
  CreateCategorySocioproServiceGQL,
  CreateOrganistionServiceGQL,
  DurationUnit,
  FetchCategorySocioprosGQL,
  FetchCurrentAdminGQL,
  FetchOrganisationServiceByOrganisationIdAndServiceIdGQL,
  OrganisationServiceInput,
  OrganisationServiceUpdateInput,
  Organization,
  Service,
  UpdateCategorySocioproServiceGQL,
  UpdateOrganisationServiceGQL,
} from 'src/graphql/generated';
import Swal from 'sweetalert2';
import { ActivationService } from '../organization/activation.service';
import { allowedDurations, dueDate, remainingMonthsInYear } from './calendar-year.util';

const GENERAL_TAB = 'Paramètres généraux';

@Component({
  selector: 'app-organization-setting-salary-refund',
  templateUrl: './organization-setting-salary-refund.component.html',
  styleUrl: './organization-setting-salary-refund.component.scss',
})
export class OrganizationSettingSalaryRefundComponent {
  initialStartDate: Date | null = null;
  initialEndDate: Date | null = null;

  categories: Partial<CategorySociopro & { error: boolean }>[] = [];
  listCategorieService: Partial<CategorySocioproService>[] = [];
  disableButton: boolean = false; // Par défaut, le bouton de sauvegarde est désactivé

  organization: Organization;
  organisationServiceId: string;
  isActive: boolean = false;
  activated: boolean = true;
  selectedCategorie: any;
  selectedCategorieId: string;
  formDate: FormGroup;

  dataForm: any;
  validDate: boolean = true;

  // Limite à l'année civile (propre à l'organisation)
  limitToCalendarYear = false;
  generalRefundDuration = 1;
  readonly currentYear = new Date().getFullYear();

  @Output() activeService: EventEmitter<{
    isActive: boolean;
    organisationServiceId: string;
  }> = new EventEmitter();
  @Input() service: Partial<Service>;

  constructor(
    private updateService: UpdateOrganisationServiceGQL,
    private listCategorieGQL: FetchCategorySocioprosGQL,
    private defineService: CreateOrganistionServiceGQL,
    private snackBarService: SnackBarService,
    private fetchCurrentAdminGQL: FetchCurrentAdminGQL,
    private updateCategorySocioproServiceGQL: UpdateCategorySocioproServiceGQL,
    private createCategorySocioproServiceGQL: CreateCategorySocioproServiceGQL,
    private activationInformationService: ActivationService,
    private organizationService: FetchOrganisationServiceByOrganisationIdAndServiceIdGQL,
    private formBuilder: FormBuilder
  ) {
    this.formDate = this.formBuilder.group({
      startDate: [null, Validators.required],
      endDate: [null, [Validators.required, this.pastDateValidator]],
    });
    this.formDate.valueChanges.subscribe((value) => {
      if (this.formDate.valid) {
        this.calculateRefundDuration(value.startDate, value.endDate);
      }

      this.disableButton =
        this.initialStartDate?.getTime() !== value.startDate?.getTime() ||
        this.initialEndDate?.getTime() !== value.endDate?.getTime();
    });
  }

  pastDateValidator(control: { value: Date | null }) {
    if (!control.value) return null;
    return new Date(control.value) < new Date() ? { pastDate: true } : null;
  }

  get dateStart() {
    return this.formDate.get('startDate');
  }
  get dateEnd() {
    return this.formDate.get('endDate');
  }

  get isGeneralTab(): boolean {
    return this.selectedCategorie?.categorySociopro?.title === GENERAL_TAB;
  }

  get deadlineDay(): number | undefined {
    return this.organization?.demandeDeadlineDay ?? undefined;
  }

  /** Durée imposée par la limite à l'année civile, null si la limite est inactive. */
  get lockedRefundDuration(): number | null {
    return this.limitToCalendarYear
      ? remainingMonthsInYear(this.deadlineDay)
      : null;
  }

  get collaboratorDurations(): number[] {
    return allowedDurations(
      this.lockedRefundDuration ?? this.generalRefundDuration
    );
  }

  dueDateLabel(months: number): string {
    return dueDate(months, this.deadlineDay).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  async ngOnInit() {
    this.organization = (await lastValueFrom(this.fetchCurrentAdminGQL.fetch()))
      .data.fetchCurrentAdmin.organization as Organization;
    this.organizationService
      .fetch(
        {
          organisationId: this.organization.id,
          serviceId: this.service.id,
        },
        { fetchPolicy: 'no-cache' }
      )
      .subscribe({
        next: (response) => {
          const data = response.data
            ?.fetchOrganisationServiceByOrganisationIdAndServiceId as any;
          if (data) {
            this.organisationServiceId = data.id;
            this.dataForm = data;
            this.activated = data.activated;
            this.limitToCalendarYear = !!data.limitToCalendarYear;
            this.generalRefundDuration = data.refundDuration;
            if (data.activatedAt) {
              const start = new Date(data.activatedAt);
              const end = new Date(
                start.getTime() +
                data.activationDurationDay * 24 * 60 * 60 * 1000
              );

              this.initialStartDate = start;
              this.initialEndDate = end;

              this.formDate.setValue({ startDate: start, endDate: end });
              this.formDate.markAsPristine();
              this.disableButton = false;
            }
            this.listCategorieService = [
              {
                amount: data.amount,
                amountUnit: data.amountUnit,
                refundDuration: data.refundDuration,
                refundDurationUnit: data.refundDurationUnit,
                activated: data.activated,
                activatedAt: data.activatedAt,
                autoValidate: data.autoValidate,
                categorySociopro: { title: GENERAL_TAB } as any,
              },
              ...(data.categoriesocioproservices || []),
            ];
          } else {
            this.activated = true;
            this.listCategorieService = [
              {
                amount: 0,
                amountUnit: AmountUnit.Fixed,
                refundDuration: 1,
                refundDurationUnit: DurationUnit.Month,
                activated: true,
                activatedAt: null,
                autoValidate: true,
                categorySociopro: { title: GENERAL_TAB } as any,
              },
            ];
          }
          this.selectedCategorie = this.listCategorieService[0];
        },
        error: (err) => console.log(err),
      });

    this.listCategorieGQL
      .fetch({ queryConfig: { limit: 10 } }, { fetchPolicy: 'no-cache' })
      .subscribe({
        next: (resp) => {
          this.categories = [...resp.data.fetchCategorySociopros.results];
        },
        error: (err) => console.log(err),
      });
  }

  onChangeCategorie(event: Event) {
    const cate = this.categories.find(
      (item) => item?.id == this.selectedCategorieId
    );
    if (
      this.listCategorieService.some(
        (item) => item.categorySociopro?.title === cate.title
      )
    ) {
      this.snackBarService.showSnackBar('Cette catégorie est déjà ajoutée');
      return;
    }
    if (!this.organisationServiceId) {
      this.snackBarService.showSnackBar(
        'Veuillez enregistrer les paramètres avant d’ajouter une catégorie'
      );
      return;
    }
    this.listCategorieService = [
      ...this.listCategorieService,
      {
        activated: true,
        amount: 0,
        amountUnit: AmountUnit.Fixed,
        autoValidate: true,
        organisationServiceId: this.organisationServiceId,
        categorySocioproId: cate?.id || '',
        categorySociopro: cate,
        refundDuration: 1,
        refundDurationUnit: DurationUnit.Month,
        activatedAt: null,
      } as any,
    ];
  }

  calculateRefundDuration(startDate: Date, endDate: Date) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    this.validDate = start <= end;
    this.dataForm = {
      ...this.dataForm,
      activatedAt: start.toISOString(),
      activationDurationDay: this.validDate ? differenceInDays(end, start) : 0,
    };
  }

  handleServiceActivationChange(isActive: boolean) {
    this.isActive = isActive;
    this.activated = isActive;
    this.disableButton = true;
    this.activationInformationService.setActivationState(
      this.service.id,
      isActive
    );
  }

  handleCalendarYearLimitChange(limit: boolean) {
    this.limitToCalendarYear = limit;
    this.disableButton = true;
  }

  saveSettings() {
    Swal.fire({
      title: 'Voulez-vous enregistrer les modifications?',
      showCancelButton: true,
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non',
    }).then((result) => {
      if (!result.isConfirmed) return;

      // limitToCalendarYear est retiré ici : il ne doit pas partir
      // dans l'input des catégories (rejet GraphQL sinon).
      const {
        selectedCategory,
        startDate,
        endDate,
        __typename,
        organizationId,
        serviceId,
        amountPercentage,
        categoriesocioproservices,
        events,
        service,
        organization,
        id,
        activationDurationDay,
        limitToCalendarYear,
        ...dataForm
      } = this.dataForm ?? {};
      this.dataForm = dataForm;

      if (this.isGeneralTab) {
        this.saveGeneralSettings();
      } else {
        this.saveCategorySettings();
      }
    });
  }

  private saveGeneralSettings() {
    if (this.formDate.invalid) {
      this.formDate.markAllAsTouched();
      return;
    }
    const start = this.dateStart.getRawValue();
    const end = this.dateEnd.getRawValue();
    const payload = {
      ...this.dataForm,
      activated: this.activated,
      activatedAt: start ? new Date(start).toISOString() : null,
      activationDurationDay:
        start && end ? differenceInDays(new Date(end), new Date(start)) : null,
      limitToCalendarYear: this.limitToCalendarYear,
    };
    if (this.limitToCalendarYear) {
      // On conserve la durée configurée : elle revient si la limite est désactivée.
      payload.refundDuration = this.generalRefundDuration;
    }

    if (this.organisationServiceId) {
      this.updateOrganisationService(this.organisationServiceId, payload);
    } else {
      this.createOrganisationService(
        payload,
        this.organization.id,
        this.service.id
      );
    }
  }

  private saveCategorySettings() {
    delete this.dataForm?.activatedAt;
    const categorySocioproServiceInput = { ...this.dataForm };
    if (this.limitToCalendarYear) {
      // Durée en lecture seule : on garde celle configurée pour la catégorie.
      categorySocioproServiceInput.refundDuration =
        this.selectedCategorie?.refundDuration;
    }
    const selectedUpdate = this.listCategorieService.find(
      (item) => item?.id && item.id === this.selectedCategorie?.id
    );

    if (!selectedUpdate) {
      this.createCategorySocioproServiceGQL
        .mutate({
          categorySocioproId: this.selectedCategorie.categorySocioproId,
          categorySocioproServiceInput,
          organisationServiceId: this.organisationServiceId,
        })
        .subscribe({
          next: () =>
            this.snackBarService.showSnackBar(
              `Nouveaux paramètres de plafond enregistrés sur le service ${this.selectedCategorie.categorySociopro?.title}`
            ),
          error: () =>
            this.snackBarService.showSnackBar(
              "Une erreur est survenue lors de l'enregistrement des paramètres du service"
            ),
        });
    } else {
      this.updateCategorySocioproServiceGQL
        .mutate({
          categorySocioproServiceId: selectedUpdate.id,
          categorySocioproServiceInput,
        })
        .subscribe({
          next: () =>
            this.snackBarService.showSnackBar('Paramètres enregistrés'),
          error: () =>
            this.snackBarService.showSnackBar(
              'Une configuration est déjà mise en place'
            ),
        });
    }
  }

  createOrganisationService(
    organisationServiceInput: OrganisationServiceInput,
    organisationId: string,
    serviceId: string
  ) {
    this.defineService
      .mutate({ organisationId, serviceId, organisationServiceInput })
      .subscribe({
        next: () =>
          this.snackBarService.showSnackBar('Paramètres du service enregistrés'),
        error: (err) => {
          console.log(err);
          this.snackBarService.showSnackBar(
            "Une erreur est survenue lors de l'enregistrement des paramètres du service"
          );
        },
      });
  }

  updateOrganisationService(
    organisationServiceId: string,
    organisationServiceInput: OrganisationServiceUpdateInput
  ) {
    this.updateService
      .mutate({ organisationServiceId, organisationServiceInput })
      .subscribe({
        next: () =>
          this.snackBarService.showSnackBar('Paramètres du service enregistrés'),
        error: (err) => {
          console.log(err);
          this.snackBarService.showSnackBar(
            "Une erreur est survenue lors de l'enregistrement des paramètres du service"
          );
        },
      });
  }

  onSettingChange(event: any) {
    this.disableButton = false;
    if (event.saveData) {
      this.disableButton = true;
      this.dataForm = { ...this.dataForm, ...event?.dataForm };
      if (this.isGeneralTab && event.dataForm?.refundDuration != null) {
        this.generalRefundDuration = Number(event.dataForm.refundDuration);
      }
    }
  }

  onTabChange(event: MatTabChangeEvent) {
    this.selectedCategorie = this.listCategorieService[event.index];
  }
}