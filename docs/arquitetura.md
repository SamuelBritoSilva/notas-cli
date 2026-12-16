# Etapa 2: arquitetura do repositório

Stack confirmada na Etapa 1: **TypeScript sobre Node.js 24 LTS**, **pnpm**, **Prettier + prettier-plugin-organize-imports**, **ESLint 10 + typescript-eslint + eslint-config-prettier**, **Husky + lint-staged (pre-commit) + commitlint (commit-msg)** na camada local e **GitHub Actions + proteção de branch** na camada remota.

As versões exatas de cada pacote foram fixadas na Etapa 3 e estão na tabela do README.

---

## 1. O miniprojeto: `notas-cli`

O enunciado pede um projeto "pequeno, porém funcional" e diz que ele "não deve ser desnecessariamente complexo". A proposta é uma **linha de comando que lê as notas de uma turma em JSON e imprime a média e a situação de cada aluno** (aprovado, recuperação ou reprovado).

Por que esse tema:

| Necessidade da demonstração                                                       | Como o `notas-cli` atende                                                                                  |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Ter vários módulos, para existirem imports reais a organizar                      | Domínio, leitura de arquivo, relatório e ponto de entrada ficam em arquivos separados                      |
| Ter código assíncrono, para mostrar uma regra que **só um linter com tipos** pega | A leitura do JSON usa `fs/promises`; esquecer um `await` dispara `@typescript-eslint/no-floating-promises` |
| Ter lógica pura e testável, para o CI ter o que verificar além de estilo          | `calcularMedia()` e `situacao()` são funções puras com testes                                              |
| Ser entendido pela banca em 10 segundos                                           | Todo mundo sabe o que é média e aprovação                                                                  |

Exemplo de execução esperada (será confirmado na Etapa 4):

```
$ pnpm start
Ana      média 8.5  APROVADO
Bruno    média 5.0  RECUPERAÇÃO
Carla    média 3.2  REPROVADO
```

---

## 2. Estrutura de diretórios

```
notas-cli/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Camada remota: CI no GitHub Actions
├── .husky/
│   ├── pre-commit                 # Chama o lint-staged
│   └── commit-msg                 # Chama o commitlint
├── .vscode/
│   ├── settings.json              # Formatar ao salvar, ESLint no editor
│   └── extensions.json            # Recomenda as extensões Prettier e ESLint
├── data/
│   └── turma.json                 # Dados de entrada do programa
├── demo/                          # Arquivos "ruins" usados ao vivo (ignorados pelas ferramentas)
│   ├── 01-formatacao-ruim.ts
│   ├── 02-imports-baguncados.ts
│   ├── 03-problemas-lint.ts
│   └── roteiro.md                 # Passo a passo dos 9 cenários do enunciado
├── docs/
│   ├── aprofundamento.md          # Seção 6 do enunciado, ferramenta por ferramenta
│   ├── decisoes.md                # Etapas 1 e 2 (comparações e justificativas)
│   └── perguntas.md               # 15+ perguntas prováveis do professor, com respostas
├── src/
│   ├── domain/
│   │   ├── aluno.ts               # Tipos: Aluno, Situacao
│   │   └── notas.ts               # calcularMedia(), situacao()
│   ├── io/
│   │   └── carregar-turma.ts      # Leitura assíncrona do JSON
│   ├── report/
│   │   └── relatorio.ts           # Formata a saída no terminal
│   └── index.ts                   # Ponto de entrada
├── tests/
│   └── notas.test.ts              # Testes com o runner nativo node:test
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .node-version
├── .prettierignore
├── .prettierrc.json
├── commitlint.config.js
├── eslint.config.js
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
└── README.md
```

---

## 3. Decisões e justificativas

### 3.1 Código: `src/` dividido por responsabilidade

- **`domain/`** tem só regras de negócio puras, sem acesso a arquivo ou terminal. Por isso é fácil de testar.
- **`io/`** isola a leitura de arquivo, que é o único ponto assíncrono. É ali que fica o exemplo de Promise.
- **`report/`** isola a formatação da saída.
- **`index.ts`** só conecta as partes.

Essa separação gera imports entre pastas (`../domain/notas.ts`), que é exatamente o que o organizador de imports precisa para ter o que fazer na demonstração. Mais camadas que isso seriam complexidade desnecessária.

### 3.2 Execução do TypeScript: Node nativo + `tsc` só para checar tipos

Há três caminhos para rodar TypeScript:

| Opção                                                  | Como funciona                                                       | Avaliação                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `tsc` compila para `dist/` e roda `node dist/index.js` | Compilação clássica                                                 | Funciona, mas cria uma pasta de build e um passo extra na demonstração |
| `tsx` ou `ts-node`                                     | Pacote que transpila em tempo de execução                           | Mais uma dependência sem necessidade                                   |
| **Node.js nativo (type stripping)**                    | O Node remove as anotações de tipo e executa o arquivo `.ts` direto | **Escolhido.** Zero dependências extras                                |

Segundo a [documentação oficial do Node.js 24](https://nodejs.org/download/release/v24.23.0/docs/api/typescript.html), o _type stripping_ vem ligado por padrão desde a v23.6.0, parou de emitir aviso de recurso experimental na v24.3.0 e passou a ser **estável na v24.12.0**. O Node **não verifica tipos**: ele só troca as anotações por espaços. Por isso o projeto mantém o `tsc --noEmit` como verificador de tipos, no script `typecheck` e no CI.

Essa escolha tem consequências que vão para o `tsconfig.json`, todas recomendadas pela própria documentação do Node:

- **`erasableSyntaxOnly: true`**: proíbe recursos que geram código JavaScript, como `enum` e `namespace`, que o Node não sabe remover. A situação do aluno será um tipo união (`'APROVADO' | 'RECUPERACAO' | 'REPROVADO'`), não um `enum`.
- **`verbatimModuleSyntax: true`**: obriga a escrever `import type` para imports que são só de tipo. Isso conversa diretamente com o organizador de imports.
- **`module: "nodenext"`** e **`allowImportingTsExtensions: true`**: os imports relativos levam a extensão `.ts`, como `import { situacao } from './domain/notas.ts'`, porque o Node exige extensão em módulos ES.
- **`noEmit: true`**: o `tsc` nunca gera arquivos, só verifica.
- **`strict: true`**: tipagem rígida, que dá mais informação para as regras tipadas do ESLint.

O `package.json` terá `"type": "module"`, para os arquivos `.ts` e `.js` serem tratados como módulos ES.

### 3.3 Testes: `node:test` nativo

Testes não são um dos quatro requisitos, mas o enunciado pede que o repositório "funcione de verdade", e o CI fica mais convincente se verificar comportamento além de estilo. O runner `node:test` vem com o Node e roda arquivos `.ts` pelo mesmo _type stripping_. Assim, não entra Jest nem Vitest como dependência. Vão ser só alguns testes de `calcularMedia()` e `situacao()`.

### 3.4 Pasta `demo/`: os erros da apresentação ficam prontos e versionados

Digitar código errado ao vivo é arriscado. A pasta `demo/` guarda um arquivo para cada cenário, e o roteiro usa um único comando para copiá-lo para `src/` na hora:

| Arquivo                    | Cenário do enunciado | O que contém                                                  |
| -------------------------- | -------------------- | ------------------------------------------------------------- |
| `01-formatacao-ruim.ts`    | 3 e 4                | Indentação errada, aspas misturadas, linhas enormes           |
| `02-imports-baguncados.ts` | 5                    | Imports fora de ordem e um import não usado                   |
| `03-problemas-lint.ts`     | 6, 7 e 8             | `==` em vez de `===`, variável não usada, Promise sem `await` |

A pasta `demo/` fica em `.prettierignore` e no `ignores` do ESLint. Sem isso, o CI falharia por causa dos próprios exemplos de erro. O `demo/roteiro.md` lista os 9 cenários com o comando exato e o resultado esperado de cada um.

### 3.5 Configuração: um arquivo por ferramenta, na raiz

| Arquivo                                   | Ferramenta  | Por que este formato                                                                          |
| ----------------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| `package.json`                            | pnpm        | Dependências, scripts, `engines` (exige Node ≥ 24) e `packageManager` (fixa a versão do pnpm) |
| `pnpm-lock.yaml`                          | pnpm        | Versões exatas de toda a árvore, transitivas incluídas. **É versionado**                      |
| `.prettierrc.json`                        | Prettier    | JSON simples; também registra o plugin de imports                                             |
| `.prettierignore`                         | Prettier    | Exclui `pnpm-lock.yaml` e `demo/`                                                             |
| `eslint.config.js`                        | ESLint 10   | O ESLint 10 só aceita o formato _flat config_; o antigo `.eslintrc` foi removido              |
| `commitlint.config.js`                    | commitlint  | Herda `@commitlint/config-conventional`                                                       |
| `lint-staged` dentro do `package.json`    | lint-staged | São só duas linhas; um arquivo separado não acrescentaria nada                                |
| `.husky/pre-commit` e `.husky/commit-msg` | Husky       | Scripts de shell versionados; o Husky aponta o `core.hooksPath` do Git para essa pasta        |
| `tsconfig.json`                           | TypeScript  | Usado pelo `tsc` e pelas regras tipadas do ESLint                                             |

Um ponto importante para a defesa: **o editor, o hook e o CI leem esses mesmos arquivos**, então as três camadas não têm como divergir.

### 3.6 Scripts do `package.json`: a interface única do projeto

Todo comando da apresentação passa por `pnpm <script>`. Assim ninguém precisa lembrar de flags na hora.

| Script         | Comando por trás                  | Para quê                                                          |
| -------------- | --------------------------------- | ----------------------------------------------------------------- |
| `start`        | `node src/index.ts`               | Roda o programa                                                   |
| `test`         | `node --test tests/`              | Roda os testes                                                    |
| `format`       | `prettier --write .`              | **Formata e organiza imports** (o plugin roda dentro do Prettier) |
| `format:check` | `prettier --check .`              | Só verifica, sem alterar. É o que o CI usa                        |
| `lint`         | `eslint .`                        | Aponta problemas                                                  |
| `lint:fix`     | `eslint . --fix`                  | Corrige o que tiver correção automática                           |
| `typecheck`    | `tsc --noEmit`                    | Verifica tipos                                                    |
| `check`        | os quatro anteriores em sequência | Simula o CI localmente                                            |
| `prepare`      | `husky`                           | Roda sozinho após `pnpm install` e ativa os hooks                 |

O `prepare` resolve o problema central da proteção de commits: como `.git/hooks/` não é versionado, cada integrante só precisa rodar `pnpm install` para ter os hooks funcionando.

### 3.7 Fluxo de proteção em camadas

```
 Editor (VS Code)        Commit local (Husky)               Servidor (GitHub)
 ────────────────        ────────────────────               ─────────────────
 Prettier ao salvar      pre-commit → lint-staged:          GitHub Actions (ci.yml):
 ESLint sublinha         - prettier --write nos staged      - pnpm install --frozen-lockfile
                         - eslint --fix nos staged          - format:check, lint, typecheck, test
                         commit-msg → commitlint
                                                            Proteção da branch main:
 Avisa                   Bloqueia, mas pode ser pulado      - exige Pull Request
                         com --no-verify                    - exige CI verde
                                                            Não pode ser pulado
```

**Por que o `typecheck` e os testes não rodam no pre-commit:** o lint-staged trabalha só com os arquivos em stage, mas uma verificação de tipos precisa olhar o projeto inteiro (mudar a assinatura de uma função quebra quem a chama em outro arquivo). Rodar isso a cada commit deixaria o hook lento. Essa verificação mais pesada fica no CI. É uma troca consciente entre velocidade local e garantia completa, e vale explicar isso na apresentação.

**`--frozen-lockfile` no CI:** faz a instalação falhar se o `package.json` e o `pnpm-lock.yaml` estiverem dessincronizados, ou seja, se alguém adicionou uma dependência sem commitar o lockfile.

### 3.8 Arquivos auxiliares

| Arquivo                                 | Problema que resolve                                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.gitattributes` (`* text=auto eol=lf`) | Evita que o Git no Windows converta os scripts do Husky para CRLF, o que faria o shell falhar com erro de `\r`                                         |
| `.editorconfig`                         | Indentação e final de linha iguais em qualquer editor, mesmo sem o Prettier instalado                                                                  |
| `.node-version`                         | Diz qual versão do Node usar (lido por fnm, nvm-windows, Volta e pelo `actions/setup-node` no CI)                                                      |
| `.gitignore`                            | Ignora `node_modules/`, logs e arquivos do sistema                                                                                                     |
| `.vscode/`                              | Formatação ao salvar e lint no editor, que formam a primeira camada da proteção. É opcional: quem não usa VS Code continua coberto pelo hook e pelo CI |

---

## 4. Requisitos de ambiente e limitações já identificadas

1. **Proteção de branch exige repositório público** (ou plano pago). No plano gratuito do GitHub, as regras de proteção de branch e os _rulesets_ não ficam disponíveis em repositórios privados de contas pessoais; há [pedidos da comunidade](https://github.com/orgs/community/discussions/174419) para mudar isso. Como estudantes, vocês podem ter o GitHub Pro de graça pelo GitHub Education, mas o caminho mais simples é **criar o repositório como público**. Isso precisa ser decidido antes da Etapa 3.
2. **Node.js 24.12 ou mais recente** em todas as máquinas, por causa do _type stripping_ estável e do requisito mínimo do ESLint 10.
3. **Windows:** os hooks do Husky são scripts de shell e rodam pelo shell que vem com o Git for Windows. O `.gitattributes` evita o problema de CRLF.
4. **Hooks locais são contornáveis** com `git commit --no-verify`. Isso não é um defeito da configuração, e sim o motivo de existir a camada remota. Vale **demonstrar isso de propósito** na apresentação.
5. **Sintaxe restrita do TypeScript:** com o _type stripping_, `enum`, `namespace` com código e _parameter properties_ não podem ser usados. Para este projeto isso não faz falta, e é uma limitação honesta para citar.

---

## 5. Como esta arquitetura cobre os 9 cenários do enunciado

| #     | Cenário               | Onde está coberto                                                                                      |
| ----- | --------------------- | ------------------------------------------------------------------------------------------------------ |
| 1     | Instalar dependências | `pnpm install` (lê o lockfile; o `prepare` ativa os hooks)                                             |
| 2     | Adicionar dependência | `pnpm add <pacote>` e mostrar o diff em `package.json` e `pnpm-lock.yaml`                              |
| 3 e 4 | Formatação            | `demo/01-formatacao-ruim.ts` + `pnpm format`                                                           |
| 5     | Imports               | `demo/02-imports-baguncados.ts` + `pnpm format`                                                        |
| 6     | Lint                  | `demo/03-problemas-lint.ts` + `pnpm lint`                                                              |
| 7 e 8 | Commit bloqueado      | `git commit` com o arquivo do cenário 6 (lint-staged falha) e com mensagem inválida (commitlint falha) |
| 9     | Commit válido         | Corrigir, `git commit -m "feat: ..."` passa                                                            |
| extra | Camada remota         | `--no-verify` + push em branch, PR com CI vermelho e merge bloqueado                                   |
