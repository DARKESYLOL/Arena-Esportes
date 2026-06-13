import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import { DashboardSummary } from '../../core/models/statistics.model';
import { DatabaseService } from '../../core/services/database.service';

const EMPTY_SUMMARY: DashboardSummary = {
  totalAtletas: 0,
  totalPartidas: 0,
  proximaPartida: null,
  atletasPorEsporte: []
};

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, IonicModule, RouterLink],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss'
})
export class HomePage implements OnInit, OnDestroy {
  private readonly databaseService = inject(DatabaseService);
  private readonly toastController = inject(ToastController);
  private readonly subscriptions = new Subscription();

  loading = true;
  summary: DashboardSummary = EMPTY_SUMMARY;

  ngOnInit(): void {
    this.subscriptions.add(this.databaseService.changes$.subscribe(() => void this.load()));
    void this.load();
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  async load(event?: Event): Promise<void> {
    this.loading = true;

    try {
      this.summary = await this.databaseService.getDashboardSummary();
    } catch {
      await this.showToast('Nao foi possivel carregar o dashboard.');
    } finally {
      this.loading = false;
      await this.completeRefresh(event);
    }
  }

  formatDate(value: string): string {
    return new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR');
  }

  get maxSportTotal(): number {
    return Math.max(...this.summary.atletasPorEsporte.map((item) => item.total), 1);
  }

  sportWidth(total: number): string {
    return `${Math.max((total / this.maxSportTotal) * 100, 8)}%`;
  }

  private async completeRefresh(event?: Event): Promise<void> {
    const refresher = event?.target as HTMLIonRefresherElement | undefined;
    await refresher?.complete();
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color: 'danger',
      duration: 2200,
      position: 'top'
    });
    await toast.present();
  }
}
