import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import { Match, MatchResult } from '../../core/models/match.model';
import { DatabaseService } from '../../core/services/database.service';

@Component({
  selector: 'app-match-form',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule, RouterLink],
  templateUrl: './match-form.page.html',
  styleUrl: './match-form.page.scss'
})
export class MatchFormPage implements OnInit, OnDestroy {
  private readonly alertController = inject(AlertController);
  private readonly databaseService = inject(DatabaseService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);
  private readonly subscriptions = new Subscription();

  readonly results: MatchResult[] = ['Agendada', 'Vitoria', 'Derrota', 'Empate'];

  matchId: number | null = null;
  matches: Match[] = [];
  loading = false;
  saving = false;

  readonly form = this.fb.group({
    adversario: ['', [Validators.required, Validators.minLength(2)]],
    data: [this.today(), [Validators.required]],
    local: ['', [Validators.required, Validators.minLength(2)]],
    resultado: ['Agendada' as MatchResult, [Validators.required]]
  });

  get isEditing(): boolean {
    return this.matchId !== null;
  }

  ngOnInit(): void {
    this.subscriptions.add(this.databaseService.changes$.subscribe(() => void this.loadMatches()));

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (Number.isFinite(id) && id > 0) {
      this.matchId = id;
      void this.loadMatch(id);
    }

    void this.loadMatches();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;

    try {
      const payload = this.form.getRawValue();
      const match: Match = {
        id: this.matchId ?? undefined,
        adversario: payload.adversario,
        data: payload.data,
        local: payload.local,
        resultado: payload.resultado
      };

      if (this.isEditing) {
        await this.databaseService.updateMatch(match);
        await this.showToast('Partida atualizada com sucesso.', 'success');
        await this.router.navigateByUrl('/partidas/novo');
      } else {
        await this.databaseService.createMatch(match);
        await this.showToast('Partida cadastrada com sucesso.', 'success');
        this.form.reset({ adversario: '', data: this.today(), local: '', resultado: 'Agendada' });
      }
    } catch (error) {
      await this.showToast(error instanceof Error ? error.message : 'Nao foi possivel salvar a partida.', 'danger');
    } finally {
      this.saving = false;
    }
  }

  async loadMatches(event?: Event): Promise<void> {
    this.loading = true;

    try {
      this.matches = await this.databaseService.getMatches();
    } catch {
      await this.showToast('Nao foi possivel carregar as partidas.', 'danger');
    } finally {
      this.loading = false;
      await this.completeRefresh(event);
    }
  }

  async confirmDelete(match: Match): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Excluir partida',
      message: `Deseja excluir a partida contra ${match.adversario}?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            if (match.id) {
              void this.deleteMatch(match.id);
            }
          }
        }
      ]
    });

    await alert.present();
  }

  hasError(controlName: 'adversario' | 'data' | 'local' | 'resultado', errorName: string): boolean {
    const control = this.form.controls[controlName];
    return control.touched && control.hasError(errorName);
  }

  formatDate(value: string): string {
    return new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR');
  }

  trackByMatch(_index: number, match: Match): number | undefined {
    return match.id;
  }

  private async loadMatch(id: number): Promise<void> {
    const match = await this.databaseService.getMatchById(id);

    if (!match) {
      await this.showToast('Partida nao encontrada.', 'danger');
      await this.router.navigateByUrl('/partidas/novo');
      return;
    }

    this.form.patchValue(match);
  }

  private async deleteMatch(id: number): Promise<void> {
    await this.databaseService.deleteMatch(id);
    await this.showToast('Partida excluida.', 'success');
  }

  private async completeRefresh(event?: Event): Promise<void> {
    const refresher = event?.target as HTMLIonRefresherElement | undefined;
    await refresher?.complete();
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

  private today(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
