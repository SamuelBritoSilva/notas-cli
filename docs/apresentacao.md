# Etapa 6: apresentação

Slides: [deck no Claude](https://claude.ai/artifact/81BXNtfKh8q9EoRg6B6jYN). Cada slide tem o roteiro de fala nas notas do apresentador. Duração planejada: **cerca de 19 minutos**, sendo 6 de demonstração.

## Divisão entre os integrantes

| Integrante     | Slides               | Conteúdo                                                                                      | Tempo                     |
| -------------- | -------------------- | --------------------------------------------------------------------------------------------- | ------------------------- |
| [Integrante 1] | 1 a 5                | Abertura, objetivo, comparação das linguagens, ferramentas disponíveis, justificativa técnica | ~5 min                    |
| [Integrante 2] | 6 a 9 + demo 1 a 6   | Estrutura do repositório, pnpm, Prettier e imports, ESLint; conduz os cenários 1 a 6          | ~5,5 min + ~3 min de demo |
| [Integrante 3] | 10 a 14 + demo 7 a 9 | Git Hooks, local × remoto, commits ao vivo, conclusão e perguntas                             | ~4 min + ~3 min de demo   |

Nas perguntas: o Integrante 1 responde sobre linguagem e alternativas; o Integrante 2 sobre dependências, formatação, imports e lint; o Integrante 3 sobre hooks, CI e limitações. As respostas preparadas estão em [perguntas.md](perguntas.md).

## Sequência

| #   | Slide                   | Quem  | Tempo | Ideia central                                                               |
| --- | ----------------------- | ----- | ----- | --------------------------------------------------------------------------- |
| 1   | Capa                    | 1     | 0:20  | O que foi feito em uma frase                                                |
| 2   | Objetivo                | 1     | 1:00  | Quatro requisitos; foco em como e por quê                                   |
| 3   | Linguagem               | 1     | 1:30  | TypeScript venceu Java pela proteção de commits e pela velocidade dos hooks |
| 4   | Ferramentas disponíveis | 1     | 1:00  | Duas ou mais alternativas avaliadas por requisito                           |
| 5   | Justificativa           | 1     | 1:30  | Um motivo técnico por escolha; troca consciente com o Biome                 |
| 6   | Estrutura               | 2     | 1:00  | Programa pequeno; um arquivo de configuração por ferramenta                 |
| 7   | pnpm                    | 2     | 1:30  | Lockfile, store global e dependência fantasma                               |
| 8   | Prettier e imports      | 2     | 1:30  | Forma não muda significado; ordem de imports pode mudar                     |
| 9   | ESLint                  | 2     | 1:30  | Passa no formatador, falha no linter; regras com tipos                      |
| 10  | Git Hooks               | 3     | 1:30  | Husky versiona hooks; lint-staged e commitlint                              |
| 11  | Local × remoto          | 3     | 1:30  | Hook pode ser pulado; o servidor garante                                    |
| 12  | Demonstração            | 2 e 3 | 6:00  | Seguir [demo/roteiro.md](../demo/roteiro.md)                                |
| 13  | Conclusão               | 3     | 1:30  | Aprendizados e limitações honestas                                          |
| 14  | Perguntas               | Todos | —     |                                                                             |

## Checklist antes de apresentar

- [ ] Proteção da branch `main` ativa no GitHub.
- [ ] Clone limpo na máquina da apresentação, com `pnpm install` já rodado e `git status` limpo.
- [ ] Node 24.12 ou mais recente e pnpm 12 conferidos com `node --version` e `pnpm --version`.
- [ ] Fonte do terminal grande e tema claro ou escuro legível no projetor.
- [ ] Um Pull Request com CI vermelho já aberto no GitHub, para mostrar o merge bloqueado sem depender da espera do CI.
- [ ] Plano B sem internet: as saídas reais estão em [validacao.md](validacao.md).
- [ ] Ensaio completo cronometrado pelo menos uma vez.
