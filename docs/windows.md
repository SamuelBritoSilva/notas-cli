# Preparar a máquina Windows da apresentação

Este guia deixa um computador Windows 10 ou 11 pronto para a demonstração. Faça tudo **na véspera** e repita o ensaio quantas vezes quiser: o comando `pnpm demo:reset` volta o repositório ao estado inicial.

## 1. Instalar as ferramentas (uma vez)

Abra o **PowerShell** e rode:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
```

Feche e abra o terminal de novo e confira:

```powershell
git --version
node --version   # precisa ser v24.12.0 ou maior
```

Se o `node --version` mostrar uma versão menor que 24.12, baixe o instalador "LTS" em [nodejs.org](https://nodejs.org/) e instale por cima.

Instale o pnpm na versão do projeto:

```powershell
npm install -g pnpm@12.29.0
pnpm --version   # 12.29.0
```

Se o PowerShell recusar com um erro de "execution policy", rode uma vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` e tente de novo.

## 2. Configurar o Git (uma vez)

```powershell
git config --global user.name "Seu Nome"
git config --global user.email "seu-email-do-github@exemplo.com"
```

O instalador do Git para Windows costuma ligar o `core.autocrlf`, que converte finais de linha para CRLF. **Não é preciso mudar isso**: o `.gitattributes` do projeto força LF em todos os arquivos, inclusive nos scripts dos hooks.

## 3. Clonar e instalar (uma vez)

Use uma pasta **sem espaços nem acentos** no caminho, por exemplo `C:\dev`:

```powershell
mkdir C:\dev
cd C:\dev
git clone https://github.com/SamuelBritoSilva/notas-cli.git
cd notas-cli
pnpm install
```

O final da saída deve mostrar `1 project script ran: . prepare`. Confira:

```powershell
git config core.hooksPath   # .husky/_
pnpm check                  # tudo passa, 6 testes
pnpm start                  # mostra o relatório dos 4 alunos
```

## 4. Qual terminal usar na demonstração

Use o **Git Bash** (vem com o Git; procure "Git Bash" no menu Iniciar) ou o terminal do VS Code com o perfil Git Bash. Assim os comandos do [roteiro](../demo/roteiro.md) funcionam exatamente como estão escritos (`cp`, `cat`, `head`, `rm`).

Os hooks funcionam em qualquer terminal, inclusive no PowerShell, porque o Git sempre os executa com o shell que vem embutido nele. O que muda no PowerShell é só a sintaxe de alguns comandos do roteiro.

Aumente a fonte do terminal (Ctrl + roda do mouse, ou nas configurações) para o projetor.

## 5. Ensaiar quantas vezes quiser

Nenhum cenário da demonstração é definitivo. As ferramentas alteram arquivos na sua cópia local, e os commits do ensaio ficam só na sua máquina, porque nada é enviado ao GitHub sem `git push`.

Depois de cada ensaio, rode na raiz do projeto:

```bash
pnpm demo:reset
```

Ele faz, em sequência:

| Passo                            | O que desfaz                                                                             |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| `git checkout -f main`           | Volta para a branch `main`, descartando alterações                                       |
| `git reset --hard origin/main`   | Apaga os commits feitos no ensaio e restaura `package.json`, `pnpm-lock.yaml` e o código |
| `git clean -fd`                  | Apaga os arquivos novos, como `src/verificar.ts` e `src/estatisticas.ts`                 |
| `pnpm install --frozen-lockfile` | Remove o `dayjs` do `node_modules` e deixa as dependências como no lockfile              |

**Cuidado:** o `demo:reset` apaga qualquer alteração que não esteja no GitHub. Use-o só na cópia da demonstração.

Para conferir que voltou ao início: `git status` mostra "nothing to commit, working tree clean" e `git log --oneline -1` mostra o último commit da `main` no GitHub.

## 6. Na hora da apresentação

1. Rode `pnpm demo:reset` e `pnpm check` uns minutos antes.
2. Deixe abertos: o terminal na pasta do projeto, o VS Code com o projeto e o navegador no repositório do GitHub.
3. Siga o [roteiro](../demo/roteiro.md).

## Validação no Windows

O workflow [`.github/workflows/windows.yml`](../.github/workflows/windows.yml) roda numa máquina Windows do GitHub a cada push. Ele instala o projeto, confere que os hooks estão ativos e em LF, roda `pnpm check` e simula os cenários 7, 8 e 9: o commit com erro de lint é bloqueado, a mensagem fora do padrão é bloqueada e o commit válido passa. A primeira execução passou: [execução 49689310054](https://github.com/SamuelBritoSilva/notas-cli/actions/runs/49689310054).
