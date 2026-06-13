import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { IonicModule, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import { Athlete } from '../../core/models/athlete.model';
import { Match } from '../../core/models/match.model';
import { User } from '../../core/models/user.model';
import { DatabaseService } from '../../core/services/database.service';

@Component({
  selector: 'app-data-print',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './data-print.page.html',
  styleUrl: './data-print.page.scss'
})
export class DataPrintPage implements OnInit, OnDestroy {
  private readonly databaseService = inject(DatabaseService);
  private readonly toastController = inject(ToastController);
  private readonly subscriptions = new Subscription();

  users: User[] = [];
  athletes: Athlete[] = [];
  matches: Match[] = [];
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
      this.users = await this.databaseService.getUsers();
      this.athletes = await this.databaseService.getAthletes();
      this.matches = await this.databaseService.getMatches();
    } catch {
      await this.showToast('Nao foi possivel carregar os dados do SQLite.');
    } finally {
      this.loading = false;
      await this.completeRefresh(event);
    }
  }

  formatDate(value: string): string {
    return new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR');
  }

  trackByUser(_index: number, user: User): number | undefined {
    return user.id;
  }

  trackByAthlete(_index: number, athlete: Athlete): number | undefined {
    return athlete.id;
  }

  trackByMatch(_index: number, match: Match): number | undefined {
    return match.id;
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
