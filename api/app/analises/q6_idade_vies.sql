-- Pergunta 6 na página inicial — a idade do eleitorado e o viés político dos municípios (DuckDB). Roda no banco final
-- (bdr_v2 no MotherDuck ou arquivo), que é SOMENTE LEITURA: só TEMP TABLE e VALUES aqui. Servida pela API em
-- GET /api/analises/q6_idade_vies (cada COPY ... TO 'x.csv' vira a tabela x da resposta); lida pela seção 6 da página
-- inicial (web/src/lib/inicio.ts). A visão completa (mapa, Comparar › Idade e › Viés) continua em vies.sql.
--
-- Regras:
--   * eleitorado: perfil_eleitorado de cada eleição, faixas etárias válidas (a "Inválida" fica de fora); 16 a 29 anos
--     (faixa_etaria.jovem) e 60 anos ou mais (idade_min >= 60)
--   * viés do município: vw_vies_municipio (nota bls9_cascata_v1 dos partidos, ponderada pelos votos no município,
--     1º turno, eleição ordinária), só deputado federal nos anos gerais (2018, 2022, 2026)
--   * % de 60 anos ou mais do município pelo perfil do eleitorado do MESMO ano da eleição
--   * quintos: os municípios com viés e eleitorado no ano, em cinco grupos do mais jovem ao mais velho (ntile)
--   * viés por quinto e por UF: média simples dos municípios (o mesmo método nos dois, para a comparação ser justa)
--   * correlação de Pearson, município a município, entre o viés e a % de 60+, por ano, nos seis estados e por UF

CREATE OR REPLACE TEMP TABLE idade_q6 AS
SELECT p.ano, p.id_municipio,
       sum(p.eleitores) AS eleitores,
       sum(CASE WHEN f.jovem THEN p.eleitores ELSE 0 END) AS jovens,
       sum(CASE WHEN f.idade_min >= 60 THEN p.eleitores ELSE 0 END) AS idosos
FROM perfil_eleitorado p
JOIN faixa_etaria f ON f.id_faixa = p.id_faixa
WHERE f.idade_min IS NOT NULL
GROUP BY p.ano, p.id_municipio;

-- um município por ano geral: o viés dos votos para deputado federal e a parte do eleitorado com 60 anos ou mais
CREATE OR REPLACE TEMP TABLE municipio_q6 AS
SELECT v.ano, v.uf, v.id_municipio, v.vies, i.idosos / i.eleitores AS idosos,
       ntile(5) OVER (PARTITION BY v.ano ORDER BY i.idosos / i.eleitores, v.id_municipio) AS quinto
FROM vw_vies_municipio v
JOIN idade_q6 i ON i.ano = v.ano AND i.id_municipio = v.id_municipio
WHERE v.cargo = 'Deputado federal' AND v.ano % 4 = 2 AND v.vies IS NOT NULL AND i.eleitores > 0;

-------------------------------------------------------------------------------
-- 1. eleitorado: ano, os eleitores dos seis estados somados, com os de 16 a 29 e os de 60 ou mais
-------------------------------------------------------------------------------
COPY (
    SELECT ano, sum(eleitores) AS eleitores, sum(jovens) AS jovens, sum(idosos) AS idosos
    FROM idade_q6
    GROUP BY ano
    ORDER BY ano
) TO 'q6/eleitorado.csv' (HEADER);

-------------------------------------------------------------------------------
-- 2. quintos: ano x quinto (1 = mais jovem), o intervalo da % de 60+ e o viés médio dos municípios
-------------------------------------------------------------------------------
COPY (
    SELECT ano, quinto, count(*) AS municipios, min(idosos) AS idosos_min, max(idosos) AS idosos_max, avg(vies) AS vies
    FROM municipio_q6
    GROUP BY ano, quinto
    ORDER BY ano, quinto
) TO 'q6/quintos.csv' (HEADER);

-------------------------------------------------------------------------------
-- 3. estados: ano x UF, o viés médio dos municípios (média simples, como nos quintos)
-------------------------------------------------------------------------------
COPY (
    SELECT ano, uf, count(*) AS municipios, avg(vies) AS vies
    FROM municipio_q6
    GROUP BY ano, uf
    ORDER BY ano, uf
) TO 'q6/estados.csv' (HEADER);

-------------------------------------------------------------------------------
-- 4. correlacao: ano x UF (uf vazia = os seis estados), Pearson entre o viés e a % de 60+, município a município
--    (vazia quando não dá para calcular: um município só, ou todos com o mesmo valor)
-------------------------------------------------------------------------------
COPY (
    SELECT ano, uf, municipios, CASE WHEN isnan(r) THEN NULL ELSE r END AS r
    FROM (
        SELECT ano, NULL::VARCHAR AS uf, count(*) AS municipios, corr(vies, idosos) AS r FROM municipio_q6 GROUP BY ano
        UNION ALL
        SELECT ano, uf, count(*), corr(vies, idosos) FROM municipio_q6 GROUP BY ano, uf
    )
    ORDER BY ano, uf NULLS FIRST
) TO 'q6/correlacao.csv' (HEADER);
