# Aprofundamento técnico

Para cada ferramenta: o que é, qual problema resolve, como funciona por dentro, como foi instalada e configurada, como roda, vantagens, limitações, alternativas e por que foi escolhida. No fim, como todas trabalham juntas.

As versões citadas são as do `pnpm-lock.yaml` deste repositório.

---

## 1. pnpm (gerenciador de dependências)

**O que é:** um gerenciador de pacotes para Node.js, alternativo ao npm e ao Yarn.

**Problema que resolve:** instalar as bibliotecas de que o projeto depende, nas versões certas, de forma reproduzível em qualquer máquina.

**Como funciona:**

1. **Resolução de versões.** O `package.json` declara **intervalos semver**: `^10.17.0` aceita qualquer 10.x.x a partir de 10.17.0, e `~6.0.3` aceita só 6.0.x a partir de 6.0.3. O pnpm escolhe a maior versão que satisfaz cada intervalo, faz o mesmo para as dependências de cada pacote (as **transitivas**) e grava o resultado no lockfile.
2. **Lockfile.** O `pnpm-lock.yaml` registra a versão exata e o hash de integridade de **todos** os 173 pacotes da árvore. O `pnpm install` lê o lockfile em vez de resolver de novo, por isso os três integrantes e o CI têm exatamente as mesmas versões. O `--frozen-lockfile` faz a instalação falhar se o lockfile não bater com o `package.json`.
3. **Store endereçado por conteúdo.** Cada arquivo de cada pacote é guardado **uma única vez** em um store global (`~/.local/share/pnpm/store`), identificado pelo hash do conteúdo. Dez projetos usando o mesmo ESLint ocupam o espaço de um.
4. **`node_modules` com links.** Os arquivos do store são ligados por _hard link_ em `node_modules/.pnpm/<pacote>@<versão>/`. Na raiz de `node_modules` ficam só _links simbólicos_ para o que o `package.json` declara. Cada pacote, dentro de `.pnpm`, enxerga só as suas próprias dependências.
5. **Conflitos de versão.** Se dois pacotes pedem versões incompatíveis de um terceiro, as duas versões coexistem em `.pnpm`, cada uma ligada a quem a pediu.

**Instalação:** `npm install -g pnpm@12.29.0`. O campo `"packageManager": "pnpm@12.29.0"` do `package.json` registra a versão, e o CI a lê de lá.

**Arquivos:** `package.json` (dependências, scripts, `engines`, `packageManager`) e `pnpm-lock.yaml`.

**Execução:** `pnpm install`, `pnpm add <pacote>`, `pnpm add -D <pacote>`, `pnpm remove <pacote>`, `pnpm why <pacote>`, `pnpm outdated`.

**Vantagens:**

- **Impede dependências fantasmas:** como a raiz de `node_modules` só tem o que foi declarado, `import 'debug'` falha mesmo com o `debug` instalado para o ESLint (cenário 1b da [validação](validacao.md)). No npm, que "achata" a árvore, esse import funcionaria por acaso e quebraria quando o ESLint deixasse de usar o `debug`.
- Economia de disco e instalações rápidas, pelo store compartilhado.

**Limitações:** precisa ser instalado à parte; ferramentas antigas que assumem um `node_modules` plano podem falhar com os links simbólicos.

**Alternativas:**

| Ferramenta | Diferença principal                                                                      |
| ---------- | ---------------------------------------------------------------------------------------- |
| npm        | Já vem com o Node; `node_modules` achatado (permite dependências fantasmas)              |
| Yarn Berry | Modo Plug'n'Play sem `node_modules`; estrito, mas quebra ferramentas que esperam a pasta |
| Bun        | Runtime e gerenciador juntos, muito rápido, ecossistema mais novo                        |

**Por que o pnpm:** é estrito sem quebrar a compatibilidade com o `node_modules`, e o ganho (impedir dependência fantasma) dá para demonstrar ao vivo.

**Um caso real neste projeto:** o `typescript-eslint` 8.76.0 declara a _peer dependency_ `typescript >=4.8.4 <6.1.0`. Como o TypeScript 7 já é a versão mais recente, o projeto fixou `typescript: ~6.0.3`. Uma _peer dependency_ é uma dependência que o pacote não instala, mas exige que o projeto forneça numa faixa compatível.

---

## 2. Prettier (formatador)

**O que é:** um formatador de código opinativo para JavaScript, TypeScript, JSON, Markdown, YAML, CSS e outros.

**Problema que resolve:** acaba com discussões e diffs de estilo (espaços, aspas, quebras de linha). Todo arquivo fica com a mesma forma, não importa quem o escreveu.

**Como funciona:**

1. **Analisa** o arquivo e gera uma árvore sintática (AST).
2. **Descarta** quase toda a formatação original: indentação, quebras de linha e espaços.
3. **Reimprime** a árvore do zero, usando um algoritmo de impressão que tenta caber cada trecho em `printWidth` colunas e só quebra a linha quando não cabe.

Por trabalhar sobre a AST, o Prettier **não muda o significado** do código, só a forma.

**Instalação:** `pnpm add -D prettier`.

**Configuração (`.prettierrc.json`):**

| Opção           | Valor                                  | Efeito                                               |
| --------------- | -------------------------------------- | ---------------------------------------------------- |
| `plugins`       | `["prettier-plugin-organize-imports"]` | Liga a organização de imports                        |
| `semi`          | `true`                                 | Ponto e vírgula no fim das instruções                |
| `singleQuote`   | `true`                                 | Aspas simples                                        |
| `trailingComma` | `"all"`                                | Vírgula após o último item, o que gera diffs menores |
| `printWidth`    | `100`                                  | Largura alvo das linhas                              |
| `endOfLine`     | `"lf"`                                 | Final de linha LF em todos os sistemas               |

O `.prettierignore` exclui o lockfile, `node_modules/` e os exemplos de `demo/*.ts`.

**Execução:** `pnpm format` (`prettier --write .`) e `pnpm format:check` (`prettier --check .`, que só verifica e sai com código 1 se algo estiver fora do padrão).

**Vantagens:** padrão de mercado; quase nenhuma decisão a tomar; integra com todos os editores.

**Limitações:** opinativo de propósito, então quase não dá para customizar; não verifica qualidade, só forma; não organiza imports sozinho.

**Alternativas:** Biome (formata e organiza imports numa ferramenta só, em Rust), dprint (rápido, menos adotado) e as regras de estilo do próprio ESLint (o ESLint anunciou a depreciação delas e recomenda um formatador).

---

## 3. prettier-plugin-organize-imports (organizador de imports)

**O que é:** um plugin do Prettier que organiza os imports usando o compilador TypeScript.

**Problema que resolve:** imports desordenados poluem diffs e geram conflitos de merge; imports não usados ficam esquecidos no código.

**Formatar não é o mesmo que organizar imports:** formatar muda só a forma. Organizar imports **remove** código (imports não usados) e **muda a ordem** de instruções. Em JS/TS, um import pode executar código ao ser carregado, como `import './polyfill'`, então a ordem pode mudar o comportamento. Por isso o Prettier não organiza imports por padrão, e essa tarefa fica com uma ferramenta que entende a semântica.

**Como funciona:** dentro do Prettier, o plugin chama a função `organizeImports` do serviço de linguagem do TypeScript, a mesma usada pelo comando "Organize Imports" do VS Code. Ela:

- remove imports e nomes importados que não são usados;
- ordena as declarações de import pelo caminho do módulo;
- ordena os nomes dentro das chaves;
- junta imports repetidos do mesmo módulo.

Como usa o próprio compilador, a ferramenta sabe se um nome é usado mesmo só como tipo.

**Instalação e configuração:** `pnpm add -D prettier-plugin-organize-imports` e o campo `plugins` no `.prettierrc.json`. Não há outra configuração.

**Execução:** junto com o Prettier: `pnpm format`.

**Vantagens:** resultado idêntico ao do editor; nenhuma regra própria para manter.

**Limitações:** não permite customizar grupos (por exemplo, separar pacotes externos dos internos com linha em branco); depende do pacote `typescript` instalado.

**Alternativas:** `eslint-plugin-simple-import-sort` (ordena dentro do ESLint, não remove imports não usados), `@ianvs/prettier-plugin-sort-imports` (grupos configuráveis), Biome (organizador embutido).

**Uma ferramenta só para as duas funções?** Dá, com o Biome. Escolhemos Prettier + plugin porque a ordenação vem do algoritmo oficial do compilador e a separação deixa clara a diferença entre forma e semântica.

---

## 4. ESLint + typescript-eslint (linter)

**O que é:** o ESLint é um analisador estático configurável para JavaScript. O typescript-eslint é o projeto que faz o ESLint entender TypeScript e adiciona regras baseadas em tipos.

**Problema que resolve:** encontra código que **provavelmente está errado** ou é perigoso, antes de rodar: variáveis não usadas, comparações com `==`, Promises esquecidas, código inalcançável.

**Linting não é formatação:** o formatador pergunta "como está escrito?" e corrige sozinho. O linter pergunta "isso tem cara de bug?" e, na maioria dos casos, só aponta. No cenário 6, o arquivo `demo/03-problemas-lint.ts` passa no Prettier e falha no ESLint.

**Como funciona:**

1. O **parser** do typescript-eslint transforma o código numa AST no formato ESTree, que é o formato que o ESLint entende.
2. Com `projectService: true`, o parser também pede ao **serviço de projeto do TypeScript** as informações de tipo de cada nó, usando o `tsconfig.json`.
3. Cada **regra** registra quais tipos de nó quer visitar (por exemplo, chamadas de função). O ESLint percorre a árvore e chama as regras nos nós certos.
4. A regra **relata** um problema com posição e mensagem, e pode oferecer uma **correção** (uma troca de texto), aplicada com `--fix`.

A regra `no-floating-promises` mostra por que os tipos importam: para saber que `carregarTurma(caminho)` devolve uma Promise, é preciso o tipo de retorno, que está em outro arquivo. Um linter sem tipos não detecta esse erro.

**Instalação:** `pnpm add -D eslint @eslint/js typescript-eslint eslint-config-prettier globals`.

**Configuração (`eslint.config.js`, formato _flat config_, o único aceito no ESLint 10):**

| Bloco                                                              | Função                                                                                                                             |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `globalIgnores(['node_modules/', 'demo/'])`                        | Pastas que nunca são analisadas                                                                                                    |
| `js.configs.recommended`                                           | Regras recomendadas do JavaScript                                                                                                  |
| `tseslint.configs.recommendedTypeChecked` e `stylisticTypeChecked` | Regras do TypeScript que usam tipos                                                                                                |
| `parserOptions.projectService`                                     | Liga a informação de tipos                                                                                                         |
| `rules`                                                            | `eqeqeq`, `no-floating-promises` (com exceção para `describe` e `it` do `node:test`), `no-unused-vars` e `consistent-type-imports` |
| `disableTypeChecked` para `**/*.js`                                | Os arquivos de configuração em JS não fazem parte do `tsconfig`                                                                    |
| `eslintConfigPrettier` (último)                                    | Desliga regras de estilo que brigariam com o Prettier                                                                              |

**Execução:** `pnpm lint` (`eslint .`) e `pnpm lint:fix` (`eslint . --fix`).

**Vantagens:** maior ecossistema de regras e plugins; regras com tipos; correção automática.

**Limitações:** mais lento que linters em Rust, principalmente com tipos ligados; configuração mudou bastante entre versões (o ESLint 10 removeu o formato antigo `.eslintrc`); o typescript-eslint ainda não aceita o TypeScript 7.

**Alternativas:** Biome (rápido, menos regras com tipos), Oxlint (muito rápido, em Rust, menos profundidade com tipos), `tsc --noEmit` (verificador de tipos, não linter, que usamos como complemento).

**Por que o ESLint:** é o único com a cobertura de regras com tipos que mostramos ao vivo, e é o que o mercado usa.

---

## 5. Husky (gerenciador de hooks)

**O que é:** uma ferramenta que versiona os Git Hooks junto com o projeto.

**Git Hooks:** scripts que o Git executa em momentos específicos. O `pre-commit` roda antes de criar o commit; o `commit-msg` recebe o arquivo com a mensagem. Se o script terminar com código diferente de 0, o Git **aborta** o commit.

**Problema que resolve:** o Git procura hooks em `.git/hooks/`, que **não é versionado**. Um hook criado à mão existe só na máquina de quem o criou.

**Como funciona:**

1. O script `"prepare": "husky"` roda automaticamente depois do `pnpm install`.
2. O comando `husky` define `git config core.hooksPath .husky/_`, apontando o Git para outra pasta de hooks.
3. Em `.husky/_`, o Husky gera pequenos scripts para cada hook, que chamam os arquivos que nós escrevemos em `.husky/pre-commit` e `.husky/commit-msg`, e que são versionados.

**Arquivos:** `.husky/pre-commit` (`pnpm exec lint-staged`) e `.husky/commit-msg` (`pnpm exec commitlint --edit "$1"`, em que `$1` é o caminho do arquivo com a mensagem).

**Vantagens:** zero configuração para quem clona; muito leve; padrão do ecossistema Node.

**Limitações:** os hooks rodam na máquina do desenvolvedor e podem ser pulados com `git commit --no-verify`; no Windows, dependem do shell do Git for Windows.

**Alternativas:** hooks manuais com `core.hooksPath` (cada pessoa precisa configurar), lefthook (binário em Go, roda tarefas em paralelo, bom para monorepos multilinguagem), simple-git-hooks (mais simples, menos recursos), o framework `pre-commit` (escrito em Python, o que vai contra a proposta do trabalho).

---

## 6. lint-staged (verificação dos arquivos em stage)

**O que é:** uma ferramenta que roda comandos **só nos arquivos que estão no stage** do Git. Não é um gerenciador de hooks: é o que o hook chama.

**Problema que resolve:** rodar o ESLint com tipos no projeto inteiro a cada commit deixaria o commit lento. Também evita bloquear um commit por problemas em arquivos que a pessoa nem mexeu.

**Como funciona:**

1. Lista os arquivos em stage e os agrupa pelos padrões configurados.
2. Faz um **backup** do estado atual (com `git stash`), para poder desfazer.
3. Roda os comandos de cada padrão, passando os arquivos como argumentos.
4. Se tudo passar, coloca de volta no stage as mudanças feitas pelos comandos (por exemplo, a formatação). Se algo falhar, **restaura o backup** e sai com erro.

**Configuração (campo `lint-staged` do `package.json`):**

```json
"*.{ts,js}": ["prettier --write", "eslint --fix --max-warnings=0 --no-warn-ignored"],
"*.{json,md,yml,yaml}": "prettier --write"
```

- `--max-warnings=0`: avisos também bloqueiam o commit.
- `--no-warn-ignored`: não gera aviso quando um arquivo em stage está numa pasta ignorada (como `demo/`).

**Vantagens:** hooks rápidos; corrige automaticamente o que é possível antes de bloquear.

**Limitações:** não detecta problemas que dependem de outros arquivos (como uma mudança de assinatura que quebra quem chama). Por isso o `typecheck` fica no CI.

---

## 7. commitlint (validação da mensagem de commit)

**O que é:** um validador de mensagens de commit.

**Problema que resolve:** mensagens como "ajustes" ou "arrumei umas coisas" não dizem nada. O padrão **Conventional Commits** (`tipo(escopo opcional): descrição`) deixa o histórico legível e permite gerar changelogs e versões automaticamente.

**Como funciona:** lê a mensagem, separa cabeçalho, corpo e rodapé, e aplica as regras do preset `@commitlint/config-conventional`. Entre elas: o tipo é obrigatório e deve ser um de `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style` ou `test`; a descrição é obrigatória; o cabeçalho tem no máximo 100 caracteres.

**Configuração:** `commitlint.config.js` com `extends: ['@commitlint/config-conventional']`, chamado pelo `.husky/commit-msg`.

**Limitações:** valida o formato, não o conteúdo: `fix: a` passa.

**Alternativas:** hook `commit-msg` escrito à mão com expressão regular; ferramentas como Commitizen, que ajudam a **escrever** a mensagem em vez de validá-la.

---

## 8. GitHub Actions + proteção de branch (camada remota)

**O que é:** o GitHub Actions é o serviço de CI do GitHub. A proteção de branch (ou _ruleset_) é uma configuração do repositório que impõe regras à branch `main`.

**Problema que resolve:** os hooks locais podem ser pulados, e alguém pode não ter rodado `pnpm install`. A verificação no servidor é a única que **não depende da boa vontade** de quem faz o commit.

**Como funciona:** a cada push ou Pull Request para `main`, o GitHub cria uma máquina virtual Ubuntu e executa os passos de `.github/workflows/ci.yml`:

1. `actions/checkout@v7`: baixa o código.
2. `pnpm/action-setup@v6`: instala o pnpm na versão do campo `packageManager`.
3. `actions/setup-node@v7`: instala o Node na versão de `.node-version`, com cache do store do pnpm.
4. `pnpm install --frozen-lockfile`.
5. `pnpm format:check`, `pnpm lint`, `pnpm typecheck` e `pnpm test`.

Se qualquer passo falhar, o check fica vermelho. A proteção de branch exige Pull Request e esse check verde para o merge.

**Limitações:** demora mais que o hook (minutos, não segundos); no plano gratuito, a proteção de branch só funciona em repositórios públicos; a proteção é configurada na interface do GitHub e não fica versionada no repositório.

**Alternativas:** GitLab CI, Bitbucket Pipelines, Jenkins, CircleCI.

---

## 9. Node.js e TypeScript (base)

- **TypeScript 6.0.3** adiciona tipos estáticos ao JavaScript.
- **Node.js 24** executa arquivos `.ts` diretamente: ele **apaga** as anotações de tipo, trocando-as por espaços, e roda o JavaScript que sobra. Esse recurso ficou estável na versão 24.12.0, segundo a documentação do Node. Ele não verifica tipos e não aceita sintaxe que gera código, como `enum`.
- **`tsc --noEmit`** verifica os tipos sem gerar arquivos. Com `erasableSyntaxOnly`, também acusa sintaxe que o Node não consegue apagar.

---

## Como as ferramentas trabalham juntas

```
Escrever código ──▶ Salvar ──▶ git add ──▶ git commit ─────────────────▶ git push / PR ──▶ merge
                      │                       │              │                  │
                 Prettier e ESLint      pre-commit:     commit-msg:       GitHub Actions:
                 no editor              lint-staged     commitlint        format, lint, tipos, testes
                 (avisa)                (bloqueia)      (bloqueia)        + proteção da main (impede)
```

- **Mesma configuração em todas as camadas:** editor, hook e CI leem `.prettierrc.json`, `eslint.config.js` e `tsconfig.json`. Não existe "passa na minha máquina e falha no CI" por diferença de regra.
- **Mesmas versões em todas as máquinas:** o `pnpm-lock.yaml` garante que o Prettier do hook é o mesmo do CI.
- **Sem conflito entre formatador e linter:** o `eslint-config-prettier` desliga as regras de estilo do ESLint, então cada ferramenta cuida de uma coisa.
- **Custo distribuído:** o que é rápido roda no hook; o que é lento (tipos do projeto inteiro e testes) roda no CI.

**Contribuição para o desenvolvimento:**

- **Qualidade:** bugs comuns são barrados antes de entrar na `main`.
- **Manutenibilidade:** código uniforme é mais fácil de ler; imports limpos mostram as dependências reais de cada arquivo.
- **Consistência:** a mesma forma de código e de mensagem de commit para os três integrantes.
- **Colaboração:** revisões de código focam em lógica, não em estilo; o histórico de commits fica legível.
