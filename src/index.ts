import { carregarTurma } from './io/carregar-turma.ts';
import { gerarRelatorio } from './report/relatorio.ts';

const ARQUIVO_PADRAO = new URL('../data/turma.json', import.meta.url);

async function main(): Promise<void> {
  const caminho = process.argv[2] ?? ARQUIVO_PADRAO.pathname;
  const alunos = await carregarTurma(caminho);
  console.log(gerarRelatorio(alunos));
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
});
