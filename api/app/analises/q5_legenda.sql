-- Pergunta 5 na página inicial — quem vota só no partido (DuckDB). Roda no banco final (bdr_v2 no MotherDuck ou arquivo),
-- que é SOMENTE LEITURA: só TEMP TABLE e VALUES aqui. Servida pela API em GET /api/analises/q5_legenda (cada
-- COPY ... TO 'x.csv' vira a tabela x da resposta); lida pela seção 5 da página inicial (web/src/lib/inicio.ts). A visão
-- completa (mapa, camada Legenda) continua em q5.sql e cadeiras.sql.
--
-- Regras:
--   * votos_partido_municipio, 1º turno, eleição ordinária, 2018 a 2026: deputado federal nos anos gerais (o recorte da
--     manchete, das barras e do cartão) e vereador nos municipais (só na linha do tempo)
--   * proporção = votos de legenda ÷ (legenda + nominais), feita na página depois de somar
--   * partido pelo NÚMERO dentro do ano, com as siglas renomeadas unificadas (a mesma regra de q5.sql)
--   * exclusão automática: UF × ano × cargo sem nenhum voto nominal na base fica fora de todas as contas e vai para a
--     tabela `exclusoes` (em 2026, o Amapá: votos de legenda e zero nominais)
--   * sinalização, sem exclusão: partido × UF × ano em que a legenda supera os votos nominais (`ufs_legenda_maior`)
--   * grupo de viés pela nota do partido no ano (vies_partido, algoritmo bls9_cascata_v1, de −100 a +100):
--     esquerda abaixo de −20, centro de −20 a +20, direita acima de +20; sem nota, sem grupo

CREATE OR REPLACE TEMP TABLE renomeado_q5l AS
SELECT * FROM (VALUES ('PRB', 'REPUBLICANOS'), ('PR', 'PL'), ('PPS', 'CIDADANIA'), ('PATRI', 'PATRIOTA'),
                      ('PTC', 'AGIR'), ('PMN', 'MOBILIZA'), ('PODE', 'PODEMOS'), ('PC do B', 'PCdoB'), ('PCDOB', 'PCdoB')) t(sigla, partido);

-- votos por ano, cargo, UF e partido (número), só os dois cargos da seção
CREATE OR REPLACE TEMP TABLE votos_q5l AS
SELECT e.ano, g.nome AS cargo, m.uf, p.numero, v.id_partido,
       sum(coalesce(v.votos_legenda, 0))  AS votos_legenda,
       sum(coalesce(v.votos_nominais, 0)) AS votos_nominais
FROM votos_partido_municipio v
JOIN eleicao e   ON e.id_eleicao = v.id_eleicao
JOIN cargo g     ON g.id_cargo = e.id_cargo
JOIN municipio m ON m.id_municipio = v.id_municipio
JOIN partido p   ON p.id_partido = v.id_partido
WHERE v.turno = 1 AND e.tipo_eleicao = 'ORDINARIA' AND e.ano BETWEEN 2018 AND 2026
  AND ((g.nome = 'Deputado federal' AND e.ano % 4 = 2) OR (g.nome = 'Vereador' AND e.ano % 4 = 0))
GROUP BY ALL;

-- UF × ano × cargo sem voto nominal: fora das contas
CREATE OR REPLACE TEMP TABLE excluida_q5l AS
SELECT ano, cargo, uf, sum(votos_legenda) AS votos_legenda
FROM votos_q5l
GROUP BY ano, cargo, uf
HAVING sum(votos_nominais) = 0;

CREATE OR REPLACE TEMP TABLE valido_q5l AS
SELECT v.*
FROM votos_q5l v
ANTI JOIN excluida_q5l x ON x.ano = v.ano AND x.cargo = v.cargo AND x.uf = v.uf;

-- um partido por número e ano: nome unificado e nota de viés (se houver mais de uma sigla no número, a maior nota)
CREATE OR REPLACE TEMP TABLE partido_q5l AS
SELECT v.ano, v.cargo, v.numero,
       max(coalesce(r.partido, p.sigla)) AS partido,
       sum(v.votos_legenda)  AS votos_legenda,
       sum(v.votos_nominais) AS votos_nominais,
       max(s.score)          AS score
FROM valido_q5l v
JOIN partido p ON p.id_partido = v.id_partido
LEFT JOIN renomeado_q5l r ON r.sigla = p.sigla
LEFT JOIN vies_partido s ON s.id_partido = v.id_partido AND s.ano_eleicao = v.ano AND s.versao_algoritmo = 'bls9_cascata_v1'
GROUP BY v.ano, v.cargo, v.numero;

-------------------------------------------------------------------------------
-- 1. serie: ano x cargo, os votos de legenda e nominais somados nos seis estados (sem as UFs excluídas)
-------------------------------------------------------------------------------
COPY (
    SELECT ano, cargo, sum(votos_legenda) AS votos_legenda, sum(votos_nominais) AS votos_nominais
    FROM valido_q5l
    GROUP BY ano, cargo
    ORDER BY ano, cargo
) TO 'q5l/serie.csv' (HEADER);

-------------------------------------------------------------------------------
-- 2. partidos: ano x partido (deputado federal), com a nota, o grupo de viés e as UFs em que a legenda supera os nominais
-------------------------------------------------------------------------------
COPY (
    WITH sinal AS (
        SELECT ano, cargo, numero, string_agg(uf, ',' ORDER BY uf) AS ufs_legenda_maior
        FROM (SELECT ano, cargo, numero, uf FROM valido_q5l GROUP BY ALL HAVING sum(votos_legenda) > sum(votos_nominais))
        GROUP BY ALL
    )
    SELECT p.ano, p.cargo, p.numero, p.partido, p.votos_legenda, p.votos_nominais,
           round(p.score, 2) AS score,
           CASE WHEN p.score IS NULL THEN NULL WHEN p.score < -20 THEN 'esquerda' WHEN p.score <= 20 THEN 'centro' ELSE 'direita' END AS grupo,
           s.ufs_legenda_maior
    FROM partido_q5l p
    LEFT JOIN sinal s USING (ano, cargo, numero)
    WHERE p.cargo = 'Deputado federal' AND p.votos_legenda + p.votos_nominais > 0
    ORDER BY p.ano, p.votos_legenda DESC
) TO 'q5l/partidos.csv' (HEADER);

-------------------------------------------------------------------------------
-- 3. grupos: ano x grupo de viés (deputado federal), legenda e nominais somados
-------------------------------------------------------------------------------
COPY (
    SELECT ano, cargo,
           CASE WHEN score < -20 THEN 'esquerda' WHEN score <= 20 THEN 'centro' ELSE 'direita' END AS grupo,
           sum(votos_legenda) AS votos_legenda, sum(votos_nominais) AS votos_nominais
    FROM partido_q5l
    WHERE cargo = 'Deputado federal' AND score IS NOT NULL
    GROUP BY ALL
    ORDER BY ano, grupo
) TO 'q5l/grupos.csv' (HEADER);

-------------------------------------------------------------------------------
-- 4. exclusoes: UF × ano × cargo sem voto nominal na base, que ficaram fora das contas
-------------------------------------------------------------------------------
COPY (
    SELECT ano, cargo, uf, votos_legenda FROM excluida_q5l ORDER BY ano, cargo, uf
) TO 'q5l/exclusoes.csv' (HEADER);
