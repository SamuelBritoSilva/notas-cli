# notas-cli

Repositório do trabalho de **Engenharia de Software**: um ambiente de qualidade de código em **TypeScript**, com gerenciador de dependências, formatador e organizador de imports, linter e proteção de commits configurados e integrados.

O código em si é pequeno de propósito: uma linha de comando que lê as notas de uma turma em JSON e mostra a média e a situação de cada aluno. Ele existe para que cada ferramenta tenha algo real para verificar.

## Objetivo

Demonstrar, em um projeto que funciona, como um time profissional impede que código fora do padrão chegue à branch principal, usando **defesa em camadas**:

1. **Editor:** formata ao salvar e sublinha problemas.
2. **Commit local:** hooks do Git bloqueiam código e mensagens fora do padrão.
3. **Servidor:** o GitHub Actions repete as verificações, e a proteção de branch impede o merge sem CI verde.

As três camadas leem **os mesmos arquivos de configuração**.

## Linguagem e ferramentas

| Requisito                         | Ferramenta                         | Versão           | Arquivo de configuração               |
| --------------------------------- | ---------------------------------- | ---------------- | ------------------------------------- |
| Linguagem                         | TypeScript                         | 6.0.3            | `tsconfig.json`                       |
| Runtime                           | Node.js (execução nativa de `.ts`) | ≥ 24.12          | `.node-version`                       |
| Gerenciador de dependências       | pnpm                               | 12.29.0          | `package.json`, `pnpm-lock.yaml`      |
| Formatador                        | Prettier                           | 3.10.3           | `.prettierrc.json`, `.prettierignore` |
| Organizador de imports            | prettier-plugin-organize-imports   | 4.3.0            | `.prettierrc.json` (campo `plugins`)  |
| Linter                            | ESLint + typescript-eslint         | 10.17.0 / 8.76.0 | `eslint.config.js`                    |
| Integração lint × formatação      | eslint-config-prettier             | 10.2.0           | `eslint.config.js`                    |
| Gerenciador de hooks              | Husky                              | 9.1.7            | `.husky/`                             |
| Verificação dos arquivos em stage | lint-staged                        | 17.7.0           | `package.json` (campo `lint-staged`)  |
| Padrão de mensagens de commit     | commitlint                         | 21.3.0           | `commitlint.config.js`                |
| Verificação remota                | GitHub Actions                     | —                | `.github/workflows/ci.yml`            |

### Justificativa resumida

- **TypeScript:** é o ecossistema com mais alternativas maduras em cada uma das quatro categorias, e a tipagem estática permite regras de lint que usam tipos.
- **pnpm:** usa um store global endereçado por conteúdo e um `node_modules` estrito, que **impede dependências fantasmas** (usar um pacote que não foi declarado).
- **Prettier + plugin de imports:** o Prettier cuida só da forma do código; a organização de imports usa o próprio serviço de linguagem do compilador TypeScript (o mesmo do "Organize Imports" do VS Code), que ordena e remove imports não usados.
- **ESLint + typescript-eslint:** é o único linter desta lista com regras profundas baseadas em tipos, como `no-floating-promises`.
- **Husky + lint-staged + commitlint:** o padrão do ecossistema Node; os hooks ficam versionados em `.husky/` e são ativados automaticamente no `pnpm install`.

A comparação completa com as alternativas descartadas (Biome, Oxlint, npm, Yarn, lefthook e outras) está em [`docs/arquitetura.md`](docs/arquitetura.md).

### Por que TypeScript 6 e não 7

O TypeScript 7 (o compilador reescrito em Go) já é a versão `latest` no npm, mas o `typescript-eslint` 8.76.0 declara como dependência par `typescript >=4.8.4 <6.1.0`. Instalar o TypeScript 7 quebraria o lint com tipos. Por isso a versão está fixada com `~6.0.3`, que aceita só correções da linha 6.0. É um exemplo real de como dependências entre pacotes restringem as versões que podem ser usadas.

## Pré-requisitos

- **Node.js 24.12 ou mais recente.** Antes disso, a execução nativa de TypeScript ainda não era estável.
- **pnpm 12.** Instale com `npm install -g pnpm@12.29.0`.
- **Git.**
- **Windows:** use o Git Bash (ou o terminal do VS Code configurado com Git Bash) para rodar os comandos e os hooks. O `.gitattributes` mantém os finais de linha em LF para os scripts do Husky não quebrarem.
- Opcional: **VS Code** com as extensões Prettier e ESLint (o projeto as recomenda em `.vscode/extensions.json`).

Confira as versões:

```bash
node --version   # v24.12.0 ou maior
pnpm --version   # 12.x
```

## Instalação

```bash
git clone https://github.com/<usuario>/notas-cli.git
cd notas-cli
pnpm install
```

O `pnpm install` instala as versões exatas do `pnpm-lock.yaml` e, ao final, roda o script `prepare`, que ativa os hooks do Git.

## Como executar

```bash
pnpm start                         # usa data/turma.json
pnpm start caminho/outra-turma.json
pnpm test                          # testes com o runner nativo node:test
```

Saída esperada de `pnpm start`:

```
Ana    média  8.5  APROVADO
Bruno  média  5.0  RECUPERAÇÃO
Carla  média  3.2  REPROVADO
Diego  média  7.0  APROVADO
```

O Node executa os arquivos `.ts` diretamente: ele apaga as anotações de tipo e roda o JavaScript que sobra, sem etapa de build. O Node **não verifica tipos**; quem faz isso é o `pnpm typecheck`.

## Comandos de qualidade

| Comando             | O que faz                                                        | Altera arquivos?          |
| ------------------- | ---------------------------------------------------------------- | ------------------------- |
| `pnpm format`       | Formata o código **e organiza os imports**                       | Sim                       |
| `pnpm format:check` | Só verifica a formatação e os imports                            | Não                       |
| `pnpm lint`         | Aponta problemas de qualidade                                    | Não                       |
| `pnpm lint:fix`     | Corrige o que tem correção automática                            | Sim                       |
| `pnpm typecheck`    | Verifica tipos com `tsc --noEmit`                                | Não                       |
| `pnpm check`        | Roda `format:check`, `lint`, `typecheck` e `test`, como o CI     | Não                       |
| `pnpm demo:reset`   | Volta o repositório ao estado da `main` no GitHub após um ensaio | Sim (descarta alterações) |

### Formatador

```bash
pnpm format         # prettier --write .
pnpm format:check   # prettier --check .
```

Regras em `.prettierrc.json`: aspas simples, ponto e vírgula, vírgula no último item, linhas de até 100 caracteres e final de linha LF. O `.prettierignore` exclui o lockfile e os exemplos ruins de `demo/`.

### Organização de imports

Não há um comando separado: o `prettier-plugin-organize-imports` está registrado em `plugins` no `.prettierrc.json`, então todo `pnpm format` também ordena os imports e remove os que não são usados.

### Linter

```bash
pnpm lint
pnpm lint:fix
```

O `eslint.config.js` combina as regras recomendadas do JavaScript, as regras do typescript-eslint **com informação de tipos** (`recommendedTypeChecked` e `stylisticTypeChecked`) e algumas regras explícitas (`eqeqeq`, `no-floating-promises`, `consistent-type-imports`). O `eslint-config-prettier` entra por último e desliga qualquer regra de estilo que brigaria com o Prettier.

## Proteção de commits

### Camada local (pode ser pulada com `git commit --no-verify`)

| Hook         | Arquivo             | O que roda                         | Bloqueia quando                              |
| ------------ | ------------------- | ---------------------------------- | -------------------------------------------- |
| `pre-commit` | `.husky/pre-commit` | `pnpm exec lint-staged`            | O ESLint encontra erro nos arquivos em stage |
| `commit-msg` | `.husky/commit-msg` | `pnpm exec commitlint --edit "$1"` | A mensagem não segue o Conventional Commits  |

O lint-staged roda o Prettier e o ESLint **só nos arquivos em stage**, o que mantém o hook rápido. Se tudo passar, os arquivos formatados entram no commit; se o ESLint falhar, ele desfaz as alterações e aborta o commit.

Mensagens aceitas seguem o formato `tipo: descrição`, por exemplo `feat: adiciona exportação`, `fix: corrige média vazia` ou `docs: atualiza README`.

A verificação de tipos e os testes não rodam no hook: eles precisam olhar o projeto inteiro e deixariam cada commit lento. Essa garantia fica com o CI.

### Camada remota (não pode ser pulada)

- **GitHub Actions** (`.github/workflows/ci.yml`): em todo push e Pull Request para `main`, instala com `pnpm install --frozen-lockfile` (falha se o lockfile estiver desatualizado) e roda formatação, lint, tipos e testes.
- **Proteção da branch `main`** (configurada no GitHub, não em arquivo): exige Pull Request e o check de CI verde para fazer merge. No plano gratuito, isso só está disponível em repositórios públicos.

Para configurar a proteção: **Settings → Branches → Add branch ruleset** (ou _Add classic branch protection rule_), alvo `main`, marcando **Require a pull request before merging** e **Require status checks to pass**, com o check `Formatação, lint, tipos e testes`.

## Demonstração

O passo a passo dos 9 cenários da apresentação, com comandos e resultados esperados, está em [`demo/roteiro.md`](demo/roteiro.md). A pasta `demo/` guarda arquivos propositalmente errados, ignorados pelo Prettier e pelo ESLint, que são copiados para `src/` durante a demonstração.

## Documentação

- [`docs/arquitetura.md`](docs/arquitetura.md): estrutura do repositório e justificativa de cada decisão.
- [`docs/aprofundamento.md`](docs/aprofundamento.md): como cada ferramenta funciona, vantagens, limitações e alternativas.
- [`docs/validacao.md`](docs/validacao.md): testes executados para cada requisito, com as saídas reais.
- [`docs/perguntas.md`](docs/perguntas.md): perguntas prováveis da banca, com respostas.
- [`docs/apresentacao.md`](docs/apresentacao.md): divisão da apresentação, tempos e checklist.
- [`docs/windows.md`](docs/windows.md): preparar a máquina Windows e resetar a demonstração entre ensaios.

## Estrutura de diretórios

```
notas-cli/
├── .github/workflows/ci.yml   # CI no GitHub Actions
├── .husky/
│   ├── pre-commit             # chama o lint-staged
│   └── commit-msg             # chama o commitlint
├── .vscode/                   # formatar ao salvar e extensões recomendadas
├── data/turma.json            # dados de entrada
├── demo/                      # arquivos ruins para a demonstração + roteiro
├── docs/                      # arquitetura, aprofundamento, validação e perguntas
├── src/
│   ├── domain/                # tipos e regras de negócio puras
│   ├── io/                    # leitura do arquivo JSON
│   ├── report/                # formatação da saída
│   └── index.ts               # ponto de entrada
├── tests/                     # testes com node:test
├── .editorconfig              # padrão básico para qualquer editor
├── .gitattributes             # força LF
├── .gitignore
├── .node-version              # versão do Node (lida também pelo CI)
├── .prettierignore
├── .prettierrc.json
├── commitlint.config.js
├── eslint.config.js
├── package.json
├── pnpm-lock.yaml
└── tsconfig.json
```

## Limitações conhecidas

- **Hooks locais são contornáveis** com `--no-verify`. A garantia real é o CI com proteção de branch.
- **Execução nativa de TypeScript** não aceita sintaxe que gera código, como `enum` e `namespace`. O `tsconfig.json` liga `erasableSyntaxOnly` para o `tsc` acusar esses casos.
- **Proteção de branch** exige repositório público ou plano pago do GitHub.
- **TypeScript fixo na linha 6.0** até o typescript-eslint aceitar a linha 7.
