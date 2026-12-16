/** Situação final de um aluno, calculada a partir da média. */
export type Situacao = 'APROVADO' | 'RECUPERACAO' | 'REPROVADO';

/** Um aluno e as notas que ele tirou nas avaliações. */
export interface Aluno {
  nome: string;
  notas: number[];
}
