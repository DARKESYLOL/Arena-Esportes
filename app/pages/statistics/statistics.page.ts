import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { IonicModule, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import { StatisticsSummary } from '../../core/models/statistics.model';
import { DatabaseService } from '../../core/services/database.service';

const EMPTY_STATISTICS: StatisticsSummary = {
  totalAtletas: 0,
  totalPartidas: 0,
  proximaPartida: null,
  atletasPorEsporte: [],
  partidas: {
    totalDisputadas: 0,
    vitorias: 0,
    derrotas: 0,
    empates: 0,
    agendadas: 0
  }
};

@Component({
  selector: 'app-statistics',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './statistics.page.html',
  styleUrl: './statistics.page.scss'
})
export class StatisticsPage implements OnInit, OnDestroy {
  private readonly databaseService = inject(DatabaseService);
  private readonly toastController = inject(ToastController);
  private readonly subscriptions = new Subscription();

  statistics: StatisticsSummary = EMPTY_STATISTICS;
  loading = true;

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
      this.statistics = await this.databaseService.getStatistics();
    } catch {
      await this.showToast('Nao foi possivel carregar as estatisticas.');
    } finally {
      this.loading = false;
      await this.completeRefresh(event);
    }
  }

  sportWidth(total: number): string {
    const max = Math.max(...this.statistics.atletasPorEsporte.map((item) => item.total), 1);
    return `${Math.max((total / max) * 100, 8)}%`;
  }

  resultWidth(total: number): string {
    const base = Math.max(this.statistics.partidas.totalDisputadas, 1);
    return `${Math.max((total / base) * 100, total > 0 ? 8 : 0)}%`;
  }

  percent(total: number): number {
    const base = Math.max(this.statistics.partidas.totalDisputadas, 1);
    return Math.round((total / base) * 100);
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
