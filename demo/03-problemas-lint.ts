// Cenários 6, 7 e 8: código bem formatado, mas com problemas de qualidade.
// Uso: cp demo/03-problemas-lint.ts src/verificar.ts && pnpm lint
import { calcularMedia } from './domain/notas.ts';
import { carregarTurma } from './io/carregar-turma.ts';

export function contarAprovados(caminho: string): number {
  let aprovados = 0; // Problema 4: deveria ser const (o --fix corrige)

  // Problema 1: Promise sem await. O erro de leitura seria engolido em silêncio.
  carregarTurma(caminho);

  // Problema 2: comparação com == em vez de ===.
  if (aprovados == '0') {
    console.log('Nenhum aprovado ainda');
  }

  // Problema 3: variável declarada e nunca usada.
  const mediaTurma = calcularMedia([7, 8]);

  return aprovados;
}
