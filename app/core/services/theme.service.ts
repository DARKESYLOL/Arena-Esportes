import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { StorageService } from './storage.service';

const THEME_KEY = 'arena_sports_dark_mode';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly storageService = inject(StorageService);
  private readonly darkModeSubject = new BehaviorSubject<boolean>(false);
  private initialized = false;

  readonly isDarkMode$ = this.darkModeSubject.asObservable();

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    await this.storageService.initialize();
    const storedPreference = await this.storageService.get<boolean>(THEME_KEY);
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    const enabled = storedPreference ?? prefersDark;

    this.applyTheme(enabled);
    this.darkModeSubject.next(enabled);
    this.initialized = true;
  }

  async setDarkMode(enabled: boolean): Promise<void> {
    await this.initialize();
    await this.storageService.set(THEME_KEY, enabled);
    this.applyTheme(enabled);
    this.darkModeSubject.next(enabled);
  }

  private applyTheme(enabled: boolean): void {
    document.body.classList.toggle('dark', enabled);
  }
}
