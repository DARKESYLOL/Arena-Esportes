import { Match } from './match.model';

export interface SportCount {
  esporte: string;
  total: number;
}

export interface DashboardSummary {
  totalAtletas: number;
  totalPartidas: number;
  proximaPartida: Match | null;
  atletasPorEsporte: SportCount[];
}

export interface MatchStatistics {
  totalDisputadas: number;
  vitorias: number;
  derrotas: number;
  empates: number;
  agendadas: number;
}

export interface StatisticsSummary extends DashboardSummary {
  partidas: MatchStatistics;
}
