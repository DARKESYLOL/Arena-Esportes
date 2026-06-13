export interface User {
  id?: number;
  nome: string;
  email: string;
  senha: string;
}

export interface SessionUser {
  id: number;
  nome: string;
  email: string;
}
