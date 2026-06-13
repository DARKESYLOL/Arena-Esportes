import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import { Athlete } from '../../core/models/athlete.model';
import { DatabaseService } from '../../core/services/database.service';

@Component({
  selector: 'app-athletes',
  standalone: true,
  imports: [CommonModule, IonicModule, RouterLink],
  templateUrl: './athletes.page.html',
  styleUrl: './athletes.page.scss'
})
export class AthletesPage implements OnInit, OnDestroy {
  private readonly alertController = inject(AlertController);
  private readonly databaseService = inject(DatabaseService);
  private readonly toastController = inject(ToastController);
  private readonly subscriptions = new Subscription();

  athletes: Athlete[] = [];
  filteredAthletes: Athlete[] = [];
  sports: string[] = [];
  searchTerm = '';
  selectedSport = 'Todos';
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
      this.athletes = await this.databaseService.getAthletes();
      this.sports = Array.from(new Set(this.athletes.map((athlete) => athlete.esporte))).sort();
      this.applyFilters();
    } catch {
      await this.showToast('Nao foi possivel carregar os atletas.', 'danger');
    } finally {
      this.loading = false;
      await this.completeRefresh(event);
    }
  }

  onSearch(event: Event): void {
    const searchbar = event.target as HTMLIonSearchbarElement;
    this.searchTerm = searchbar.value ?? '';
    this.applyFilters();
  }

  onSportChange(event: Event): void {
    this.selectedSport = (event as CustomEvent<{ value: string }>).detail.value ?? 'Todos';
    this.applyFilters();
  }

  async confirmDelete(athlete: Athlete): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Excluir atleta',
      message: `Deseja excluir ${athlete.nome}?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            if (athlete.id) {
              void this.deleteAthlete(athlete.id);
            }
          }
        }
      ]
    });

    await alert.present();
  }

  trackByAthlete(_index: number, athlete: Athlete): number | undefined {
    return athlete.id;
  }

  private applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredAthletes = this.athletes.filter((athlete) => {
      const matchesText = [athlete.nome, athlete.esporte, athlete.posicao, athlete.equipe]
        .join(' ')
        .toLowerCase()
        .includes(term);
      const matchesSport = this.selectedSport === 'Todos' || athlete.esporte === this.selectedSport;
      return matchesText && matchesSport;
    });
  }

  private async deleteAthlete(id: number): Promise<void> {
    await this.databaseService.deleteAthlete(id);
    await this.showToast('Atleta excluido.', 'success');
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
}
