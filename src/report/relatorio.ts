import type { Aluno, Situacao } from '../domain/aluno.ts';
import { calcularMedia, situacao } from '../domain/notas.ts';

const ROTULOS: Record<Situacao, string> = {
  APROVADO: 'APROVADO',
  RECUPERACAO: 'RECUPERAÇÃO',
  REPROVADO: 'REPROVADO',
};

/** Monta uma linha do relatório para cada aluno. */
export function gerarRelatorio(alunos: readonly Aluno[]): string {
  const largura = Math.max(...alunos.map((aluno) => aluno.nome.length));

  return alunos
    .map((aluno) => {
      const media = calcularMedia(aluno.notas);
      const nome = aluno.nome.padEnd(largura);
      return `${nome}  média ${media.toFixed(1).padStart(4)}  ${ROTULOS[situacao(media)]}`;
    })
    .join('\n');
}
