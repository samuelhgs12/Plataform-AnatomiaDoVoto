# CLAUDE.md

Leia também `docs/*.md` (arquitetura, decisões, telas, tarefas) e `web/AGENTS.md`: o Next.js deste projeto (16.x)
tem mudanças em relação ao que você conhece — consulte `web/node_modules/next/dist/docs/` antes de escrever código.

## Regra principal

**Lógica pura em `web/src/lib` com teste no vitest; componente só desenha.** Filtrar, agregar, unificar siglas,
calcular proporções e escalas são funções puras em `src/lib/<assunto>.ts`, testadas em `web/tests/`. Páginas e
componentes recebem os dados prontos e só montam o HTML/SVG.

## Como uma análise chega à página

- Cada `api/app/analises/<nome>.sql` vira `GET /api/analises/<nome>` sozinho (sem registrar nada): os `CREATE TEMP`
  preparam a sessão e cada `COPY (...) TO 'x.csv'` vira a tabela `x`, no formato `{colunas: [...], linhas: [[...]]}`
  (`TabelaEstatica`). `?tabela=x` (pode repetir) devolve só as pedidas. q5 tem `legenda`, `eventos` e `linhagem` (tipos
  em `src/lib/legenda.ts`). O resultado fica no cache da API e do Next (dados históricos).
- Na página (componente de servidor, `async`): `await lerAnalise("q5", ["legenda"])` (`src/lib/api.ts`, devolve `null`
  se a API não responder) → `comoObjetos<Linha>(dados.tabela)` → função de `src/lib/<assunto>.ts`.
- Se a tabela faltar, mostre o `card aviso` dizendo que a API não respondeu (veja `Secao` em `app/page.tsx` ou a camada Legenda em `app/mapa/page.tsx`).
- O texto de metodologia ("Como calculamos", fonte, limites) mora só em `src/lib/metodologia.ts`: a página da análise e a
  `/sobre` leem de lá (`METODOLOGIA.<id>.calculo`). Mudou a regra no `.sql`? Mude o texto ali, não na página.
- Exceção provisória: o mapa (`/mapa`) e a abertura da página inicial ainda leem JSON estático (`pipeline/export_static.py` → `web/public/data/mapa.json`,
  lido com `lerEstatico("mapa")` de `src/lib/data.ts`; tabelas `municipios`, `participacao`, `indicadores` e `dicionario`, as duas últimas com a coluna `censo` (2010 ou 2022: `censoDoAno`),
  tipos em `src/lib/abstencao.ts`), porque parte dos dados ainda vem do TSE, fora do banco (decisão 10).
- Página inicial (`/`, `app/page.tsx`): uma vitrine por pergunta do dossiê, na ordem de `ORDEM_SECOES`: a pergunta, uma
  manchete com o número em destaque e o selo da fonte, o gráfico, no máximo uma frase de contexto e o link para a análise
  no mesmo recorte. A manchete e a frase moram em `metodologia.ts` (`manchete`, por recorte, com `{valor}` e `**destaque**`,
  preenchida por `preencher`; `contexto`); método e ressalvas ficam lá, não na home (só um `<details>` "Como calculamos"
  quando a seção enganaria sem ele, ex.: um estado sem dado no ano). No máximo um controle por seção (cargo ou ano, com
  `Abas grade`), que troca manchete, gráfico e link juntos; o padrão é o último ano com os seis estados (`ultimoAnoCompleto`).
  Toda conta em `src/lib/inicio.ts` (testes em `tests/inicio.test.ts`), gráficos em `components/inicio/` e estilo em `app/inicio.css`. O mapa mora em `/mapa`; `next.config.mjs` redireciona `/` com
  parâmetro do mapa (`?ver=`, `?uf=`, `?cand=`…) para `/mapa`, e todo link novo do mapa deve começar com `/mapa`.
- O que é **por candidatura** não é análise: fica no perfil (`candidato/[id]`), com um endpoint por bloco em
  `/api/candidaturas/<id>/...` e a mesma campanha escolhida (`?campanha=<id_candidatura>`) em todos os blocos. A evolução
  do patrimônio é da pessoa, não de uma campanha: `/api/candidatos/<id>/patrimonio` → `evolucaoPatrimonio`
  (`src/lib/patrimonio-perfil.ts`) → `PatrimonioCandidato`. P8:
  `receitas` → `DinheiroCampanha`; P9: `propaganda` (centavos inteiros) → `PropagandaCampanha` (lógica em `src/lib/propaganda.ts`
  e `src/lib/nuvem.ts`; desenho em `BarraPecas` e `NuvemPalavras`). A comparação com a campanha típica vem da análise q9:
  o perfil lê `referencia` e, só quando o grupo (cargo + ano + UF) tem menos de 30 campanhas, `parcelas`, para tirar a
  própria campanha da típica.
- Pergunta 2 na camada Dinheiro do mapa (`?ver=dinheiro&pintar=voto`, `?semcargo=1` tira quem já tinha o cargo, `?lista=ricos|perderam|menos`):
  `VisaoPatrimonio` (escolhida em `app/mapa/page.tsx`; as outras perguntas são a `VisaoDinheiro`), tabelas `pat_*` da q2 (estado) ou, numa cidade, a lista de candidatos
  + `pat_cidade_<ano>` (junta pelo `id_candidatura`); toda a conta em `src/lib/patrimonio.ts`. Cada `lerAnalise` pede poucas
  tabelas, para cada resposta ficar abaixo de 2 MB (o cache do Next não guarda maiores).
- Visão Candidato do mapa (`/mapa?ver=candidato&cand=<id_candidato>`): `/api/candidatos/<id>/mapa` (candidaturas
  e números da ficha) e `/api/candidaturas/<id>/votos-municipio` (tabela `votos_candidatura_municipio`, da carga)
  → `VisaoCandidato`; lógica em `src/lib/candidato-mapa.ts`. Os votos casam com o `mapa.json` pelo `cod_ibge`
  (`noMapaEstatico`), nunca pelo `id_municipio`, que muda a cada carga. Prefeito e vereador (`abrangencia` = `"municipio"`)
  não têm votos por bairro: o mapa abre no estado e só destaca o município da disputa.

## Como filtros viram searchParams

- `searchParams` é uma `Promise` (Next 16): `const sp = await searchParams`; normalize com `um()` (pega o 1º valor
  de arrays) e **valide contra as opções que existem nos dados** (ex.: `ufs.includes(uf)`), senão ignore o filtro.
- Páginas com filtros (o mapa, candidatos, legislativo) usam `export const dynamic = "force-dynamic"` e filtros como `<Link className="chip">` (classe `on` no ativo);
  um helper `href(nova)` mescla o estado atual com a mudança via `URLSearchParams` (veja o `href` de `app/mapa/page.tsx`).

## Quando usar componente cliente (`"use client"`)

Só com estado/eventos/efeitos do navegador: `Filters` e `EscolhaMunicipio` (também escolhe o partido na visão de legenda, com `nome="p"`; selects que aplicam na hora com
`router.push` + `useTransition`, com `<noscript>` de fallback), `SearchBox` (sugestões via `fetch('/api/busca')`),
`BuscaNome` (abre/fecha), `MenuLateral` (recolhe em trilho com o botão ou a tecla `[`; gaveta no celular; estado em `<html data-menu>`), `PaletaBusca` (Ctrl K: páginas, estados e municípios de `/indice/municipios` filtrados por `src/lib/paleta.ts`, candidatos da `/api/busca`; a caixa nasce do botão por View Transition) `MapaVivo` (navegação sem recarregar, dica e zoom do mapa da página inicial) e `FotoCandidato` (foto de `/api/fotos`;
se a imagem falhar, volta às iniciais; URLs e escolha da foto em `src/lib/foto-candidato.ts`). Gráficos
(`MapaAbstencao`, `Dispersao`, `BarrasH`, `BarraPecas`, `NuvemPalavras`) e `PartyChip` são componentes de servidor sem JS.

## Design visual

Fixo: **o mapa é a porta de exploração (`/mapa`), e a página inicial responde às perguntas do dossiê** (decisão 9, revista) e a **paleta e o logotipo** (decisão 12): cores-base da
identidade no topo de `globals.css` (`--marinho-*`, `--gelo`, `--ardosia*`, `--verde-*`, `--laranja-urna*`, `--amarelo-400`)
e papéis que apontam para elas (`--bg`, `--panel`, `--fg`, `--muted`, `--accent` = ação em verde, `--tinta` = teclas
marinho, `--menu-*`, `--noite*`/`--q*` do mapa, `--logo-*`); o tema escuro remapeia os papéis. Cores sempre como
`var(--…)` de papel, nunca fixas no componente. Logotipo: `Simbolo` e `Nome` de `components/Logotipo.tsx` (favicon em
`app/icon.svg`). Tipografia e layout seguem em aberto.

## Acessibilidade

Todo gráfico tem `role="img"` + `aria-label` (ou tabela equivalente) e não depende só de cor.

## Testes do web

- Vitest (`vitest.config.ts` inclui `tests/**/*.test.ts`): `web/tests/legenda.test.ts` para `src/lib/legenda.ts`, `web/tests/legislativo.test.ts` para `src/lib/legislativo.ts`, `web/tests/patrimonio.test.ts` para `src/lib/patrimonio.ts`, `web/tests/vies.test.ts` para `src/lib/vies.ts` (Comparar › Idade e › Viés, `VisaoVies`) e
  `web/tests/lib.test.ts` para o resto; um `describe` por função de `src/lib`, com uma fábrica de linha
  (`const l = (o: Partial<Linha>) => ({...padrão, ...o})`) e poucas linhas inventadas.
- Só lógica pura é testada (sem render de componente). Antes do PR: `npm run lint && npm run typecheck && npm test && npm run build`.
- Fluxos no navegador: Playwright na raiz (`tests/*.spec.ts`, `npx playwright test`; sobe o `npm run dev` sozinho).
