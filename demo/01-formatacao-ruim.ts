// Cenários 3 e 4: código que funciona, mas está fora do padrão de formatação.
// Uso: cp demo/01-formatacao-ruim.ts src/estatisticas.ts && pnpm format
import type { Aluno } from "./domain/aluno.ts"
import { calcularMedia } from "./domain/notas.ts"

export function melhorAluno( alunos : readonly Aluno[] ) : Aluno | undefined {
        let melhor : Aluno | undefined = undefined
    let maiorMedia = -1
  for(const aluno of alunos){ const media = calcularMedia(aluno.notas)
          if(media>maiorMedia){maiorMedia=media;melhor=aluno}
  }
      return melhor
}

export const resumo = (alunos: readonly Aluno[]) => { return { total: alunos.length, melhor: melhorAluno(alunos)?.nome ?? "nenhum", aprovados: alunos.filter((a) => calcularMedia(a.notas) >= 7).length } }
