-- Massa de teste pequena e conhecida. Os valores são fictícios e servem para os testes automáticos.
INSERT INTO municipio (id_municipio, cod_tse, cod_ibge, nome, uf, regiao) VALUES
  (1, '11111', '3100001', 'Alvorada', 'MG', 'Sudeste'), (2, '22222', '2600002', 'Bela Vista', 'PE', 'Nordeste'), (3, '33333', '3300003', 'Campo Alegre', 'RJ', 'Sudeste'),
  (4, '44444', NULL, 'Serra Azul', 'MG', 'Sudeste');
INSERT INTO partido (id_partido, numero, sigla, nome) VALUES
  (1, 40, 'PSB', 'Partido Socialista Brasileiro'), (2, 55, 'PSD', 'Partido Social Democrático'), (3, 13, 'PT', 'Partido dos Trabalhadores'), (4, 22, 'PL', 'Partido Liberal');
INSERT INTO eleicao (id_eleicao, cd_eleicao_tse, ano, id_cargo, tipo_eleicao, turno, data) VALUES
  (1, '2016_13', 2016, 13, 'ORDINARIA', 1, '2016-10-02'), (2, '2016_11', 2016, 11, 'ORDINARIA', 1, '2016-10-02'),
  (3, '2018_6',  2018, 6,  'ORDINARIA', 1, '2018-10-07'), (4, '2020_13', 2020, 13, 'ORDINARIA', 1, '2020-11-15'),
  (5, '2020_11', 2020, 11, 'ORDINARIA', 1, '2020-11-15'), (6, '2022_6',  2022, 6,  'ORDINARIA', 1, '2022-10-02'),
  (7, '2022_7',  2022, 7,  'ORDINARIA', 1, '2022-10-02'), (8, '2024_13', 2024, 13, 'ORDINARIA', 1, '2024-10-06'),
  (9, '2020_S',  2020, 11, 'SUPLEMENTAR', 1, '2021-03-07');
INSERT INTO candidato (id_candidato, titulo_eleitoral, nome_civil, dt_nascimento, genero, ocupacao) VALUES
  (1, '000111222333', 'MARIA DA SILVA SANTOS', '1980-05-10', 'FEMININO',  'PROFESSOR'),
  (2, '000444555666', 'JOÃO PEREIRA LIMA',     '1971-02-20', 'MASCULINO', 'COMERCIANTE'),
  (3, '000777888999', 'ANA COSTA RIBEIRO',     '1975-09-30', 'FEMININO',  'ADVOGADO'),
  (4, '000123123123', 'MARIANA SILVA ALVES',   '1990-01-15', 'FEMININO',  'ESTUDANTE');
-- rótulos: 1 ELEITO, 3 ELEITO POR MÉDIA, 5 NÃO ELEITO, 6 SUPLENTE  (ver tabela rotulo_resultado)
INSERT INTO candidatura (id_candidatura, ano, ue, sequencial, id_eleicao, id_candidato, id_partido, id_municipio, uf, nome_urna, numero_urna, idade_eleicao, id_rotulo_final, disputou) VALUES
  (1, 2016, '11111', 'S1', 1, 1, 1, 1, 'MG', 'MARIA PROFESSORA', '40123', 36, 1, true),
  (2, 2020, '11111', 'S2', 4, 1, 1, 1, 'MG', 'MARIA PROFESSORA', '40123', 40, 1, true),
  (3, 2022, 'MG',    'S3', 7, 1, 2, NULL, 'MG', 'MARIA DA SILVA',   '55123', 42, 5, true),
  (4, 2016, '22222', 'S4', 2, 2, 3, 2, 'PE', 'JOÃO DO COMERCIO', '13', 45, 1, true),
  (5, 2020, '22222', 'S5', 5, 2, 3, 2, 'PE', 'JOÃO DO COMERCIO', '13', 49, 1, true),
  (6, 2018, 'RJ',    'S6', 3, 3, 4, NULL, 'RJ', 'ANA ADVOGADA',  '2255', 43, 3, true),
  (7, 2022, 'RJ',    'S7', 6, 3, 4, NULL, 'RJ', 'ANA ADVOGADA',  '2255', 47, 1, true),
  (8, 2024, '33333', 'S8', 8, 4, 2, 3, 'RJ', 'MARIANA',          '55777', 34, 6, true),
  (9, 2020, '22222', 'S9', 9, 2, 3, 2, 'PE', 'JOÃO DO COMERCIO', '13', 49, 1, true),
  (10, 2022, 'MG', 'S10', 7, NULL, 4, NULL, 'MG', 'ZÉ DA SERRA', '22100', 50, 6, true);   -- rival de Maria (mapa do candidato)
-- grau de instrução (pergunta 4): os níveis da escala comum e a instrução de algumas candidaturas. Antes das tabelas que
-- apontam para candidatura: o DuckDB não deixa atualizar uma linha já referenciada por chave estrangeira
INSERT INTO nivel_instrucao (id_nivel_instrucao, descricao_tse, nivel) VALUES (8, 'ENSINO MÉDIO COMPLETO', 3), (16, 'NÃO INFORMADO', NULL), (17, 'SUPERIOR COMPLETO', 4);
UPDATE candidatura SET id_nivel_instrucao = 17 WHERE id_candidatura IN (2, 3, 7);
UPDATE candidatura SET id_nivel_instrucao = 8 WHERE id_candidatura IN (5, 9, 10);
UPDATE candidatura SET id_nivel_instrucao = 16 WHERE id_candidatura = 8;
INSERT INTO resultado_candidatura (id_resultado, id_candidatura, turno, resultado, votos) VALUES
  (1, 1, 1, 'ELEITO', 1200), (2, 2, 1, 'ELEITO', 1500), (3, 3, 1, 'NÃO ELEITO', 30000), (4, 4, 1, 'ELEITO', 9000),
  (5, 5, 1, 'ELEITO', 11000), (6, 6, 1, 'ELEITO POR MÉDIA', 80000), (7, 7, 1, 'ELEITO', 120000), (8, 8, 1, 'SUPLENTE', 800), (9, 9, 1, 'ELEITO', 500),
  (10, 10, 1, 'SUPLENTE', 5000);
INSERT INTO fonte_recurso (id_fonte_recurso, nome_fonte, tipo) VALUES (1, 'Fundo Especial de Financiamento de Campanha (FEFC)', 'publico'), (2, 'Recursos de pessoas físicas', 'privado');
INSERT INTO categoria_despesa (id_categoria_despesa, origem_despesa, grupo_classificacao, publicidade, transferencia) VALUES
  (1, 'Publicidade por materiais impressos', 'propaganda_fisica', true, false), (2, 'Publicidade por mídia digital', 'propaganda_digital', true, false),
  (3, 'Serviços advocatícios', 'outros', false, false), (4, 'Doações financeiras a outros candidatos', 'transferencia', false, true);
INSERT INTO despesa_campanha (id_despesa, id_candidatura, id_categoria_despesa, descricao_despesa, valor_despesa, tipo_prestacao_contas) VALUES
  (1, 2, 1, 'Impressão de santinhos e adesivos para a campanha', 3000, 'FINAL'),
  (2, 2, 2, 'Impulsionamento de conteúdo nas redes sociais', 1500, 'FINAL'),
  (3, 2, 3, 'Serviços advocatícios e contábeis', 1000, 'FINAL'),
  (4, 2, 4, 'Doação para outro candidato', 700, 'FINAL'),
  (5, 2, 1, 'Impressão de santinhos', 500, 'PARCIAL'),
  (6, 5, 2, 'Impulsionamento de conteúdo', 4000, 'FINAL'),
  (7, 5, 1, 'Impressão de santinhos e adesivos', 1000, 'FINAL');
INSERT INTO receita_campanha (id_receita, id_candidatura, id_fonte_recurso, origem_receita, valor_receita, repasse_entre_candidatos, tipo_prestacao_contas) VALUES
  (1, 2, 1, 'Recursos de partido político', 4000, false, 'FINAL'), (2, 2, 2, 'Recursos de pessoas físicas', 1000, false, 'FINAL'),
  (5, 2, 2, 'Recursos próprios', 500, false, 'FINAL'), (3, 2, 2, 'Recursos de outros candidatos', 300, true, 'FINAL'),
  (4, 5, 2, 'Recursos de pessoas físicas', 5000, false, 'FINAL');
-- bens declarados (pergunta 2): Maria declarou dois bens em 2022 e um em 2016; o rival dela (10) não declarou nenhum
INSERT INTO bem_candidato (id_bem, id_candidatura, ordem, tipo_bem, valor_bem) VALUES
  (1, 3, 1, 'Casa', 300000), (2, 3, 2, 'Veículo automotor terrestre', 50000), (3, 1, 1, 'Casa', 200000);
-- votos de partido (para os painéis agregados da pergunta 5): 2020 vereador e 2022 deputado
INSERT INTO votos_partido_municipio (id_votos, id_eleicao, id_partido, id_municipio, turno, votos_nominais, votos_legenda) VALUES
  (1, 4, 1, 1, 1, 400, 120), (2, 4, 2, 1, 1, 900, 60), (3, 4, 3, 2, 1, 1000, 50), (4, 7, 1, 1, 1, 700, 70), (5, 7, 4, 3, 1, 600, 0);
-- votos por município (mapa do candidato): Maria (3) só em Alvorada; o rival (10) nos dois municípios de MG
INSERT INTO votos_candidatura_municipio (id_votos_candidatura, id_candidatura, id_municipio, turno, votos) VALUES
  (1, 3, 1, 1, 30000), (2, 10, 1, 1, 3000), (3, 10, 4, 1, 2000);
-- população por grau de instrução no Censo 2022 (pergunta 4)
INSERT INTO populacao_instrucao (id_municipio, ano_referencia, nivel, grupo_idade, sexo, populacao) VALUES
  (1, 2022, 1, '18 a 19', 'FEMININO', 35), (1, 2022, 1, '20 a 24', 'MASCULINO', 25), (1, 2022, 4, '20 a 24', 'FEMININO', 40),
  (4, 2022, 4, '20 a 24', 'FEMININO', 99),   -- sem cod_ibge: fora do mapa
  (1, 2010, 4, '20 a 24', 'FEMININO', 7);    -- outro Censo
-- viés por partido (Legislativo): PL e PSD em 2018 e 2022; o PT só em 2022, por fonte editorial e sem erro padrão
INSERT INTO vies_partido (id_vies, id_partido, ano_eleicao, legislatura, score, erro_padrao, fonte, onda_referencia, versao_algoritmo) VALUES
  (1, 4, 2018, 55, 41.20, 3.90, 'bls', 2017, 'bls9_cascata_v1'), (2, 4, 2022, 56, 49.34, 3.80, 'bls', 2021, 'bls9_cascata_v1'),
  (3, 2, 2018, 55, 39.91, 3.67, 'bls', 2017, 'bls9_cascata_v1'), (4, 2, 2022, 56, 29.59, 3.68, 'bls', 2021, 'bls9_cascata_v1'),
  (5, 3, 2022, 56, -69.11, NULL, 'editorial', 2021, 'bls9_cascata_v1');
-- vagas (Legislativo)
INSERT INTO vagas (id_vagas, ano, id_cargo, uf, id_municipio, qt_vagas) VALUES
  (1, 2018, 6, 'RJ', NULL, 46), (2, 2022, 6, 'RJ', NULL, 46), (3, 2022, 7, 'MG', NULL, 77);
-- perguntas 6 e 7 (viés e idade): o PSD também tem score em 2020 (o PSB não: os votos dele ficam sem score)
INSERT INTO vies_partido (id_vies, id_partido, ano_eleicao, legislatura, score, erro_padrao, fonte, onda_referencia, versao_algoritmo) VALUES
  (6, 2, 2020, 56, 30.00, 3.70, 'bls', 2021, 'bls9_cascata_v1');
INSERT INTO faixa_etaria (id_faixa, faixa_original, idade_min, idade_max, ponto_medio, jovem) VALUES
  (1, '100 anos ou mais', 100, NULL, NULL, false), (2, '16 anos', 16, 16, 16.0, true), (8, '25 a 29 anos', 25, 29, 27.0, true),
  (15, '60 a 64 anos', 60, 64, 62.0, false), (23, 'Inválida', NULL, NULL, NULL, false);
-- eleitorado de Alvorada em 2022: 610 com faixa válida (a inválida e Serra Azul, sem cod_ibge, ficam de fora)
INSERT INTO perfil_eleitorado (id_perfil, id_municipio, id_faixa, ano, genero, grau_instrucao, eleitores) VALUES
  (1, 1, 2, 2022, 'FEMININO', 'ENSINO MÉDIO INCOMPLETO', 100), (2, 1, 8, 2022, 'MASCULINO', 'SUPERIOR COMPLETO', 200),
  (3, 1, 15, 2022, 'FEMININO', 'ENSINO MÉDIO COMPLETO', 200), (4, 1, 15, 2022, 'MASCULINO', 'ENSINO MÉDIO COMPLETO', 100),
  (5, 1, 1, 2022, 'FEMININO', 'LÊ E ESCREVE', 10), (6, 1, 23, 2022, 'MASCULINO', 'NÃO INFORMADO', 50),
  (7, 4, 2, 2022, 'FEMININO', 'ENSINO MÉDIO INCOMPLETO', 999);
-- população de Alvorada por idade no Censo 2022: as crianças e o Censo 2010 ficam de fora
INSERT INTO populacao_idade (id_municipio, ano_referencia, idade, populacao) VALUES
  (1, 2022, 10, 50), (1, 2022, 16, 20), (1, 2022, 29, 30), (1, 2022, 70, 50), (1, 2010, 30, 77);
-- presidente em 2026 (pergunta 7): não está em votos_partido_municipio; os votos do candidato contam para o partido dele (PL)
INSERT INTO eleicao (id_eleicao, cd_eleicao_tse, ano, id_cargo, tipo_eleicao, turno, data) VALUES (10, '2026_1', 2026, 1, 'ORDINARIA', 1, '2026-10-04');
INSERT INTO vies_partido (id_vies, id_partido, ano_eleicao, legislatura, score, erro_padrao, fonte, onda_referencia, versao_algoritmo) VALUES
  (7, 4, 2026, 57, 50.00, 3.80, 'bls', 2025, 'bls9_cascata_v1');
INSERT INTO candidatura (id_candidatura, ano, ue, sequencial, id_eleicao, id_candidato, id_partido, id_municipio, uf, nome_urna, numero_urna, idade_eleicao, id_rotulo_final, disputou) VALUES
  (11, 2026, 'BR', 'S11', 10, NULL, 4, NULL, NULL, 'CANDIDATO PRESIDENTE', '22', 67, 5, true);
INSERT INTO votos_candidatura_municipio (id_votos_candidatura, id_candidatura, id_municipio, turno, votos) VALUES (4, 11, 3, 1, 1000), (5, 11, 3, 2, 999);
-- pergunta 3 (abstenção por porte): governador em 2018 e 2022, prefeito em 2024. Porte pelo eleitorado de 2022:
-- Alvorada até 10 mil, Bela Vista 50 a 200 mil, Campo Alegre 200 mil ou mais. A linha de deputado federal de 2022 e a
-- de 2º turno não entram (uma linha por município e ano)
INSERT INTO eleicao (id_eleicao, cd_eleicao_tse, ano, id_cargo, tipo_eleicao, turno, data) VALUES
  (30, '2022_3', 2022, 3, 'ORDINARIA', 1, '2022-10-02'), (31, '2024_11', 2024, 11, 'ORDINARIA', 1, '2024-10-06'),
  (32, '2018_3', 2018, 3, 'ORDINARIA', 1, '2018-10-07');
INSERT INTO participacao_eleitoral (id_participacao, id_eleicao, id_municipio, turno, eleitorado_apto, comparecimento, abstencoes, votos_brancos, votos_nulos, taxa_abstencao) VALUES
  (301, 30, 1, 1, 8000, 6000, 2000, 0, 0, 0.25), (302, 30, 2, 1, 60000, 48000, 12000, 0, 0, 0.20),
  (303, 30, 3, 1, 300000, 246000, 54000, 0, 0, 0.18), (304, 30, 3, 2, 300000, 150000, 150000, 0, 0, 0.50),
  (305, 6, 1, 1, 8000, 80, 7920, 0, 0, 0.99),
  (306, 31, 1, 1, 8100, 6885, 1215, 0, 0, 0.15), (307, 31, 2, 1, 61000, 47580, 13420, 0, 0, 0.22),
  (308, 32, 1, 1, 7000, 4900, 2100, 0, 0, 0.30);
INSERT INTO indicador_municipal (id_municipio, ano_referencia, indicador, valor, fonte) VALUES
  (1, 2022, 'taxa_crescimento_geometrico_2010_2022', -1.5, 'IBGE');
-- pergunta 5 na página inicial (q5_legenda): deputado federal em 2022 (eleição 6). Em MG, o PT tem mais legenda que
-- nominais (sinalizado); no RJ, só voto de legenda e nenhum nominal: a UF sai da conta e vai para as exclusões
INSERT INTO votos_partido_municipio (id_votos, id_eleicao, id_partido, id_municipio, turno, votos_nominais, votos_legenda) VALUES
  (50, 6, 2, 1, 1, 800, 100), (51, 6, 3, 1, 1, 300, 400), (52, 6, 4, 3, 1, 0, 50);
-- pergunta 6 (idade × viés): o eleitorado de Campo Alegre (RJ) em 2022, 100 de 400 com 60 anos ou mais; com Alvorada
-- (MG, 310 de 610), são os dois municípios com viés de deputado federal em 2022
INSERT INTO perfil_eleitorado (id_perfil, id_municipio, id_faixa, ano, genero, grau_instrucao, eleitores) VALUES
  (8, 3, 15, 2022, 'FEMININO', 'ENSINO MÉDIO COMPLETO', 100), (9, 3, 8, 2022, 'MASCULINO', 'SUPERIOR COMPLETO', 300);
