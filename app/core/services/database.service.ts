import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  SQLiteDBConnection
} from '@capacitor-community/sqlite';
import { Subject } from 'rxjs';

import { Athlete } from '../models/athlete.model';
import { Match, MatchResult } from '../models/match.model';
import { DashboardSummary, SportCount, StatisticsSummary } from '../models/statistics.model';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class DatabaseService {
  private readonly databaseName = 'arena_sports.db';
  private readonly sqlite = new SQLiteConnection(CapacitorSQLite);
  private readonly changesSubject = new Subject<void>();

  private db: SQLiteDBConnection | null = null;
  private initialized = false;
  private initialization: Promise<void> | null = null;

  readonly changes$ = this.changesSubject.asObservable();

  async initializeDatabase(): Promise<void> {
    if (this.initialized) {
      return;
    }

    if (!this.initialization) {
      this.initialization = this.setupDatabase();
    }

    try {
      await this.initialization;
    } catch (error) {
      this.initialization = null;
      throw error;
    }
  }

  async createUser(user: User): Promise<number> {
    const db = await this.getDb();
    const result = await db.run(
      'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
      [user.nome.trim(), this.normalizeEmail(user.email), user.senha]
    );
    await this.markChanged();
    return result.changes?.lastId ?? 0;
  }

  async getUsers(): Promise<User[]> {
    const db = await this.getDb();
    const result = await db.query('SELECT id, nome, email, senha FROM usuarios ORDER BY nome');
    return this.rows<User>(result.values);
  }

  async getUserById(id: number): Promise<User | null> {
    const db = await this.getDb();
    const result = await db.query('SELECT id, nome, email, senha FROM usuarios WHERE id = ?', [id]);
    return this.first<User>(result.values);
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const db = await this.getDb();
    const result = await db.query(
      'SELECT id, nome, email, senha FROM usuarios WHERE lower(email) = lower(?) LIMIT 1',
      [this.normalizeEmail(email)]
    );
    return this.first<User>(result.values);
  }

  async authenticateUser(email: string, senha: string): Promise<User | null> {
    const db = await this.getDb();
    const result = await db.query(
      'SELECT id, nome, email, senha FROM usuarios WHERE lower(email) = lower(?) AND senha = ? LIMIT 1',
      [this.normalizeEmail(email), senha]
    );
    return this.first<User>(result.values);
  }

  async updateUser(user: User): Promise<void> {
    if (!user.id) {
      throw new Error('Usuario sem identificador.');
    }

    const db = await this.getDb();
    await db.run(
      'UPDATE usuarios SET nome = ?, email = ?, senha = ? WHERE id = ?',
      [user.nome.trim(), this.normalizeEmail(user.email), user.senha, user.id]
    );
    await this.markChanged();
  }

  async updateUserPassword(email: string, senha: string): Promise<void> {
    const db = await this.getDb();
    await db.run('UPDATE usuarios SET senha = ? WHERE lower(email) = lower(?)', [senha, this.normalizeEmail(email)]);
    await this.markChanged();
  }

  async deleteUser(id: number): Promise<void> {
    const db = await this.getDb();
    await db.run('DELETE FROM usuarios WHERE id = ?', [id]);
    await this.markChanged();
  }

  async createAthlete(athlete: Athlete): Promise<number> {
    const db = await this.getDb();
    const result = await db.run(
      'INSERT INTO atletas (nome, idade, esporte, posicao, equipe) VALUES (?, ?, ?, ?, ?)',
      [athlete.nome.trim(), athlete.idade, athlete.esporte.trim(), athlete.posicao.trim(), athlete.equipe.trim()]
    );
    await this.markChanged();
    return result.changes?.lastId ?? 0;
  }

  async getAthletes(): Promise<Athlete[]> {
    const db = await this.getDb();
    const result = await db.query(
      'SELECT id, nome, idade, esporte, posicao, equipe FROM atletas ORDER BY nome'
    );
    return this.rows<Athlete>(result.values);
  }

  async getAthleteById(id: number): Promise<Athlete | null> {
    const db = await this.getDb();
    const result = await db.query(
      'SELECT id, nome, idade, esporte, posicao, equipe FROM atletas WHERE id = ? LIMIT 1',
      [id]
    );
    return this.first<Athlete>(result.values);
  }

  async updateAthlete(athlete: Athlete): Promise<void> {
    if (!athlete.id) {
      throw new Error('Atleta sem identificador.');
    }

    const db = await this.getDb();
    await db.run(
      'UPDATE atletas SET nome = ?, idade = ?, esporte = ?, posicao = ?, equipe = ? WHERE id = ?',
      [
        athlete.nome.trim(),
        athlete.idade,
        athlete.esporte.trim(),
        athlete.posicao.trim(),
        athlete.equipe.trim(),
        athlete.id
      ]
    );
    await this.markChanged();
  }

  async deleteAthlete(id: number): Promise<void> {
    const db = await this.getDb();
    await db.run('DELETE FROM atletas WHERE id = ?', [id]);
    await this.markChanged();
  }

  async createMatch(match: Match): Promise<number> {
    const db = await this.getDb();
    const result = await db.run(
      'INSERT INTO partidas (adversario, data, local, resultado) VALUES (?, ?, ?, ?)',
      [match.adversario.trim(), match.data, match.local.trim(), match.resultado]
    );
    await this.markChanged();
    return result.changes?.lastId ?? 0;
  }

  async getMatches(): Promise<Match[]> {
    const db = await this.getDb();
    const result = await db.query(
      'SELECT id, adversario, data, local, resultado FROM partidas ORDER BY data DESC, id DESC'
    );
    return this.rows<Match>(result.values);
  }

  async getMatchById(id: number): Promise<Match | null> {
    const db = await this.getDb();
    const result = await db.query(
      'SELECT id, adversario, data, local, resultado FROM partidas WHERE id = ? LIMIT 1',
      [id]
    );
    return this.first<Match>(result.values);
  }

  async updateMatch(match: Match): Promise<void> {
    if (!match.id) {
      throw new Error('Partida sem identificador.');
    }

    const db = await this.getDb();
    await db.run(
      'UPDATE partidas SET adversario = ?, data = ?, local = ?, resultado = ? WHERE id = ?',
      [match.adversario.trim(), match.data, match.local.trim(), match.resultado, match.id]
    );
    await this.markChanged();
  }

  async deleteMatch(id: number): Promise<void> {
    const db = await this.getDb();
    await db.run('DELETE FROM partidas WHERE id = ?', [id]);
    await this.markChanged();
  }

  async getDashboardSummary(): Promise<DashboardSummary> {
    const db = await this.getDb();
    const totalAtletas = await this.scalarCount('SELECT COUNT(*) AS total FROM atletas');
    const totalPartidas = await this.scalarCount('SELECT COUNT(*) AS total FROM partidas');
    const sportResult = await db.query(
      'SELECT esporte, COUNT(*) AS total FROM atletas GROUP BY esporte ORDER BY total DESC, esporte'
    );
    const nextResult = await db.query(
      'SELECT id, adversario, data, local, resultado FROM partidas WHERE data >= ? ORDER BY data ASC LIMIT 1',
      [this.today()]
    );

    return {
      totalAtletas,
      totalPartidas,
      proximaPartida: this.first<Match>(nextResult.values),
      atletasPorEsporte: this.rows<SportCount>(sportResult.values)
    };
  }

  async getStatistics(): Promise<StatisticsSummary> {
    const db = await this.getDb();
    const dashboard = await this.getDashboardSummary();
    const result = await db.query(`
      SELECT
        COALESCE(SUM(CASE WHEN resultado = 'Vitoria' THEN 1 ELSE 0 END), 0) AS vitorias,
        COALESCE(SUM(CASE WHEN resultado = 'Derrota' THEN 1 ELSE 0 END), 0) AS derrotas,
        COALESCE(SUM(CASE WHEN resultado = 'Empate' THEN 1 ELSE 0 END), 0) AS empates,
        COALESCE(SUM(CASE WHEN resultado = 'Agendada' THEN 1 ELSE 0 END), 0) AS agendadas
      FROM partidas
    `);
    const row = this.first<Record<string, number>>(result.values) ?? {};
    const vitorias = Number(row['vitorias'] ?? 0);
    const derrotas = Number(row['derrotas'] ?? 0);
    const empates = Number(row['empates'] ?? 0);
    const agendadas = Number(row['agendadas'] ?? 0);

    return {
      ...dashboard,
      partidas: {
        vitorias,
        derrotas,
        empates,
        agendadas,
        totalDisputadas: vitorias + derrotas + empates
      }
    };
  }

  normalizeMatchResult(result: string): MatchResult {
    const normalized = result
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (normalized === 'vitoria') {
      return 'Vitoria';
    }

    if (normalized === 'derrota') {
      return 'Derrota';
    }

    if (normalized === 'empate') {
      return 'Empate';
    }

    return 'Agendada';
  }

  private async setupDatabase(): Promise<void> {
    if (Capacitor.getPlatform() === 'web') {
      await this.setupWebStore();
    }

    await this.openDatabase();
    await this.createTables();
    await this.persistWebStore();
    this.initialized = true;
  }

  private async setupWebStore(): Promise<void> {
    if (typeof document === 'undefined') {
      return;
    }

    if (!document.querySelector('jeep-sqlite')) {
      const jeepSqlite = document.createElement('jeep-sqlite');
      document.body.appendChild(jeepSqlite);
    }

    await customElements.whenDefined('jeep-sqlite');
    await this.sqlite.initWebStore();
  }

  private async openDatabase(): Promise<void> {
    const existingConnection = await this.sqlite
      .isConnection(this.databaseName, false)
      .catch(() => ({ result: false }));

    if (existingConnection.result) {
      this.db = await this.sqlite.retrieveConnection(this.databaseName, false);
    } else {
      this.db = await this.sqlite.createConnection(this.databaseName, false, 'no-encryption', 1, false);
    }

    await this.db.open();
  }

  private async createTables(): Promise<void> {
    const db = this.requireDb();
    await db.execute(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        senha TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS atletas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        idade INTEGER NOT NULL,
        esporte TEXT NOT NULL,
        posicao TEXT NOT NULL,
        equipe TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS partidas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        adversario TEXT NOT NULL,
        data TEXT NOT NULL,
        local TEXT NOT NULL,
        resultado TEXT NOT NULL
      );
    `);
  }

  private async getDb(): Promise<SQLiteDBConnection> {
    await this.initializeDatabase();
    return this.requireDb();
  }

  private requireDb(): SQLiteDBConnection {
    if (!this.db) {
      throw new Error('Banco SQLite nao inicializado.');
    }

    return this.db;
  }

  private async scalarCount(sql: string): Promise<number> {
    const db = this.requireDb();
    const result = await db.query(sql);
    return Number(this.first<Record<string, number>>(result.values)?.['total'] ?? 0);
  }

  private async markChanged(): Promise<void> {
    await this.persistWebStore();
    this.changesSubject.next();
  }

  private async persistWebStore(): Promise<void> {
    if (Capacitor.getPlatform() !== 'web') {
      return;
    }

    await this.sqlite.saveToStore(this.databaseName).catch(() => undefined);
  }

  private rows<T>(values: unknown): T[] {
    return Array.isArray(values) ? (values as T[]) : [];
  }

  private first<T>(values: unknown): T | null {
    return this.rows<T>(values)[0] ?? null;
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private today(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
