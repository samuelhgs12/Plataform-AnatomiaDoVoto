# API

Com a API rodando, a documentação interativa (gerada automaticamente) fica em `http://localhost:8000/docs`.

| Método | Rota | Parâmetros | Resposta |
|---|---|---|---|
| GET | `/api/health` | — | `{status, db}`; 503 se o banco não abrir |
| GET | `/api/meta` | — | cargos, anos de eleição ordinária e UFs (para os filtros) |
| GET | `/api/busca` | `q` (3 a 80 letras; o texto precisa aparecer inteiro e na ordem, a partir do início de uma palavra do nome civil ou de urna; ignora acentos, maiúsculas e pontuação) | até 20 pessoas, com a candidatura mais recente de cada |
| GET | `/api/candidaturas` | `cargo` (id), `ano`, `uf`, `partido` (sigla), `eleito`, `ordem` (`votos`\|`nome`), `pagina`, `tamanho` (≤100), `incluir_suplementares` | listagem paginada de titulares, com `votos` (1º turno, usado na ordem) e `votos_2t` (null se não foi ao 2º turno) |
| GET | `/api/partidos` | `ano`, `cargo` (id, obrigatório), `uf` | siglas com titulares na eleição ordinária (opções do filtro de partido) |
| GET | `/api/candidatos/{id}` | — | cabeçalho, resumo, carreira completa (com `votos_1t` e `votos_2t`, null sem 2º turno) e trocas de partido |
| GET | `/api/candidatos/{id}/patrimonio` | — | evolução do patrimônio no perfil: os bens declarados em cada candidatura titular de eleição ordinária, de 2006 em diante, somados por tipo de bem (`cd_tipo_bem`, código do Imposto de Renda); quem não declarou nada vem numa linha com `cd_tipo_bem` nulo e `valor` 0. Reais da época, sem correção pela inflação |
| GET | `/api/candidatos/{id}/mapa` | — | visão Candidato do mapa: as candidaturas titulares da pessoa (mais recente primeiro) com os números da ficha (votos no 1º turno, gasto, mediana do gasto da disputa, parte pública, disputas e mandatos até ali) e a chave da foto |
| GET | `/api/candidaturas/{id}/votos-municipio` | — | votos da candidatura em cada município dos seis estados, por turno, com os válidos do cargo (nominais da disputa + legenda; a legenda por município só existe de 2018 em diante) e a colocação; 0 onde a disputa teve voto e ela não (tabela `votos_candidatura_municipio`). Traz o `cod_ibge`, que o site usa para casar com o mapa estático (o `id_municipio` muda a cada carga). Prefeito e vereador: uma linha só, a do município da disputa |
| GET | `/api/candidaturas/{id}/despesas` | — | gasto por categoria + mediana do cargo/ano/UF (pergunta 9) |
| GET | `/api/candidaturas/{id}/propaganda` | — | onde a campanha investiu em propaganda (pergunta 9): despesas consideradas, propaganda, propaganda por categoria original do TSE e `termos` da nuvem de palavras (o que foi comprado: dicionário em `app/nuvem.py`, sem a descrição original; cada peça traz `por_tipo`, com o valor e o número de despesas em cada tipo de propaganda, e somado por tipo o valor bate com o total oficial das categorias), em centavos inteiros |
| GET | `/api/candidaturas/{id}/palavras` | `limite` (≤100) | palavras soltas das despesas de propaganda (versão antiga, sem uso: a nuvem usa `termos` de `/propaganda`) |
| GET | `/api/fotos/{ano}/{ue}/{sequencial}` | `tam` (`mini`: WebP 120×160, padrão; `ficha`: JPEG original 161×225) | a foto da candidatura (banco `bdr_fotos`), com `Cache-Control` de um ano; 404 sem foto (guardado por um dia); 503 se o banco de fotos não abrir. A chave sai em `ue`/`sequencial` de `/api/candidaturas` e da carreira, e em `ultimo_ue`/`ultimo_sequencial` da busca |
| GET | `/api/candidaturas/{id}/receitas` | — | receita pública × privada, valor por fonte (fundo eleitoral, fundo partidário, doações de pessoas, recursos próprios, outros privados) + mediana (pergunta 8) |
| GET | `/api/municipios/ibge/{cod_ibge}/eleitos` | `ano` (eleição municipal) | prefeito e vereadores eleitos no município (eleição ordinária), pelo código IBGE (casa com o mapa estático), com o grau de instrução declarado ao TSE (`escolaridade`), o nível da escala comum (`nivel`, nulo = não informou) e a chave da foto (`ue`, `sequencial`); lista vazia se não houver. Usado nos detalhes de Comparar › Instrução (pergunta 4) |
| GET | `/api/analises` | — | nomes das análises agregadas (um arquivo `app/analises/<nome>.sql` para cada) |
| GET | `/api/analises/{nome}` | `tabela` (pode repetir) | tabelas da análise, no formato `{tabela: {colunas, linhas}}`; cada `COPY ... TO 'x.csv'` do SQL vira a tabela `x` (ver `ARQUITETURA.md`) |
| GET | `/api/analises/q3_abstencao_porte` | `tabela` = `porte`, `eleitores` e/ou `exemplo` | pergunta 3, para a página inicial (2018–2026, 1º turno, governador nos anos gerais e prefeito nos municipais, uma linha por município e ano): `porte` = abstenção média simples (0 a 1) e número de municípios por ano e porte (1 = até 10 mil, 2 = 10 a 50 mil, 3 = 50 a 200 mil, 4 = mais de 200 mil eleitores aptos em 2022); `eleitores` = por ano desde 2022, municípios com mais eleitores que adultos (18+ no Censo 2022) e abstenção média no 1º e no 5º quintil de crescimento da população 2010–2022; `exemplo` = o município com mais eleitores por adulto na eleição mais recente, entre os de 5 mil eleitores ou mais |
| GET | `/api/analises/q4` | `tabela` = `eleitos`, `prefeitos` e/ou `populacao` | pergunta 4, para o mapa (Comparar › Instrução), só eleições municipais (2020 e 2024): `eleitos` = prefeitos e vereadores eleitos por ano, cargo, município (`cod_ibge`) e nível de instrução (1 a 4); `prefeitos` = o prefeito eleito de cada município, com o nível (nulo = não informou); `populacao` = pessoas de 18 anos ou mais por município e nível no Censo 2022 |
| GET | `/api/analises/legislativo` | `tabela` = `cadeiras`, `vagas`, `gasto_partido` e/ou `sem_resultado` | Legislativo (2018, 2022, 2026): `cadeiras` = um eleito por linha em cada composição (Senado: eleitos no ano e quatro anos antes), com viés do partido (score, erro padrão, fonte), gasto e renovação (reeleito, já eleito, estreante); `vagas` por casa e UF; `gasto_partido` = gasto de todas as campanhas de cada partido ao cargo, candidatos e eleitos; `sem_resultado` = casas e UFs com candidatos e nenhum eleito na base |
| GET | `/api/analises/q2` | `tabela` (pode repetir) | pergunta 2. As tabelas `faixas`, `maior_gasto` e `correlacao` servem `/analises/gastos`; as `pat_*` servem a camada Dinheiro do mapa (patrimônio declarado dentro da disputa, 2006–2024): `pat_decis` (décimos por UF e tinha_cargo), `pat_vereador` (cada cidade, para a cor), `pat_disputas` (prefeito, governador e senador: posição do eleito), `pat_posicoes`, `pat_medianas`, `pat_faixas` (histograma de 10 em 10), `pat_pares` (concordância), `pat_lista` (10 primeiros de cada lista) e `pat_cidade_<ano>` (patrimônio e tinha_cargo de cada candidato municipal, para a cidade escolhida) |
| GET | `/api/analises/vies` | `tabela` = `vies`, `votados`, `eleitorado` e/ou `populacao` | Perguntas 6 e 7 (Comparar › Idade e › Viés do mapa), por ano, cargo e município (`cod_ibge`), 1º turno: `vies` = votos, votos em partidos com score e soma de votos × score (2018–2026); `votados` = votos, votos com idade, soma de votos × idade do candidato e votos em quem tinha até 29 anos (2018–2026); `eleitorado` = eleitores por ano com soma das idades (ponto médio da faixa), jovens (16–29) e idosos (60+); `populacao` = o mesmo para o Censo 2022, 16 anos ou mais. Somas, para a página ponderar estado e seis estados |
| GET | `/api/analises/q9` | `tabela` = `referencia` e/ou `parcelas` | pergunta 9, a campanha típica para o perfil: `referencia` = mediana da parcela de cada tipo de propaganda e número de campanhas, por cargo, ano e UF; `parcelas` = parcelas de cada campanha dos grupos com menos de 30 campanhas, para tirar a própria campanha da típica |

Exemplos:

```bash
curl "http://localhost:8000/api/busca?q=maria"
curl "http://localhost:8000/api/candidaturas?cargo=13&ano=2024&uf=MG&eleito=true&pagina=1"
curl "http://localhost:8000/api/candidatos/1"
curl -o foto.webp "http://localhost:8000/api/fotos/2022/RR/230001604255?tam=mini"
```

## Regras que não se negociam

- **Nunca** devolver título eleitoral, CPF, data de nascimento ou documentos de doadores. O identificador público é `id_candidato` (interno).
- Toda consulta usa parâmetros `?`; nunca monte SQL concatenando texto do usuário.
- Resposta nova = modelo novo em `app/schemas.py` + teste em `tests/test_api.py`. O teste `test_privacidade_nenhuma_resposta_expoe_dado_sensivel` precisa continuar passando.
