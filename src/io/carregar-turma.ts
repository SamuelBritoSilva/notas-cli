import { readFile } from 'node:fs/promises';

import type { Aluno } from '../domain/aluno.ts';

function ehAluno(valor: unknown): valor is Aluno {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const candidato = valor as Record<string, unknown>;
  return (
    typeof candidato.nome === 'string' &&
    Array.isArray(candidato.notas) &&
    candidato.notas.every((nota) => typeof nota === 'number')
  );
}

/** Lê um arquivo JSON com a lista de alunos e valida o formato. */
export async function carregarTurma(caminho: string): Promise<Aluno[]> {
  const conteudo = await readFile(caminho, 'utf-8');
  const dados: unknown = JSON.parse(conteudo);

  if (!Array.isArray(dados) || !dados.every(ehAluno)) {
    throw new Error(`Formato inválido em ${caminho}: esperado uma lista de { nome, notas }.`);
  }

  return dados;
}
