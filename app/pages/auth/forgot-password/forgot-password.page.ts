import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.page.html',
  styleUrl: './forgot-password.page.scss'
})
export class ForgotPasswordPage {
  private readonly authService = inject(AuthService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);

  loading = false;
  passwordVisible = false;
  confirmPasswordVisible = false;

  readonly form = this.fb.group(
    {
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(6)]],
      confirmarSenha: ['', [Validators.required]]
    },
    { validators: this.passwordsMatch }
  );

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;

    try {
      const { email, senha } = this.form.getRawValue();
      await this.authService.resetPassword(email, senha);
      await this.showToast('Senha atualizada com sucesso.', 'success');
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (error) {
      await this.showToast(error instanceof Error ? error.message : 'Nao foi possivel recuperar a senha.', 'danger');
    } finally {
      this.loading = false;
    }
  }

  togglePasswordVisibility(field: 'senha' | 'confirmarSenha'): void {
    if (field === 'senha') {
      this.passwordVisible = !this.passwordVisible;
      return;
    }

    this.confirmPasswordVisible = !this.confirmPasswordVisible;
  }

  hasError(controlName: 'email' | 'senha' | 'confirmarSenha', errorName: string): boolean {
    const control = this.form.controls[controlName];
    return control.touched && control.hasError(errorName);
  }

  get passwordMismatch(): boolean {
    return this.form.touched && this.form.hasError('passwordMismatch');
  }

  private passwordsMatch(control: AbstractControl): ValidationErrors | null {
    const senha = control.get('senha')?.value;
    const confirmarSenha = control.get('confirmarSenha')?.value;
    return senha && confirmarSenha && senha !== confirmarSenha ? { passwordMismatch: true } : null;
  }

  private async showToast(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color,
      duration: 2400,
      position: 'top'
    });
    await toast.present();
  }
}
