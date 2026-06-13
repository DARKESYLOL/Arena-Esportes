import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { IonicModule, MenuController, ToastController } from '@ionic/angular';
import { Subscription, filter } from 'rxjs';
import { addIcons } from 'ionicons';
import {
  addCircleOutline,
  alertCircleOutline,
  barChartOutline,
  basketballOutline,
  calendarOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  createOutline,
  documentTextOutline,
  eyeOffOutline,
  eyeOutline,
  filterOutline,
  footballOutline,
  homeOutline,
  keyOutline,
  listOutline,
  locationOutline,
  logOutOutline,
  lockClosedOutline,
  mailOutline,
  medalOutline,
  moonOutline,
  peopleOutline,
  personAddOutline,
  personCircleOutline,
  personOutline,
  refreshOutline,
  saveOutline,
  searchOutline,
  shieldCheckmarkOutline,
  statsChartOutline,
  timeOutline,
  trashOutline,
  trophyOutline
} from 'ionicons/icons';

import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';

interface MenuItem {
  title: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, IonicModule, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly menuController = inject(MenuController);
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);
  private readonly toastController = inject(ToastController);
  private readonly subscriptions = new Subscription();

  readonly currentUser$ = this.authService.currentUser$;
  readonly isDarkMode$ = this.themeService.isDarkMode$;

  canShowMenu = false;

  readonly menuItems: MenuItem[] = [
    { title: 'Dashboard', route: '/home', icon: 'home-outline' },
    { title: 'Novo atleta', route: '/atletas/novo', icon: 'person-add-outline' },
    { title: 'Gestao de atletas', route: '/atletas', icon: 'people-outline' },
    { title: 'Partidas', route: '/partidas/novo', icon: 'calendar-outline' },
    { title: 'Estatisticas', route: '/estatisticas', icon: 'stats-chart-outline' },
    { title: 'Dados SQLite', route: '/dados', icon: 'document-text-outline' }
  ];

  constructor() {
    addIcons({
      addCircleOutline,
      alertCircleOutline,
      barChartOutline,
      basketballOutline,
      calendarOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
      createOutline,
      documentTextOutline,
      eyeOffOutline,
      eyeOutline,
      filterOutline,
      footballOutline,
      homeOutline,
      keyOutline,
      listOutline,
      locationOutline,
      logOutOutline,
      lockClosedOutline,
      mailOutline,
      medalOutline,
      moonOutline,
      peopleOutline,
      personAddOutline,
      personCircleOutline,
      personOutline,
      refreshOutline,
      saveOutline,
      searchOutline,
      shieldCheckmarkOutline,
      statsChartOutline,
      timeOutline,
      trashOutline,
      trophyOutline
    });
  }

  async ngOnInit(): Promise<void> {
    await this.themeService.initialize();
    await this.authService.initialize();
    this.updateMenuState(this.router.url);

    this.subscriptions.add(
      this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
        this.updateMenuState((event as NavigationEnd).urlAfterRedirects);
      })
    );

    this.subscriptions.add(
      this.authService.currentUser$.subscribe(() => this.updateMenuState(this.router.url))
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  async toggleDarkMode(enabled: boolean): Promise<void> {
    await this.themeService.setDarkMode(enabled);
  }

  async logout(): Promise<void> {
    await this.menuController.close();
    await this.authService.logout();
    const toast = await this.toastController.create({
      message: 'Sessao encerrada.',
      duration: 1800,
      color: 'primary',
      position: 'top'
    });
    await toast.present();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private updateMenuState(url: string): void {
    const isAuthRoute = ['/login', '/cadastro', '/recuperar-senha'].some((route) => url.startsWith(route));
    this.canShowMenu = this.authService.isLoggedIn() && !isAuthRoute;
  }
}
