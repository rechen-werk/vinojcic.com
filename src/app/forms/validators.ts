import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';

export function nonBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

export const newPasswordValidators = [nonBlank, Validators.minLength(8), Validators.maxLength(128)];

export function matchingPasswords(control: AbstractControl): ValidationErrors | null {
  return control.get('password')?.value === control.get('confirmPassword')?.value ? null : { passwordMismatch: true };
}
