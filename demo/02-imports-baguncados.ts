// Cenário 5: imports fora de ordem e um import que não é usado.
// Uso: cp demo/02-imports-baguncados.ts src/exportar.ts && pnpm format
import { gerarRelatorio } from './report/relatorio.ts';
import { writeFile } from 'node:fs/promises';
import { situacao, calcularMedia, MEDIA_APROVACAO } from './domain/notas.ts';
import type { Aluno } from './domain/aluno.ts';
import { join } from 'node:path';

export async function exportarRelatorio(alunos: readonly Aluno[], pasta: string): Promise<void> {
  const aprovados = alunos.filter((aluno) => situacao(calcularMedia(aluno.notas)) === 'APROVADO');
  await writeFile(join(pasta, 'relatorio.txt'), gerarRelatorio(alunos), 'utf-8');
  await writeFile(join(pasta, 'aprovados.txt'), aprovados.map((a) => a.nome).join('\n'), 'utf-8');
}
