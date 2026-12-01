-- Pergunta 10 na página inicial — o que acontece depois de um mandato (DuckDB). Roda no banco final (bdr_v2 no
-- MotherDuck ou arquivo), que é SOMENTE LEITURA: só TEMP TABLE e VALUES aqui. Servida pela API em
-- GET /api/analises/q10_carreira (cada COPY ... TO 'x.csv' vira a tabela x da resposta); lida pela seção 10 da página
-- inicial (web/src/lib/inicio.ts). O painel completo da carreira continua em q10.sql.
--
-- Regras (as mesmas de q10.sql para montar a trajetória, mas até 2026):
--   * uma linha por pessoa × ano: só titulares e eleições ordinárias; no mesmo ano, vale a candidatura disputada,
--     eleita e mais votada
--   * mandato = eleito para vereador, prefeito, deputado estadual ou federal; o destino é o que a pessoa fez na eleição
--     seguinte do mesmo tipo (4 anos depois), ou no meio do caminho, se se elegeu a outro cargo antes dela
--   * "limite": prefeito eleito pela 2ª vez seguida no mesmo município que não disputou nada depois (não podia tentar
--     um 3º mandato)
--   * exclusão automática: UF × cargo × eleição seguinte sem nenhum eleito na base fica fora (em 2026, o Amapá:
--     sem resultado de deputado), e vai para a tabela `exclusoes`
--   * extremos: quem mais disputou sem nunca se eleger e quem mais se elegeu (todos os empatados), pelo critério do SQL

CREATE OR REPLACE TEMP TABLE traj_q10c AS
WITH nivel_cargo(id_cargo, nivel) AS (
    VALUES (13, 1), (11, 2), (12, 2), (7, 3), (8, 3), (6, 4), (9, 4), (10, 4),
           (3, 5), (4, 5), (5, 5), (1, 6), (2, 6)
),
votos AS (
    SELECT id_candidatura, sum(votos) FILTER (WHERE turno = 1) AS votos_1t
    FROM resultado_candidatura GROUP BY id_candidatura
)
SELECT v.id_candidato, v.ano, v.id_cargo, v.cargo, v.uf, v.ue, v.nome_urna,
       coalesce(v.eleito, false) AS eleito, coalesce(v.disputou, false) AS disputou, n.nivel,
       CASE WHEN v.id_cargo IN (5, 9, 10) THEN 8 ELSE 4 END AS ciclo
FROM vw_candidatura v
LEFT JOIN votos vo USING (id_candidatura)
LEFT JOIN nivel_cargo n ON n.id_cargo = v.id_cargo
WHERE v.id_candidato IS NOT NULL AND v.ordinaria AND v.eh_titular
QUALIFY row_number() OVER (
    PARTITION BY v.id_candidato, v.ano
    ORDER BY v.disputou DESC NULLS LAST, v.eleito DESC NULLS LAST, vo.votos_1t DESC NULLS LAST, v.id_candidatura
) = 1;

-- eleições (UF × cargo × ano) com algum eleito na base: sem isso, o destino de quem tinha mandato não dá para saber
CREATE OR REPLACE TEMP TABLE com_resultado_q10c AS
SELECT DISTINCT uf, id_cargo, ano FROM traj_q10c WHERE eleito;

CREATE OR REPLACE TEMP TABLE mandato_q10c AS
SELECT m.*, (r.uf IS NOT NULL) AS seguinte_na_base
FROM traj_q10c m
LEFT JOIN com_resultado_q10c r ON r.uf = m.uf AND r.id_cargo = m.id_cargo AND r.ano = m.ano + m.ciclo
WHERE m.eleito AND m.id_cargo IN (13, 11, 7, 6) AND m.ano + m.ciclo <= (SELECT max(ano) FROM traj_q10c);

CREATE OR REPLACE TEMP TABLE destino_q10c AS
WITH meio AS (
    SELECT m.id_candidato, m.ano, bool_or(t.eleito) AS eleito
    FROM mandato_q10c m
    JOIN traj_q10c t ON t.id_candidato = m.id_candidato AND t.ano > m.ano AND t.ano < m.ano + m.ciclo AND t.disputou
    GROUP BY ALL
),
anterior AS (   -- prefeito que já tinha sido eleito prefeito no mesmo município na eleição anterior
    SELECT DISTINCT m.id_candidato, m.ano
    FROM mandato_q10c m
    JOIN traj_q10c a ON a.id_candidato = m.id_candidato AND a.ano = m.ano - 4 AND a.id_cargo = m.id_cargo
                    AND a.ue = m.ue AND a.eleito
    WHERE m.id_cargo = 11
)
SELECT m.cargo, m.uf, m.ano AS ano_mandato, m.ano + m.ciclo AS ano_seguinte, m.seguinte_na_base,
       CASE WHEN me.eleito                                                  THEN 'outro_eleito'
            WHEN nx.id_candidato IS NULL AND an.id_candidato IS NOT NULL     THEN 'limite'
            WHEN nx.id_candidato IS NULL                                     THEN 'nao_disputou'
            WHEN nx.id_cargo = m.id_cargo AND nx.ue = m.ue AND nx.eleito     THEN 'reeleito'
            WHEN nx.id_cargo = m.id_cargo AND nx.ue = m.ue                   THEN 'perdeu_reeleicao'
            WHEN nx.eleito                                                   THEN 'outro_eleito'
            ELSE 'outro_perdeu' END AS destino
FROM mandato_q10c m
LEFT JOIN meio me USING (id_candidato, ano)
LEFT JOIN anterior an USING (id_candidato, ano)
LEFT JOIN traj_q10c nx ON nx.id_candidato = m.id_candidato AND nx.ano = m.ano + m.ciclo AND nx.disputou;

CREATE OR REPLACE TEMP TABLE pessoa_q10c AS
SELECT id_candidato,
       arg_max(nome_urna, ano)                                  AS nome,
       arg_max(uf, ano) FILTER (WHERE uf <> 'BR')               AS uf,
       min(ano)                                                 AS estreia,
       max(ano)                                                 AS ultimo_ano,
       min(ano) FILTER (WHERE eleito)                           AS primeira_vitoria,
       count(*) FILTER (WHERE disputou)                         AS disputas,
       count(*) FILTER (WHERE eleito)                           AS mandatos,
       string_agg(DISTINCT cargo, ', ' ORDER BY cargo) FILTER (WHERE disputou) AS cargos
FROM traj_q10c
GROUP BY id_candidato;

-------------------------------------------------------------------------------
-- 1. destino: cargo × eleição do mandato × destino (sem as UFs cuja eleição seguinte não tem resultado na base)
-------------------------------------------------------------------------------
COPY (
    SELECT cargo, ano_mandato, ano_seguinte, destino, count(*) AS n
    FROM destino_q10c
    WHERE seguinte_na_base
    GROUP BY ALL
    ORDER BY cargo, ano_mandato, destino
) TO 'q10c/destino.csv' (HEADER);

-------------------------------------------------------------------------------
-- 2. exclusoes: UF × cargo × eleição seguinte sem nenhum eleito na base, que ficaram fora das contas
-------------------------------------------------------------------------------
COPY (
    SELECT cargo, ano_mandato, ano_seguinte, uf, count(*) AS mandatos
    FROM destino_q10c
    WHERE NOT seguinte_na_base
    GROUP BY ALL
    ORDER BY cargo, ano_seguinte, uf
) TO 'q10c/exclusoes.csv' (HEADER);

-------------------------------------------------------------------------------
-- 3. vitorias: de quem venceu a 1ª eleição até 2010 (16 anos ou mais para continuar), quantos venceram só aquela
-------------------------------------------------------------------------------
COPY (
    SELECT 2010 AS ate, count(*) AS pessoas, count(*) FILTER (WHERE mandatos = 1) AS uma_vez,
           (SELECT count(DISTINCT ano) FROM traj_q10c) AS eleicoes, (SELECT min(ano) FROM traj_q10c) AS de,
           (SELECT max(ano) FROM traj_q10c) AS ate_ano
    FROM pessoa_q10c
    WHERE primeira_vitoria <= 2010
) TO 'q10c/vitorias.csv' (HEADER);

-------------------------------------------------------------------------------
-- 4. extremos: quem mais disputou sem se eleger e quem mais se elegeu (todos os empatados no topo)
-------------------------------------------------------------------------------
CREATE OR REPLACE TEMP TABLE extremo_q10c AS
SELECT 'sem_vitoria' AS tipo, *
FROM pessoa_q10c
WHERE mandatos = 0 AND disputas = (SELECT max(disputas) FROM pessoa_q10c WHERE mandatos = 0)
UNION ALL
SELECT 'recorde', *
FROM pessoa_q10c
WHERE mandatos = (SELECT max(mandatos) FROM pessoa_q10c);

COPY (
    SELECT tipo, id_candidato, nome, uf, disputas, mandatos, estreia, ultimo_ano, cargos
    FROM extremo_q10c
    ORDER BY tipo, disputas DESC, nome
) TO 'q10c/extremos.csv' (HEADER);

-------------------------------------------------------------------------------
-- 5. extremos_anos: cada eleição disputada pelos extremos (a linha do tempo do cartão)
-------------------------------------------------------------------------------
COPY (
    SELECT t.id_candidato, t.ano, t.cargo, t.eleito
    FROM traj_q10c t
    JOIN extremo_q10c x USING (id_candidato)
    WHERE t.disputou
    ORDER BY t.id_candidato, t.ano
) TO 'q10c/extremos_anos.csv' (HEADER);
