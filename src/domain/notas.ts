import type { Situacao } from './aluno.ts';

export const MEDIA_APROVACAO = 7;
export const MEDIA_RECUPERACAO = 4;

/** Calcula a média aritmética das notas, arredondada para uma casa decimal. */
export function calcularMedia(notas: readonly number[]): number {
  if (notas.length === 0) {
    throw new Error('Não é possível calcular a média sem notas.');
  }

  for (const nota of notas) {
    if (!Number.isFinite(nota) || nota < 0 || nota > 10) {
      throw new RangeError(`Nota inválida: ${String(nota)}. Use valores entre 0 e 10.`);
    }
  }

  const soma = notas.reduce((total, nota) => total + nota, 0);
  return Math.round((soma / notas.length) * 10) / 10;
}

/** Define a situação do aluno a partir da média. */
export function situacao(media: number): Situacao {
  if (media >= MEDIA_APROVACAO) {
    return 'APROVADO';
  }
  if (media >= MEDIA_RECUPERACAO) {
    return 'RECUPERACAO';
  }
  return 'REPROVADO';
}
