-- Pergunta 7 na página inicial — para que lado pendem os votos (DuckDB). Roda no banco final (bdr_v2 no MotherDuck ou
-- arquivo), que é SOMENTE LEITURA: só TEMP TABLE e VALUES aqui. Servida pela API em GET /api/analises/q7_vies (cada
-- COPY ... TO 'x.csv' vira a tabela x da resposta); lida pelas seções 6 e 7 da página inicial (web/src/lib/inicio.ts).
-- A visão por município (mapa, Comparar › Viés) continua em vies.sql.
--
-- Regras (as mesmas de vies.sql):
--   * nota do partido: vies_partido, -100 (esquerda) a +100 (direita), na eleição do ano; se houver mais de uma versão
--     do algoritmo, a mais recente
--   * votos de 1º turno, eleição ordinária, só titulares, nos anos gerais (2018, 2022 e 2026), nos seis estados somados:
--     deputado federal, senador e governador por partido (nominais + legenda, votos_partido_municipio); presidente pelos
--     votos de cada candidato (votos_candidatura_municipio), que contam para o partido dele
--   * a página classifica cada partido numa das cinco faixas pela nota e faz as médias ponderadas pelos votos

CREATE OR REPLACE TEMP TABLE nota_q7 AS
SELECT id_partido, ano_eleicao, score
FROM vies_partido
QUALIFY row_number() OVER (PARTITION BY id_partido, ano_eleicao ORDER BY versao_algoritmo DESC) = 1;

CREATE OR REPLACE TEMP TABLE eleicao_q7 AS
SELECT e.id_eleicao, e.ano, g.nome AS cargo
FROM eleicao e JOIN cargo g ON g.id_cargo = e.id_cargo
WHERE e.tipo_eleicao = 'ORDINARIA' AND g.eh_titular AND e.ano % 4 = 2 AND e.ano >= 2018
  AND g.nome IN ('Presidente', 'Governador', 'Senador', 'Deputado federal');

CREATE OR REPLACE TEMP TABLE votos_q7 AS
SELECT el.ano, el.cargo, v.id_partido, sum(coalesce(v.votos_nominais, 0) + coalesce(v.votos_legenda, 0)) AS votos
FROM votos_partido_municipio v
JOIN eleicao_q7 el ON el.id_eleicao = v.id_eleicao
WHERE v.turno = 1 AND el.cargo <> 'Presidente'
GROUP BY ALL
UNION ALL
SELECT el.ano, el.cargo, c.id_partido, sum(vc.votos)
FROM votos_candidatura_municipio vc
JOIN candidatura c   ON c.id_candidatura = vc.id_candidatura
JOIN eleicao_q7 el   ON el.id_eleicao = c.id_eleicao
WHERE vc.turno = 1 AND el.cargo = 'Presidente'
GROUP BY ALL;

-------------------------------------------------------------------------------
-- partidos: ano x cargo x partido, os votos nos seis estados e a nota (vazia se o partido não tem nota no ano)
-------------------------------------------------------------------------------
COPY (
    SELECT v.ano, v.cargo, p.sigla AS partido, s.score, sum(v.votos) AS votos
    FROM votos_q7 v
    JOIN partido p     ON p.id_partido = v.id_partido
    LEFT JOIN nota_q7 s ON s.id_partido = v.id_partido AND s.ano_eleicao = v.ano
    GROUP BY ALL
    HAVING sum(v.votos) > 0
    ORDER BY v.ano, v.cargo, votos DESC
) TO 'q7/partidos.csv' (HEADER);
