import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/auth/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: 'cadastro',
    loadComponent: () => import('./pages/auth/register/register.page').then((m) => m.RegisterPage)
  },
  {
    path: 'recuperar-senha',
    loadComponent: () => import('./pages/auth/forgot-password/forgot-password.page').then((m) => m.ForgotPasswordPage)
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage)
  },
  {
    path: 'atletas/novo',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/athlete-form/athlete-form.page').then((m) => m.AthleteFormPage)
  },
  {
    path: 'atletas/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/athlete-form/athlete-form.page').then((m) => m.AthleteFormPage)
  },
  {
    path: 'atletas',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/athletes/athletes.page').then((m) => m.AthletesPage)
  },
  {
    path: 'partidas/novo',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/match-form/match-form.page').then((m) => m.MatchFormPage)
  },
  {
    path: 'partidas/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/match-form/match-form.page').then((m) => m.MatchFormPage)
  },
  {
    path: 'estatisticas',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/statistics/statistics.page').then((m) => m.StatisticsPage)
  },
  {
    path: 'dados',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/data-print/data-print.page').then((m) => m.DataPrintPage)
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile.page').then((m) => m.ProfilePage)
  },
  {
    path: '**',
    redirectTo: 'home'
  }
];
