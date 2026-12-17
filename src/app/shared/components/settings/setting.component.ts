import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AmountUnit } from 'src/graphql/generated';
import { SnackBarService } from '../../services/snackbar.service';

@Component({
  selector: 'app-setting',
  templateUrl: './setting.component.html',
  styleUrl: './setting.component.scss',
})
export class SettingComponent implements OnInit, OnChanges {
  @Output() settingChange = new EventEmitter<any>();
  @Input() serviceId: string;
  @Input() hideRemboursment: boolean = false;
  @Input() hideToggleService: boolean = true;
  @Input() categorie: any;
  /** Durée imposée, affichée en lecture seule. null = durée modifiable. */
  @Input() lockedRefundDuration: number | null = null;
  @Input() data: any = {
    activated: true,
    AmountUnit: 'Percentage',
    amount: 0,
    refundDuration: 0,
    autoValidate: true,
  };
  settingForm: FormGroup;
  private editableRefundDuration: number | null = null;
  constructor(
    private _fb: FormBuilder,
    private snackBarService: SnackBarService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['lockedRefundDuration'] && this.settingForm) {
      this.applyRefundDurationLock();
    }
  }

  /**
   * Un champ désactivé est exclu de settingForm.value : la durée calculée
   * n'est donc jamais émise ni enregistrée à la place de la durée configurée.
   */
  private applyRefundDurationLock() {
    const control = this.settingForm.get('refundDuration');
    const silent = { emitEvent: false };
    if (this.lockedRefundDuration != null) {
      if (control.enabled) this.editableRefundDuration = control.value;
      control.setValue(this.lockedRefundDuration, silent);
      control.disable(silent);
    } else if (control.disabled) {
      control.setValue(this.editableRefundDuration, silent);
      control.enable(silent);
    }
  }

  ngOnInit(): void {
    this.settingForm = this._fb.group({
      activated: [true],
      amountUnit: [AmountUnit.Percentage, [Validators.required]],
      // amount: [],
      refundDuration: [1, [Validators.required, Validators.min(1)]],
      autoValidate: [true],
      amountPercentage: [
        null,
        [Validators.min(1), Validators.max(100), Validators.required],
      ],
      // amountPercentage: [],
    });

    if (this.data) {
      if (this.data.amountUnit === 'Fixed') {
        this.settingForm.removeControl('amountPercentage');
        this.settingForm.addControl(
          'amount',
          this._fb.control(null, [Validators.required, Validators.min(1000)])
        );
        this.settingForm.get('amount').setValue(this.data.amount);
      } else {
        this.settingForm.removeControl('amount');

        this.settingForm.addControl(
          'amountPercentage',
          this._fb.control(null, [
            Validators.min(1),
            Validators.max(100),
            Validators.required,
          ])
        );
        this.settingForm.get('amountPercentage').setValue(this.data.amount);
      }

      this.settingForm.get('activated').setValue(this.data.activated);
      this.settingForm.get('amountUnit').setValue(this.data.amountUnit);
      this.settingForm.get('refundDuration').setValue(this.data.refundDuration);
      this.settingForm.get('autoValidate').setValue(this.data.autoValidate);

      this.settingForm.updateValueAndValidity();
    }
    this.applyRefundDurationLock();
    this.settingForm.valueChanges.subscribe((value) => {
      if (this.settingForm.valid) {
        const temp = { ...value };
        if (value.amountUnit === AmountUnit.Percentage) {
          temp.amount = value.amountPercentage;
        }
        delete temp.amountPercentage;

        this.settingChange.emit({
          dataForm: temp,
          categorie: this.categorie,
          saveData: true,
        });
      } else {
        this.settingChange.emit({
          dataForm: null,
          categorie: this.categorie,
          saveData: false,
        });
        this.snackBarService.showErrorSnackBar(
          1000,
          'Veuillez remplir tous les champs obligatoires'
        );
      }
    });
    this.amountUnit.valueChanges.subscribe((value) => {
      if (value == AmountUnit.Percentage) {
        this.settingForm.removeControl('amount');
        this.settingForm.addControl(
          'amountPercentage',
          this._fb.control(null, [
            Validators.min(1),
            Validators.max(100),
            Validators.required,
          ])
        );
        if (this.data && this.data.amountUnit == AmountUnit.Percentage) {
          this.settingForm.get('amountPercentage').setValue(this.data.amount);
        }
      } else {
        this.settingForm.removeControl('amountPercentage');
        this.settingForm.addControl(
          'amount',
          this._fb.control(null, [Validators.required])
        );
        if (this.data && this.data.amountUnit == AmountUnit.Fixed) {
          this.settingForm.get('amount').setValue(this.data.amount);
        } else {
          this.settingForm.get('amount').setValue(null);
        }
      }
    });
  }
  onServiceActivationChange(isActive: boolean) {
    this.settingForm.patchValue({
      activated: isActive,
      amountUnit: this.settingForm.get('amountUnit').value || AmountUnit.Fixed,
      ...(this.lockedRefundDuration == null && {
        refundDuration: this.settingForm.get('refundDuration').value || 1,
      }),
      autoValidate: this.settingForm.get('autoValidate').value || true,
    });
    if (this.settingForm.get('amountUnit').value == AmountUnit.Percentage) {
      this.settingForm
        .get('amountPercentage')
        .setValue(this.settingForm.get('amountPercentage').value || 1);
    } else {
      this.settingForm
        .get('amount')
        .setValue(this.settingForm.get('amount').value || 1000);
    }
  }

  get amountUnit() {
    return this.settingForm.get('amountUnit');
  }
  get amount() {
    return this.settingForm.get('amount');
  }

  onValidationChange(isActive: boolean) {
    this.settingForm.patchValue({ autoValidate: isActive });
  }
}
