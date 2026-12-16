# Roteiro da demonstração

Todos os comandos rodam na **raiz do repositório**, em um terminal com Git (no Windows, use o Git Bash ou o terminal do VS Code com Git Bash).

Antes de começar, confirme que a árvore está limpa com `git status`.

## 1. Instalar as dependências

```bash
pnpm install
```

- Lê o `pnpm-lock.yaml` e instala exatamente as versões registradas, inclusive as transitivas.
- Ao final, roda o script `prepare`, que executa `husky` e ativa os hooks. A saída mostra `1 project script ran: . prepare`.
- Para provar que os hooks estão ativos: `git config core.hooksPath` responde `.husky/_`.

**Extra (dependência fantasma):** o pacote `debug` está instalado porque o ESLint depende dele, mas o projeto não o declara.

```bash
pnpm why debug
node -e "import('debug').then(() => console.log('achou')).catch((e) => console.log(e.code))"
```

A segunda linha imprime `ERR_MODULE_NOT_FOUND`: o pnpm não deixa o código usar o que não declarou. No npm, esse import funcionaria por acaso.

## 2. Adicionar uma dependência

```bash
pnpm add dayjs
git diff --stat
git diff package.json
```

- `package.json` ganha `"dayjs": "^1.x.x"` em `dependencies` (intervalo semver).
- `pnpm-lock.yaml` ganha a versão exata e o hash de integridade.
- Para desfazer: `pnpm remove dayjs` (ou `git checkout package.json pnpm-lock.yaml && pnpm install`).

Use `pnpm add -D <pacote>` para dependências só de desenvolvimento.

## 3 e 4. Formatação

```bash
cp demo/01-formatacao-ruim.ts src/estatisticas.ts
cat src/estatisticas.ts          # indentação errada, aspas duplas, sem ponto e vírgula
pnpm format:check                # aponta src/estatisticas.ts e termina com erro
pnpm format                      # corrige
cat src/estatisticas.ts          # mesmo código, agora no padrão
```

## 5. Organização de imports

```bash
cp demo/02-imports-baguncados.ts src/exportar.ts
head -8 src/exportar.ts          # imports fora de ordem; MEDIA_APROVACAO não é usado
pnpm format
head -8 src/exportar.ts          # node: primeiro, depois locais, em ordem; import não usado removido
```

O mesmo comando `pnpm format` formata e organiza imports, porque o `prettier-plugin-organize-imports` roda dentro do Prettier.

Limpe antes de seguir: `rm src/estatisticas.ts src/exportar.ts`.

## 6. Linter

```bash
cp demo/03-problemas-lint.ts src/verificar.ts
pnpm format:check                # passa: o arquivo está bem formatado
pnpm lint                        # 4 erros
```

Erros esperados:

| Regra                                     | Problema                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| `prefer-const`                            | `let` que nunca é reatribuído (tem correção automática)                        |
| `@typescript-eslint/no-floating-promises` | `carregarTurma()` chamada sem `await`; só é detectável com informação de tipos |
| `eqeqeq`                                  | `==` em vez de `===`                                                           |
| `@typescript-eslint/no-unused-vars`       | `mediaTurma` nunca é usada                                                     |

Pontos para comentar:

- O formatador aprovou o arquivo e o linter reprovou: **forma** e **qualidade** são coisas diferentes.
- `pnpm typecheck` também acusa o `==` entre `number` e `string`. O `tsc` e o ESLint se complementam.

## 7 e 8. Commit bloqueado

```bash
git add src/verificar.ts
git commit -m "feat: adiciona verificação"
```

- O hook `pre-commit` roda o lint-staged, que executa `prettier --write` e `eslint --fix` **só nos arquivos em stage**.
- O `eslint --fix` resolve o `prefer-const`, mas sobram 3 erros sem correção automática. O lint-staged desfaz as alterações (`Reverting to original state because of errors`) e o commit é abortado (`husky - pre-commit script failed`).
- `git log --oneline` mostra que nenhum commit novo foi criado.

Agora a mensagem fora do padrão, com código válido:

```bash
git restore --staged src/verificar.ts && rm src/verificar.ts
cp demo/01-formatacao-ruim.ts src/estatisticas.ts
git add src/estatisticas.ts
git commit -m "arrumei umas coisas"
```

- O `pre-commit` passa, e o lint-staged **formata o arquivo automaticamente** antes do commit.
- O hook `commit-msg` roda o commitlint e rejeita a mensagem: `type may not be empty` e `subject may not be empty`.

## 9. Commit válido

```bash
git commit -m "feat: adiciona resumo da turma"
git log --oneline -1
```

O arquivo já está em stage e formatado; com a mensagem no padrão Conventional Commits, os dois hooks passam.

## Extra: o limite da camada local

```bash
git commit --no-verify -m "qualquer coisa"
```

O `--no-verify` pula os hooks. Por isso existe a camada remota: o GitHub Actions roda `pnpm check` em todo push e Pull Request, e a proteção da branch `main` impede o merge sem CI verde.

Para voltar ao estado inicial após o ensaio: `pnpm demo:reset` (veja [docs/windows.md](../docs/windows.md)).
