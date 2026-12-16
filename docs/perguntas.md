# Perguntas prováveis do professor

Respostas curtas para falar em voz alta, com o detalhe técnico que sustenta cada uma.

## Escolhas e alternativas

**1. Por que TypeScript e não Java, que estava na lista?**
Java cumpriria os quatro requisitos, mas não tem um gerenciador de hooks nativo do ecossistema: a opção mais popular, o framework `pre-commit`, é escrita em Python, e a JVM deixa cada hook lento. TypeScript tem várias alternativas maduras em cada categoria e hooks que rodam em segundos.

**2. Por que pnpm e não npm, que já vem com o Node?**
Por causa das dependências fantasmas. O npm achata a árvore em `node_modules`, então o código consegue importar pacotes que não declarou. O pnpm só expõe na raiz o que está no `package.json`. Mostramos isso com o pacote `debug`, que está instalado por causa do ESLint, mas dá `ERR_MODULE_NOT_FOUND` ao ser importado.

**3. Por que não usar o Biome, que faz formatação, imports e lint numa ferramenta só?**
O Biome é uma alternativa legítima e muito mais rápida. Escolhemos ESLint + typescript-eslint pelas regras que usam o sistema de tipos, como `no-floating-promises`, em que o Biome tem cobertura menor. E escolhemos o plugin de imports porque ele usa o algoritmo oficial do compilador TypeScript. Num projeto grande em que velocidade fosse prioridade, o Biome seria uma boa escolha.

**4. Por que TypeScript 6 se o 7 já saiu?**
O `typescript-eslint` 8.76.0 declara a _peer dependency_ `typescript >=4.8.4 <6.1.0`. Com o 7, as regras com tipos deixariam de funcionar. Fixamos `~6.0.3`, que aceita só correções da linha 6.0.

## Dependências e versionamento

**5. Qual a diferença entre `package.json` e `pnpm-lock.yaml`?**
O `package.json` declara **intervalos** do que aceitamos (`^10.17.0`). O lockfile registra a **versão exata** e o hash de cada pacote da árvore inteira, inclusive os transitivos. Os dois são versionados.

**6. O que é uma dependência transitiva e como ela é resolvida?**
É a dependência de uma dependência: o projeto declara o ESLint, e o ESLint depende do `debug`. O pnpm resolve cada intervalo para a maior versão compatível e grava no lockfile. Se dois pacotes pedem versões incompatíveis do mesmo pacote, as duas ficam instaladas, cada uma ligada a quem a pediu.

**7. O que significam `^` e `~`?**
São intervalos semver. `^1.2.3` aceita qualquer versão `1.x.x` a partir de 1.2.3 (mesma versão maior). `~1.2.3` aceita só `1.2.x` a partir de 1.2.3 (mesma versão menor). Em versões 0.x, o `^` é mais restrito, porque a versão menor passa a indicar quebra.

**8. O que acontece se alguém adicionar uma dependência e esquecer de commitar o lockfile?**
O CI usa `pnpm install --frozen-lockfile`, que falha quando o lockfile não corresponde ao `package.json`. O erro aparece no Pull Request, antes do merge.

**9. `dependencies` e `devDependencies`: qual a diferença?**
`dependencies` é o que o programa precisa para rodar; `devDependencies` é o que só o desenvolvimento usa: Prettier, ESLint, Husky. Neste projeto todas as ferramentas são de desenvolvimento, e o programa em si usa só módulos nativos do Node.

## Formatação, imports e lint

**10. Qual a diferença entre formatador e linter?**
O formatador cuida da **forma**: espaços, aspas, quebras de linha. Ele não muda o significado do código e corrige tudo sozinho. O linter cuida da **qualidade**: aponta código que provavelmente tem bug, como `==`, variável não usada ou Promise esquecida, e só algumas regras têm correção automática. O arquivo `demo/03-problemas-lint.ts` está perfeitamente formatado e tem 4 erros de lint.

**11. Por que o Prettier não organiza imports sozinho?**
Porque reordenar imports pode mudar o comportamento. Em JS/TS, um import pode executar código quando é carregado, como em `import './polyfill'`, e remover um import não usado é remover código. O Prettier só mexe no que não altera o significado. Por isso essa função fica com o plugin, que usa o compilador TypeScript para saber o que é seguro.

**12. Prettier e ESLint não entram em conflito?**
Entrariam, se o ESLint tivesse regras de estilo ligadas. O `eslint-config-prettier`, colocado por último na configuração, desliga todas as regras do ESLint que tratam de forma. Assim, o Prettier cuida da forma e o ESLint, da qualidade.

**13. Para que serve o `tsc --noEmit` se já temos o ESLint?**
São coisas diferentes. O `tsc` verifica se os tipos estão corretos no projeto inteiro. O ESLint aplica regras de boas práticas, algumas usando os tipos. No cenário 6, o `tsc` também acusa o `==` entre `number` e `string`, mas não acusa a variável não usada nem a Promise esquecida.

## Git Hooks e proteção de commits

**14. O que é um Git Hook? Qual a diferença entre `pre-commit` e `commit-msg`?**
Um script que o Git executa em momentos específicos. O `pre-commit` roda antes de o commit ser criado e analisa o código; o `commit-msg` roda depois que a mensagem é escrita e recebe o caminho do arquivo com ela. Se o script terminar com código diferente de 0, o Git aborta o commit.

**15. Por que precisamos do Husky? O Git já não tem hooks?**
Tem, mas eles ficam em `.git/hooks/`, que não é versionado. O Husky aponta o `core.hooksPath` para `.husky/_`, uma pasta dentro do projeto, e faz isso automaticamente no `pnpm install` pelo script `prepare`. Assim, todo mundo que clona o repositório recebe os mesmos hooks.

**16. Para que serve o lint-staged? O Husky não bastaria?**
O Husky só dispara o hook; o lint-staged decide **o que** rodar. Ele roda o Prettier e o ESLint apenas nos arquivos em stage, o que mantém o commit rápido e não bloqueia o commit por arquivos que a pessoa nem alterou. Se algo falha, ele restaura o estado anterior.

**17. Um desenvolvedor pode burlar os hooks?**
Sim: `git commit --no-verify` pula os hooks, e a variável `HUSKY=0` desativa o Husky. Os hooks são uma conveniência que dá feedback rápido, não uma barreira de segurança. A garantia vem do servidor: o CI roda as mesmas verificações e a proteção da `main` exige CI verde para o merge.

**18. Qual a diferença entre verificações locais e remotas?**
As locais (editor e hooks) rodam na máquina do desenvolvedor: são rápidas, mas podem ser puladas e dependem de cada um ter rodado `pnpm install`. As remotas (GitHub Actions e proteção de branch) rodam no servidor: são mais lentas, mas ninguém consegue pular. Usamos as duas com a mesma configuração.

**19. Por que o `typecheck` e os testes não rodam no `pre-commit`?**
Porque eles precisam olhar o projeto inteiro: mudar a assinatura de uma função num arquivo quebra quem a chama em outro. Rodar isso a cada commit deixaria o hook lento, e hooks lentos levam as pessoas a usar `--no-verify`. Essas verificações ficam no CI.

## Limitações e uso profissional

**20. Quais são as limitações da solução de vocês?**
Os hooks podem ser pulados; a proteção de branch exige repositório público ou plano pago; o TypeScript está fixo na linha 6.0 até o typescript-eslint aceitar a 7; a execução nativa de TypeScript não aceita `enum`; e validamos tudo só no Linux, então o Windows precisa de cuidado com finais de linha, que o `.gitattributes` resolve.

**21. Isso é usado em projetos profissionais?**
Sim. Essa combinação de lockfile, formatador, linter, hooks com lint-staged e CI com branch protegida é o fluxo padrão em times de JavaScript e TypeScript. O que muda em projetos grandes é a escala: monorepos usam ferramentas como lefthook ou Turborepo, e times que priorizam velocidade trocam ESLint e Prettier pelo Biome ou pelo Oxlint.

**22. Se fossem começar de novo, mudariam algo?**
Uma resposta honesta: avaliaríamos o Biome para reduzir o número de ferramentas, aceitando perder parte das regras com tipos. E configuraríamos a proteção de branch desde o primeiro commit.
