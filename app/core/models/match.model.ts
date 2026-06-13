export type MatchResult = 'Agendada' | 'Vitoria' | 'Derrota' | 'Empate';

export interface Match {
  id?: number;
  adversario: string;
  data: string;
  local: string;
  resultado: MatchResult;
}
