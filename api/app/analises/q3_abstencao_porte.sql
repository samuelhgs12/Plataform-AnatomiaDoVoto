-- Pergunta 3 — quem deixou de votar: a abstenção pelo porte da cidade, 2018 a 2026, e o descompasso entre eleitores e
-- moradores adultos (DuckDB). Roda no banco final (bdr_v2 no MotherDuck ou arquivo), que é SOMENTE LEITURA: só TEMP TABLE.
-- Servida pela API em GET /api/analises/q3_abstencao_porte (cada COPY ... TO 'x.csv' vira a tabela x da resposta);
-- lida pela seção 3 da página inicial (web/src/lib/inicio.ts).
--
-- Regras:
--   * participação: eleição ordinária, 1º turno, governador nos anos gerais e prefeito nos municipais (a mesma regra do
--     mapa, pipeline/sql/mapa.sql). participacao_eleitoral tem uma linha por eleição (cargo) e município: o filtro de
--     cargo deixa uma linha por município e ano, sem contar a mesma urna duas vezes
--   * porte fixo pelo eleitorado apto de 2022, para o mesmo município não trocar de grupo entre as eleições:
--     até 10 mil, 10 a 50 mil, 50 a 200 mil, mais de 200 mil eleitores
--   * abstenção de um porte = média simples da taxa dos municípios (cada cidade pesa igual, não cada eleitor)
--   * razão eleitores ÷ adultos = eleitorado apto do ano ÷ moradores de 18 anos ou mais no Censo 2022 (populacao_idade)
--   * crescimento = taxa de crescimento geométrico anual da população, 2010 a 2022 (indicador_municipal, em %), em
--     quintis de municípios (ntile)
--   * exemplo: o município com a maior razão na eleição mais recente, entre os que têm pelo menos 5 mil eleitores

CREATE OR REPLACE TEMP TABLE part_q3 AS
SELECT p.id_municipio, e.ano, p.eleitorado_apto AS aptos, p.taxa_abstencao
FROM participacao_eleitoral p
JOIN eleicao e ON e.id_eleicao = p.id_eleicao
WHERE p.turno = 1 AND e.tipo_eleicao = 'ORDINARIA' AND e.ano BETWEEN 2018 AND 2026
  AND e.id_cargo = CASE WHEN e.ano % 4 = 0 THEN 11 ELSE 3 END   -- 11 = prefeito, 3 = governador
  AND p.eleitorado_apto > 0;

CREATE OR REPLACE TEMP TABLE porte_q3 AS
SELECT id_municipio,
       CASE WHEN aptos <= 10000 THEN 1 WHEN aptos <= 50000 THEN 2 WHEN aptos <= 200000 THEN 3 ELSE 4 END AS porte
FROM part_q3
WHERE ano = 2022;

CREATE OR REPLACE TEMP TABLE razao_q3 AS
WITH adultos AS (
    SELECT id_municipio, sum(populacao) AS adultos
    FROM populacao_idade
    WHERE ano_referencia = 2022 AND idade >= 18
    GROUP BY id_municipio
),
crescimento AS (
    SELECT id_municipio, ntile(5) OVER (ORDER BY valor) AS quintil
    FROM indicador_municipal
    WHERE ano_referencia = 2022 AND indicador = 'taxa_crescimento_geometrico_2010_2022'
)
SELECT p.id_municipio, p.ano, p.aptos, p.taxa_abstencao, a.adultos, p.aptos::DOUBLE / a.adultos AS razao, c.quintil
FROM part_q3 p
JOIN adultos a ON a.id_municipio = p.id_municipio AND a.adultos > 0
LEFT JOIN crescimento c ON c.id_municipio = p.id_municipio
WHERE p.ano >= 2022;   -- o Censo 2022 só vale a partir da eleição do ano dele

-------------------------------------------------------------------------------
-- 1. porte: ano x porte, com o número de municípios e a abstenção média (0 a 1)
-------------------------------------------------------------------------------
COPY (
    SELECT p.ano, pt.porte, count(*) AS municipios, round(avg(p.taxa_abstencao), 5) AS abstencao
    FROM part_q3 p
    JOIN porte_q3 pt ON pt.id_municipio = p.id_municipio
    GROUP BY p.ano, pt.porte
    ORDER BY p.ano, pt.porte
) TO 'q3/porte.csv' (HEADER);

-------------------------------------------------------------------------------
-- 2. eleitores: por ano, quantos municípios têm mais eleitores que adultos, e a abstenção média no 1º quintil de
--    crescimento (as que mais perderam moradores) e no 5º (as que mais cresceram)
-------------------------------------------------------------------------------
COPY (
    SELECT ano, count(*) AS municipios,
           count(*) FILTER (WHERE razao > 1) AS mais_eleitores,
           round(avg(taxa_abstencao) FILTER (WHERE quintil = 1), 5) AS abstencao_perderam,
           round(avg(taxa_abstencao) FILTER (WHERE quintil = 5), 5) AS abstencao_cresceram
    FROM razao_q3
    GROUP BY ano
    ORDER BY ano
) TO 'q3/eleitores.csv' (HEADER);

-------------------------------------------------------------------------------
-- 3. exemplo: a maior razão eleitores ÷ adultos na eleição mais recente, entre os municípios com 5 mil eleitores ou mais
-------------------------------------------------------------------------------
COPY (
    SELECT r.ano, m.cod_ibge, m.nome, m.uf, r.aptos, r.adultos::BIGINT AS adultos, round(r.razao, 3) AS razao
    FROM razao_q3 r
    JOIN municipio m ON m.id_municipio = r.id_municipio
    WHERE r.ano = (SELECT max(ano) FROM razao_q3) AND r.aptos >= 5000
    ORDER BY r.razao DESC
    LIMIT 1
) TO 'q3/exemplo.csv' (HEADER);
