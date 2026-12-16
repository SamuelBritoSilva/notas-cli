# Etapa 4: validação

Este documento registra os testes que comprovam cada requisito. Todos os resultados abaixo foram **executados de verdade** em 16/12/2026, em um clone limpo do repositório, no Linux, com Node.js 24.24.0 e pnpm 12.29.0. As saídas foram copiadas do terminal, às vezes resumidas com `grep`.

Para repetir tudo, siga o [roteiro da demonstração](../demo/roteiro.md).

## Resumo

| #   | Requisito / cenário            | Comando                               | Resultado esperado                     | Resultado obtido                                                                                |
| --- | ------------------------------ | ------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | Instalar dependências          | `pnpm install`                        | Instala e ativa os hooks               | ✅                                                                                              |
| 1b  | Dependência fantasma bloqueada | `node -e "import('debug')…"`          | `ERR_MODULE_NOT_FOUND`                 | ✅                                                                                              |
| 2   | Adicionar dependência          | `pnpm add dayjs`                      | Muda `package.json` e `pnpm-lock.yaml` | ✅                                                                                              |
| 3   | Detectar formatação errada     | `pnpm format:check`                   | Aponta o arquivo e sai com código 1    | ✅                                                                                              |
| 4   | Corrigir formatação            | `pnpm format`                         | Arquivo reescrito; nova checagem passa | ✅                                                                                              |
| 5   | Organizar imports              | `pnpm format`                         | Imports ordenados; não usado removido  | ✅                                                                                              |
| 6   | Linter encontra problemas      | `pnpm lint`                           | 4 erros                                | ✅                                                                                              |
| 7   | Commit com erro de lint        | `git commit`                          | Bloqueado pelo `pre-commit`            | ✅                                                                                              |
| 8   | Commit com mensagem inválida   | `git commit -m "arrumei umas coisas"` | Bloqueado pelo `commit-msg`            | ✅                                                                                              |
| 9   | Commit válido                  | `git commit -m "feat: …"`             | Commit criado                          | ✅                                                                                              |
| 10  | Limite da camada local         | `git commit --no-verify`              | Commit criado sem checagens            | ✅ (comportamento esperado)                                                                     |
| 11  | Camada remota                  | push para `main`                      | CI roda e passa                        | ✅ [execução no GitHub](https://github.com/SamuelBritoSilva/notas-cli/actions/runs/49683653420) |

## Detalhes

### 1. Instalação

```
$ pnpm install
Packages are hard linked from the content-addressable store to the virtual store.
Packages: +173 (100% reused)
✓ 1 project script ran: . prepare
$ git config core.hooksPath
.husky/_
```

O script `prepare` rodou o Husky, que apontou o Git para a pasta de hooks versionada.

### 1b. Dependência fantasma

O pacote `debug` está em `node_modules/.pnpm` porque o ESLint depende dele, mas o projeto não o declara:

```
$ node -e "import('debug').then(() => console.log('achou')).catch((e) => console.log(e.code))"
ERR_MODULE_NOT_FOUND
```

### 2. Adicionar dependência

```
$ pnpm add dayjs
+ dayjs 1.11.23
$ git diff --stat
 package.json   | 3 +++
 pnpm-lock.yaml | 9 +++++++++
```

### 3 e 4. Formatação

```
$ cp demo/01-formatacao-ruim.ts src/estatisticas.ts
$ pnpm format:check
[warn] src/estatisticas.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
(código de saída 1)
$ pnpm format
$ pnpm format:check
(código de saída 0)
```

### 5. Imports

Antes (`demo/02-imports-baguncados.ts`):

```ts
import { gerarRelatorio } from './report/relatorio.ts';
import { writeFile } from 'node:fs/promises';
import { situacao, calcularMedia, MEDIA_APROVACAO } from './domain/notas.ts';
import type { Aluno } from './domain/aluno.ts';
import { join } from 'node:path';
```

Depois de `pnpm format`:

```ts
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Aluno } from './domain/aluno.ts';
import { calcularMedia, situacao } from './domain/notas.ts';
import { gerarRelatorio } from './report/relatorio.ts';
```

`MEDIA_APROVACAO`, que não era usado, foi removido, e os nomes dentro das chaves também foram ordenados.

### 6. Linter

```
$ cp demo/03-problemas-lint.ts src/verificar.ts
$ pnpm lint
  7:7   error  'aprovados' is never reassigned. Use 'const' instead   prefer-const
 10:3   error  Promises must be awaited, …                            @typescript-eslint/no-floating-promises
 13:17  error  Expected '===' and instead saw '=='                    eqeqeq
 18:9   error  'mediaTurma' is assigned a value but never used        @typescript-eslint/no-unused-vars
✖ 4 problems (4 errors, 0 warnings)
  1 error and 0 warnings potentially fixable with the `--fix` option.
```

O mesmo arquivo passa no `pnpm format:check`. O verificador de tipos também acusa um dos problemas:

```
$ pnpm typecheck
src/verificar.ts(13,7): error TS2367: This comparison appears to be unintentional because the types 'number' and 'string' have no overlap.
```

### 7. Commit bloqueado pelo `pre-commit`

```
$ git add src/verificar.ts
$ git commit -m "feat: adiciona verificação"
⋯ Reverting to original state because of errors…
✖ 3 problems (3 errors, 0 warnings)
husky - pre-commit script failed (code 1)
```

Restaram 3 erros porque o `eslint --fix` resolveu o `prefer-const`. O histórico continuou com 1 commit.

### 8. Commit bloqueado pelo `commit-msg`

```
$ git commit -m "arrumei umas coisas"
✖   subject may not be empty [subject-empty]
✖   type may not be empty [type-empty]
✖   found 2 problems, 0 warnings
husky - commit-msg script failed (code 1)
```

### 9. Commit válido

```
$ git commit -m "feat: adiciona resumo da turma"
 1 file changed, 25 insertions(+)
 create mode 100644 src/estatisticas.ts
```

O arquivo vinha de `demo/01-formatacao-ruim.ts`, ou seja, estava mal formatado. O lint-staged o formatou durante o `pre-commit`, e a versão commitada já está no padrão.

### 10. `--no-verify`

```
$ git commit -am "qualquer coisa" --no-verify
(commit criado, código de saída 0)
```

Mostra por que a camada local não basta: a mensagem fora do padrão passou. Em um repositório com a branch `main` protegida, esse commit só chegaria à `main` por um Pull Request, e o CI barraria qualquer problema de código.

### 11. Camada remota

O primeiro push para `main` disparou o workflow `CI`, que instalou com `--frozen-lockfile` e rodou formatação, lint, tipos e testes: [execução 49683653420](https://github.com/SamuelBritoSilva/notas-cli/actions/runs/49683653420), concluída com sucesso.

## O que não foi testado aqui

- **Windows e macOS:** a validação rodou só no Linux. As medidas para o Windows (`.gitattributes` com LF e uso do Git Bash) seguem a documentação das ferramentas, mas precisam ser conferidas em uma máquina do trio antes da apresentação.
- **Proteção de branch:** é configurada na interface do GitHub. Depois de ativada, o teste é tentar um `git push origin main` direto e ver o push recusado.
