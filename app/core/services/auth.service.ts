import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DatabaseService } from './database.service';
import { StorageService } from './storage.service';
import { SessionUser, User } from '../models/user.model';

const SESSION_KEY = 'arena_sports_session';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly databaseService = inject(DatabaseService);
  private readonly storageService = inject(StorageService);
  private readonly currentUserSubject = new BehaviorSubject<SessionUser | null>(null);

  private initialized = false;
  private initialization: Promise<void> | null = null;

  readonly currentUser$ = this.currentUserSubject.asObservable();

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    if (!this.initialization) {
      this.initialization = this.bootstrap();
    }

    await this.initialization;
  }

  isLoggedIn(): boolean {
    return this.currentUserSubject.value !== null;
  }

  get currentUser(): SessionUser | null {
    return this.currentUserSubject.value;
  }

  async register(data: User): Promise<SessionUser> {
    await this.initialize();
    const existing = await this.databaseService.getUserByEmail(data.email);

    if (existing) {
      throw new Error('Ja existe um usuario cadastrado com este e-mail.');
    }

    const id = await this.databaseService.createUser(data);
    const sessionUser = this.toSessionUser({ ...data, id });
    await this.setSession(sessionUser);
    return sessionUser;
  }

  async login(email: string, senha: string): Promise<SessionUser> {
    await this.initialize();
    const user = await this.databaseService.authenticateUser(email, senha);

    if (!user || !user.id) {
      throw new Error('E-mail ou senha invalidos.');
    }

    const sessionUser = this.toSessionUser(user);
    await this.setSession(sessionUser);
    return sessionUser;
  }

  async resetPassword(email: string, senha: string): Promise<void> {
    await this.initialize();
    const user = await this.databaseService.getUserByEmail(email);

    if (!user) {
      throw new Error('Nenhum usuario encontrado com este e-mail.');
    }

    await this.databaseService.updateUserPassword(email, senha);
  }

  async updateProfile(nome: string, email: string, senha?: string): Promise<SessionUser> {
    await this.initialize();
    const currentUser = this.currentUserSubject.value;

    if (!currentUser) {
      throw new Error('Sessao expirada.');
    }

    const savedUser = await this.databaseService.getUserById(currentUser.id);

    if (!savedUser) {
      throw new Error('Usuario nao encontrado.');
    }

    const emailOwner = await this.databaseService.getUserByEmail(email);

    if (emailOwner?.id && emailOwner.id !== currentUser.id) {
      throw new Error('Este e-mail ja esta em uso por outro usuario.');
    }

    const updatedUser: User = {
      ...savedUser,
      nome,
      email,
      senha: senha?.trim() ? senha : savedUser.senha
    };

    await this.databaseService.updateUser(updatedUser);
    const sessionUser = this.toSessionUser(updatedUser);
    await this.setSession(sessionUser);
    return sessionUser;
  }

  async deleteCurrentAccount(): Promise<void> {
    await this.initialize();
    const currentUser = this.currentUserSubject.value;

    if (!currentUser) {
      return;
    }

    await this.databaseService.deleteUser(currentUser.id);
    await this.logout();
  }

  async logout(): Promise<void> {
    await this.storageService.remove(SESSION_KEY);
    this.currentUserSubject.next(null);
  }

  private async bootstrap(): Promise<void> {
    await this.storageService.initialize();
    await this.databaseService.initializeDatabase();
    const storedSession = await this.storageService.get<SessionUser>(SESSION_KEY);

    if (storedSession?.id) {
      const user = await this.databaseService.getUserById(storedSession.id);

      if (user?.id) {
        this.currentUserSubject.next(this.toSessionUser(user));
      } else {
        await this.storageService.remove(SESSION_KEY);
      }
    }

    this.initialized = true;
  }

  private async setSession(user: SessionUser): Promise<void> {
    await this.storageService.set(SESSION_KEY, user);
    this.currentUserSubject.next(user);
  }

  private toSessionUser(user: User): SessionUser {
    if (!user.id) {
      throw new Error('Usuario sem identificador.');
    }

    return {
      id: user.id,
      nome: user.nome,
      email: user.email
    };
  }
}
