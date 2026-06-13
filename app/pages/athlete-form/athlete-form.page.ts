import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';

import { Athlete } from '../../core/models/athlete.model';
import { DatabaseService } from '../../core/services/database.service';

@Component({
  selector: 'app-athlete-form',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule, RouterLink],
  templateUrl: './athlete-form.page.html',
  styleUrl: './athlete-form.page.scss'
})
export class AthleteFormPage implements OnInit {
  private readonly databaseService = inject(DatabaseService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);

  athleteId: number | null = null;
  loading = false;
  saving = false;

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(3)]],
    idade: [18, [Validators.required, Validators.min(1), Validators.max(120)]],
    esporte: ['', [Validators.required, Validators.minLength(2)]],
    posicao: ['', [Validators.required, Validators.minLength(2)]],
    equipe: ['', [Validators.required, Validators.minLength(2)]]
  });

  get isEditing(): boolean {
    return this.athleteId !== null;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (Number.isFinite(id) && id > 0) {
      this.athleteId = id;
      void this.loadAthlete(id);
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;

    try {
      const payload = this.form.getRawValue();
      const athlete: Athlete = {
        id: this.athleteId ?? undefined,
        nome: payload.nome,
        idade: Number(payload.idade),
        esporte: payload.esporte,
        posicao: payload.posicao,
        equipe: payload.equipe
      };

      if (this.isEditing) {
        await this.databaseService.updateAthlete(athlete);
        await this.showToast('Atleta atualizado com sucesso.', 'success');
      } else {
        await this.databaseService.createAthlete(athlete);
        await this.showToast('Atleta cadastrado com sucesso.', 'success');
        this.form.reset({ nome: '', idade: 18, esporte: '', posicao: '', equipe: '' });
      }

      await this.router.navigateByUrl('/atletas');
    } catch (error) {
      await this.showToast(error instanceof Error ? error.message : 'Nao foi possivel salvar o atleta.', 'danger');
    } finally {
      this.saving = false;
    }
  }

  hasError(controlName: keyof typeof this.form.controls, errorName: string): boolean {
    const control = this.form.controls[controlName];
    return control.touched && control.hasError(errorName);
  }

  private async loadAthlete(id: number): Promise<void> {
    this.loading = true;

    try {
      const athlete = await this.databaseService.getAthleteById(id);

      if (!athlete) {
        await this.showToast('Atleta nao encontrado.', 'danger');
        await this.router.navigateByUrl('/atletas');
        return;
      }

      this.form.patchValue({
        nome: athlete.nome,
        idade: athlete.idade,
        esporte: athlete.esporte,
        posicao: athlete.posicao,
        equipe: athlete.equipe
      });
    } finally {
      this.loading = false;
    }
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
