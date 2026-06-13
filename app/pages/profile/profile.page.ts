import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss'
})
export class ProfilePage implements OnInit {
  private readonly alertController = inject(AlertController);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);
  private readonly toastController = inject(ToastController);

  readonly isDarkMode$ = this.themeService.isDarkMode$;

  saving = false;

  readonly form = this.fb.group(
    {
      nome: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.minLength(6)]],
      confirmarSenha: ['']
    },
    { validators: this.passwordsMatch }
  );

  ngOnInit(): void {
    const user = this.authService.currentUser;

    if (user) {
      this.form.patchValue({
        nome: user.nome,
        email: user.email
      });
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;

    try {
      const { nome, email, senha } = this.form.getRawValue();
      await this.authService.updateProfile(nome, email, senha);
      this.form.patchValue({ senha: '', confirmarSenha: '' });
      this.form.markAsPristine();
      await this.showToast('Perfil atualizado.', 'success');
    } catch (error) {
      await this.showToast(error instanceof Error ? error.message : 'Nao foi possivel atualizar o perfil.', 'danger');
    } finally {
      this.saving = false;
    }
  }

  async toggleDarkMode(enabled: boolean): Promise<void> {
    await this.themeService.setDarkMode(enabled);
  }

  async confirmDeleteAccount(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Excluir conta',
      message: 'Esta acao remove o usuario do SQLite.',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            void this.deleteAccount();
          }
        }
      ]
    });

    await alert.present();
  }

  hasError(controlName: 'nome' | 'email' | 'senha' | 'confirmarSenha', errorName: string): boolean {
    const control = this.form.controls[controlName];
    return control.touched && control.hasError(errorName);
  }

  get passwordMismatch(): boolean {
    return this.form.touched && this.form.hasError('passwordMismatch');
  }

  private passwordsMatch(control: AbstractControl): ValidationErrors | null {
    const senha = control.get('senha')?.value;
    const confirmarSenha = control.get('confirmarSenha')?.value;
    return senha && senha !== confirmarSenha ? { passwordMismatch: true } : null;
  }

  private async deleteAccount(): Promise<void> {
    await this.authService.deleteCurrentAccount();
    await this.showToast('Conta excluida.', 'success');
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private async showToast(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color,
      duration: 2200,
      position: 'top'
    });
    await toast.present();
  }
}
