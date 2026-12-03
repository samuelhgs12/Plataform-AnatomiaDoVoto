import { describe, expect, it } from "vitest";
import {
  destinoDoMandato, recordeReeleicao, exclusoesDoCiclo, extremosCarreira, listaCargos, camarasXPopulacao, vezes, custoPorVaga, faltando, percentil, custoPorPorte, contrastePortes, custoPorEstado, sempreCaindo, quintosDoAno, ultimoAnoDo, anosDe, ultimoAnoCompleto, preencher, custosRecentes, deCada100, degrauDe, escadaPatrimonio, vitoriasPorPosicao, fmtScore, fundosPorGrupo, idadeDoEleitorado, idadeXVotados,
  instrucaoComparada, ladoProporcional, legendaPorAno, lerRelacao, maioresRestos, ORDEM_SECOES, indicadorXAbstencao, serieLegendaP5, barrasLegenda, destaqueLegenda, exclusoesPorAno, listaSinalizados, fatiasLegenda, maiorFatia, secaoAtiva, CARGO_P5, seriesPorPorte, contrastePorte, eixoAbstencao, cartaoEleitores, paresCrescimento, quaseIgual, abstencaoPorEstado, distanciaEstados, custoNoTempo, sucessoPorFaixa, estreantesPorAno,
  renovacaoDaCasa, resumoAbstencao, serieAbstencaoSeis, TECLAS, tipicosDoCargo, vezesTopoBase, viesProporcionais,
  mediaVies, faixasDoCargo, trocaDeFaixas, listaFaixas, cargosNoAno, anosCargosP7, type LinhaPartidoQ7,
  serieEleitoradoP6, tabelaCorrelacaoP6, idadeOuLugar, anosIdadeOuLugar, leituraIdadeLugar, emPontos, movimentoVies,
  type LinhaQuintoQ6, type LinhaEstadoQ6,
  propagandaDoCargo, serieDoCargo, segmentosBarra, tipicaDoCargo, lerPecas, mancheteP9, inclinacaoPropaganda, textosSerieP9,
  type LinhaTipicaPropaganda, type PecaPropaganda, type PropagandaCargo,
  type LinhaSucessoQ8, type LinhaCusto, type LinhaDecil, type LinhaPosicao, type LinhaFontes, type LinhaMedianaQ8, type LinhaDestinoQ10, type LinhaExtremoQ10, type LinhaPropaganda,
} from "../src/lib/inicio";
import type { LinhaParticipacao, LinhaIndicador } from "../src/lib/abstencao";
import type { LinhaEleitoresAdultos, LinhaExemploEleitores, LinhaPorte, SeriePorte, LinhaPartidoLeg, LinhaSerieLeg } from "../src/lib/inicio";
import type { LinhaLegenda } from "../src/lib/legenda";
import type { LinhaCadeira } from "../src/lib/legislativo";
import type { LinhaEleitorado, LinhaVies, LinhaVotados } from "../src/lib/vies";

describe("TECLAS e ORDEM_SECOES", () => {
  it("dez teclas, uma por pergunta, e toda seção aparece uma vez", () => {
    expect(TECLAS.map((t) => t.tecla).join("")).toBe("1234567890");
    expect(new Set(ORDEM_SECOES).size).toBe(ORDEM_SECOES.length);
    for (const t of TECLAS) expect(ORDEM_SECOES).toContain(t.id);
  });
});

describe("deCada100", () => {
  it("arredonda e não zera o que é pequeno", () => {
    expect(deCada100(0.219)).toBe("22");
    expect(deCada100(0.003)).toBe("menos de 1");
    expect(deCada100(0)).toBe("0");
  });
});

describe("maioresRestos", () => {
  it("soma exatamente o total", () => {
    const r = maioresRestos([1, 1, 1]);
    expect(r.reduce((s, n) => s + n, 0)).toBe(100);
    expect(r).toEqual([34, 33, 33]);
  });
  it("sem nada, tudo zero", () => expect(maioresRestos([0, 0])).toEqual([0, 0]));
});

describe("ladoProporcional", () => {
  it("a área (não o lado) é proporcional", () => {
    expect(ladoProporcional(25, 100, 100)).toBe(50);
    expect(ladoProporcional(0, 100, 100)).toBe(0);
  });
});

const p = (o: Partial<LinhaParticipacao>): LinhaParticipacao => ({ id_municipio: 1, ano: 2022, aptos: 100, comparecimento: 80, abstencoes: 20, brancos: 0, nulos: 0, ...o });

describe("serieAbstencaoSeis e resumoAbstencao", () => {
  it("soma antes de dividir e marca os anos municipais", () => {
    const s = serieAbstencaoSeis([p({ ano: 2020, aptos: 100, abstencoes: 10 }), p({ ano: 2020, id_municipio: 2, aptos: 300, abstencoes: 90 }), p({ ano: 2022 })]);
    expect(s).toEqual([
      { ano: 2020, taxa: 0.25, abstencoes: 100, aptos: 400, municipal: true },
      { ano: 2022, taxa: 0.2, abstencoes: 20, aptos: 100, municipal: false },
    ]);
    const r = resumoAbstencao(s)!;
    expect(r.primeiro.ano).toBe(2020);
    expect(r.ultimo.ano).toBe(2022);
    expect(r.maior.ano).toBe(2020);
  });
  it("sem série, null", () => expect(resumoAbstencao([])).toBeNull());
});

describe("indicadorXAbstencao", () => {
  const part = [1, 2, 3].map((id) => p({ id_municipio: id, abstencoes: 10 * id }));
  const ind: LinhaIndicador[] = [1, 2, 3].flatMap((id) => [
    { id_municipio: id, censo: 2022, indicador: "t_analf18m", valor: id * 5 },
    { id_municipio: id, censo: 2010, indicador: "t_analf18m", valor: 100 - id },
  ]);
  it("usa o Censo do ano da eleição", () => {
    expect(indicadorXAbstencao(part, ind, 2022, "t_analf18m")).toEqual({ r: expect.closeTo(1), n: 3, ano: 2022, censo: 2022 });
    expect(indicadorXAbstencao(part.map((l) => ({ ...l, ano: 2010 })), ind, 2010, "t_analf18m")?.r).toBeCloseTo(-1);
  });
  it("fora dos anos em volta de um Censo, null", () => expect(indicadorXAbstencao(part.map((l) => ({ ...l, ano: 2018 })), ind, 2018, "t_analf18m")).toBeNull());
});

describe("seriesPorPorte", () => {
  const lp = (ano: number, porte: number, abstencao: number, municipios = 10): LinhaPorte => ({ ano, porte, municipios, abstencao });
  it("uma série por porte, do menor ao maior, com os anos em ordem e o tipo de eleição", () => {
    const s = seriesPorPorte([lp(2022, 4, 0.2, 3), lp(2020, 1, 0.16, 9), lp(2022, 1, 0.23, 10), lp(2018, 1, 0.24, 10), lp(2022, 9, 0.5)]);
    expect(s.map((x) => [x.porte, x.municipios, x.destaque])).toEqual([[1, 10, true], [4, 3, true]]);
    expect(s[0].pontos).toEqual([{ ano: 2018, valor: 0.24, municipal: false }, { ano: 2020, valor: 0.16, municipal: true }, { ano: 2022, valor: 0.23, municipal: false }]);
    expect(s[0].rotulo).toBe("até 10 mil eleitores");
  });
});

describe("contrastePorte", () => {
  const serie = (porte: number, v: [number, number][]): SeriePorte => ({ porte, rotulo: "", municipios: 1, destaque: true, pontos: v.map(([ano, valor]) => ({ ano, valor, municipal: ano % 4 === 0 })) });
  const peq = serie(1, [[2018, 0.24], [2020, 0.165], [2022, 0.231], [2024, 0.164], [2026, 0.232]]);
  const gde = serie(4, [[2018, 0.18], [2020, 0.245], [2022, 0.195], [2024, 0.236], [2026, 0.2]]);
  it("as pontas na última municipal e na última geral; o X se repete em todos os anos", () => {
    const c = contrastePorte([peq, serie(2, []), gde])!;
    expect(c.desde).toBe(2018);
    expect(c.repete).toBe(true);
    expect([c.pequena.municipal.ano, c.pequena.municipal.valor, c.pequena.geral.ano, c.pequena.geral.valor]).toEqual([2024, 0.164, 2026, 0.232]);
    expect([c.grande.municipal.valor, c.grande.geral.valor]).toEqual([0.236, 0.2]);
  });
  it("um ano fora do padrão desfaz o X", () => {
    expect(contrastePorte([peq, serie(4, [[2018, 0.3], [2020, 0.245], [2022, 0.195], [2024, 0.236], [2026, 0.2]])])!.repete).toBe(false);
  });
  it("sem as duas pontas ou sem os dois tipos de eleição, null", () => {
    expect(contrastePorte([peq])).toBeNull();
    expect(contrastePorte([serie(1, [[2018, 0.2]]), serie(4, [[2018, 0.3]])])).toBeNull();
  });
});

describe("eixoAbstencao", () => {
  it("de 2 em 2 pontos, com 1 de folga, sem fechar nos valores", () => {
    expect(eixoAbstencao([0.164, 0.245, 0.2])).toEqual({ de: 0.14, ate: 0.26, marcas: [0.14, 0.16, 0.18, 0.2, 0.22, 0.24, 0.26] });
    expect(eixoAbstencao([0.01, 0.99])).toEqual(expect.objectContaining({ de: 0, ate: 1 }));
  });
  it("sem valores, null", () => expect(eixoAbstencao([])).toBeNull());
});

describe("cartaoEleitores e paresCrescimento", () => {
  const le = (ano: number, mais: number, p: number | null, c: number | null): LinhaEleitoresAdultos => ({ ano, municipios: 200, mais_eleitores: mais, abstencao_perderam: p, abstencao_cresceram: c });
  const ex: LinhaExemploEleitores = { ano: 2026, cod_ibge: "1600253", nome: "ITAUBAL", uf: "AP", aptos: 8881, adultos: 3351, razao: 2.65 };
  it("a eleição mais recente, as gerais e a última municipal, e o exemplo com nome próprio", () => {
    const c = cartaoEleitores([le(2024, 172, 0.192, 0.185), le(2026, 170, 0.26, 0.212), le(2022, 164, 0.268, 0.208), le(2018, 150, null, 0.2)], ex)!;
    expect([c.ano, c.deCada100]).toEqual([2026, "85"]);
    expect(c.gerais.map((g) => g.ano)).toEqual([2022, 2026]);
    expect(c.municipal?.ano).toBe(2024);
    expect(c.exemplo).toEqual({ nome: "Itaubal", uf: "AP", ano: 2026, aptos: 8881, adultos: 3351, razao: 2.65 });
    expect(paresCrescimento(c.gerais)).toBe("27 contra 21 em 2022, 26 contra 21 em 2026");
  });
  it("sem linhas, null; sem exemplo, o cartão vem sem ele", () => {
    expect(cartaoEleitores([], ex)).toBeNull();
    expect(cartaoEleitores([le(2026, 1, null, null)], undefined)).toEqual({ ano: 2026, deCada100: "1", gerais: [], municipal: null, exemplo: null });
  });
});

describe("quaseIgual", () => {
  it("compara os números arredondados de cada 100", () => {
    expect(quaseIgual(0.192, 0.185)).toBe(true);
    expect(quaseIgual(0.268, 0.208)).toBe(false);
  });
});

describe("P5: um recorte só (deputado federal)", () => {
  const lp = (o: Partial<LinhaPartidoLeg>): LinhaPartidoLeg => ({ ano: 2026, cargo: CARGO_P5, numero: 10, partido: "A", votos_legenda: 10, votos_nominais: 90, ufs_legenda_maior: null, ...o });
  const partidos = [
    lp({ partido: "A", votos_legenda: 50, votos_nominais: 950 }),                    // 5%
    lp({ partido: "B", votos_legenda: 120, votos_nominais: 880 }), // 12%
    lp({ partido: "C", votos_legenda: 30, votos_nominais: 970 }),  // 3%
    lp({ partido: "D", votos_legenda: 9, votos_nominais: 1 }),                       // 90%, mas com 10 votos
    lp({ partido: "B", cargo: "Deputado estadual", votos_legenda: 9000, votos_nominais: 1 }),
    lp({ partido: "N", ano: 2022, votos_legenda: 170, votos_nominais: 830 }),   // 17% em 2022
    lp({ partido: "N", votos_legenda: 29, votos_nominais: 971 }),              // 2,9% em 2026
    lp({ partido: "S", ano: 2022, votos_legenda: 600, votos_nominais: 400, ufs_legenda_maior: "PE" }), // sinalizado
    lp({ partido: "S", votos_legenda: 10, votos_nominais: 990 }),
    lp({ partido: "B", ano: 2022, votos_legenda: 100, votos_nominais: 900 }),
  ];
  it("barras ordenadas pela proporção, só os partidos com pelo menos 1% dos votos, e a média de todos", () => {
    const r = barrasLegenda(partidos, 2026)!;
    expect(r.itens.map((b) => b.partido)).toEqual(["B", "A", "C", "N", "S"]);
    expect(barrasLegenda(partidos, 2026, 0.01, 3)!.itens.map((b) => b.partido)).toEqual(["B", "A", "C"]);   // só os 3 primeiros
    expect(barrasLegenda(partidos, 2026, 0.01, 3)!.media).toBeCloseTo(r.media);                              // a média é de todos
    expect(r.media).toBeCloseTo((50 + 120 + 30 + 9 + 29 + 10) / (1000 * 5 + 10));
  });
  it("as barras ignoram o deputado estadual: o recorte é o mesmo da manchete e do cartão", () => {
    expect(barrasLegenda(partidos, 2026)!.itens.find((b) => b.partido === "B")!.proporcao).toBeCloseTo(0.12);
  });
  it("o cartão: maior proporção na penúltima geral, que caiu na última e não estava sinalizado", () => {
    const d = destaqueLegenda(partidos)!;
    expect(d.partido).toBe("N");   // S tinha 60%, mas estava sinalizado em PE
    expect([d.ref.ano, d.ref.proporcao, d.depois.ano]).toEqual([2022, 0.17, 2026]);
    expect(d.depois.proporcao).toBeCloseTo(0.029);
    expect(d.serie.map((p) => p.ano)).toEqual([2022, 2026]);
    expect(destaqueLegenda(partidos.filter((l) => l.ano === 2026))).toBeNull();
  });
  it("as barras: a fatia de cada partido no total de votos de legenda do ano, as maiores primeiro, e quanto somam", () => {
    const r = fatiasLegenda(partidos, 2026, 3)!;
    const total = 50 + 120 + 30 + 9 + 29 + 10;   // todos os partidos de deputado federal, até os com poucos votos
    expect(r.totalLegenda).toBe(total);
    expect(r.itens.map((b) => b.partido)).toEqual(["B", "A", "C"]);
    expect(r.itens[0].fatia).toBeCloseTo(120 / total);
    expect(r.itens[0].proporcao).toBeCloseTo(0.12);   // a parte dos votos do próprio partido continua junto
    expect(r.soma).toBeCloseTo(200 / total);
    expect(fatiasLegenda(partidos, 2018)).toBeNull();
  });
  it("a escala das pílulas é a mesma em todos os anos", () => {
    expect(maiorFatia([fatiasLegenda(partidos, 2026)!, fatiasLegenda(partidos, 2022)!])).toBeCloseTo(600 / 870);
  });
});

describe("serieLegendaP5", () => {
  it("deputado federal nos anos gerais e vereador nos municipais", () => {
    const s: LinhaSerieLeg[] = [{ ano: 2022, cargo: CARGO_P5, votos_legenda: 3, votos_nominais: 97 }, { ano: 2018, cargo: CARGO_P5, votos_legenda: 6, votos_nominais: 94 },
      { ano: 2020, cargo: "Vereador", votos_legenda: 5, votos_nominais: 95 }, { ano: 2022, cargo: "Deputado estadual", votos_legenda: 50, votos_nominais: 50 }];
    const r = serieLegendaP5(s);
    expect(r.deputados).toEqual([{ ano: 2018, valor: 0.06, municipal: false }, { ano: 2022, valor: 0.03, municipal: false }]);
    expect(r.vereadores).toEqual([{ ano: 2020, valor: 0.05, municipal: true }]);
  });
});

describe("exclusoesPorAno e listaSinalizados", () => {
  it("a nota de exclusão aparece quando a API devolve exclusões, e some sem elas", () => {
    const nomes = { AP: "Amapá", RR: "Roraima" };
    expect(exclusoesPorAno([{ ano: 2026, cargo: CARGO_P5, uf: "AP", votos_legenda: 11730 }], nomes)).toEqual([{ ano: 2026, lista: "Amapá" }]);
    expect(exclusoesPorAno([{ ano: 2026, cargo: CARGO_P5, uf: "RR", votos_legenda: 1 }, { ano: 2026, cargo: "Vereador", uf: "AP", votos_legenda: 1 }], nomes))
      .toEqual([{ ano: 2026, lista: "Amapá e Roraima" }]);
    expect(exclusoesPorAno([], nomes)).toEqual([]);
  });
  it("os sinalizados por UF", () => {
    const b = (partido: string, ufs: string[]) => ({ partido, proporcao: 0, legenda: 0, votos: 0, ufs });
    expect(listaSinalizados([b("PDT", ["PE"]), b("PP", ["RR"]), b("PCdoB", ["RR"]), b("PT", [])])).toBe("PE (PDT) e RR (PP e PCdoB)");
    expect(listaSinalizados([b("PT", [])])).toBe("");
  });
});

describe("P6: idade do eleitorado × viés dos municípios", () => {
  const q = (ano: number, quinto: number, vies: number): LinhaQuintoQ6 => ({ ano, quinto, municipios: 10, idosos_min: quinto / 10, idosos_max: quinto / 10 + 0.05, vies });
  const e = (ano: number, uf: string, vies: number): LinhaEstadoQ6 => ({ ano, uf, municipios: 5, vies });
  const quintos = [
    ...[16, 17, 18, 20, 21].map((v, i) => q(2018, i + 1, v)),
    ...[17, 16.5, 18.8, 20.1, 20.1].map((v, i) => q(2026, i + 1, v)),
  ];
  const estados = [e(2018, "RJ", 35), e(2018, "PE", 12), e(2026, "RR", 41.9), e(2026, "AP", 8.6), e(2026, "MG", 19.6), e(2022, "MG", 18)];

  it("a série do eleitorado: a parte de jovens e de idosos, em ordem de ano", () => {
    expect(serieEleitoradoP6([
      { ano: 2026, eleitores: 200, jovens: 40, idosos: 52 }, { ano: 2018, eleitores: 100, jovens: 24, idosos: 21 }, { ano: 2020, eleitores: 0, jovens: 0, idosos: 0 },
    ])).toEqual([{ ano: 2018, jovens: 0.24, idosos: 0.21 }, { ano: 2026, jovens: 0.2, idosos: 0.26 }]);
  });

  it("os dois gráficos usam a mesma escala de −100 a +100: o mesmo viés cai na mesma posição", () => {
    const p = idadeOuLugar([q(2026, 1, 20), q(2026, 2, -60)], [e(2026, "MG", 20), e(2026, "PE", 100)], 2026)!;
    expect(p.idade[0].posicao).toBe(p.lugar[0].posicao);
    expect(p.idade[0].posicao).toBeCloseTo(0.6);
    expect(p.idade[1].posicao).toBeCloseTo(0.2);
    expect(p.lugar[1].posicao).toBe(1);
    expect(p.amplitude.idade.de).toBeCloseTo(0.2);
    expect(p.amplitude.lugar.ate).toBe(1);
  });

  it("quintos do mais jovem ao mais velho, estados do mais à esquerda ao mais à direita, e a distância de cada lado", () => {
    const p = idadeOuLugar(quintos, estados, 2026)!;
    expect(p.idade.map((x) => x.quinto)).toEqual([1, 2, 3, 4, 5]);
    expect(p.idade[0].de).toBe(0.1);
    expect(p.idade[0].ate).toBeCloseTo(0.15);
    expect(p.lugar.map((x) => x.uf)).toEqual(["AP", "MG", "RR"]);
    expect(p.amplitude.idade).toMatchObject({ menor: 16.5, maior: 20.1, pontos: 4 });
    expect(p.amplitude.lugar).toMatchObject({ menor: 8.6, maior: 41.9, pontos: 33 });
  });

  it("o controle de ano troca os dois gráficos e a frase juntos", () => {
    const antes = idadeOuLugar(quintos, estados, 2018)!, depois = idadeOuLugar(quintos, estados, 2026)!;
    expect(antes.idade.map((x) => x.vies)).toEqual([16, 17, 18, 20, 21]);
    expect(antes.lugar.map((x) => x.uf)).toEqual(["PE", "RJ"]);
    expect([antes.amplitude.idade.pontos, antes.amplitude.lugar.pontos]).toEqual([5, 23]);
    expect([depois.amplitude.idade.pontos, depois.amplitude.lugar.pontos]).toEqual([4, 33]);
    // só entram nas pílulas os anos com os dois gráficos (2022 tem um estado e nenhum quinto)
    expect(anosIdadeOuLugar(quintos, estados)).toEqual([2018, 2026]);
    expect(idadeOuLugar(quintos, estados, 2022)).toBeNull();
  });

  it("a leitura: o lugar pesa mais quando os estados se afastam pelo menos o dobro dos quintos", () => {
    expect(leituraIdadeLugar(idadeOuLugar(quintos, estados, 2026)!.amplitude)).toBe("padrao");
    const perto = idadeOuLugar([q(2026, 1, 10), q(2026, 2, 20)], [e(2026, "MG", 10), e(2026, "RJ", 25)], 2026)!;
    expect(leituraIdadeLugar(perto.amplitude)).toBe("parecido");
  });

  it("a tabela de correlação da /sobre: os seis estados primeiro, uma coluna por ano", () => {
    const t = tabelaCorrelacaoP6([
      { ano: 2026, uf: "RR", municipios: 15, r: 0.77 }, { ano: 2026, uf: null, municipios: 1239, r: 0.09 },
      { ano: 2018, uf: null, municipios: 1230, r: 0.11 }, { ano: 2026, uf: "AP", municipios: 16, r: null },
    ]);
    expect(t.anos).toEqual([2018, 2026]);
    expect(t.linhas).toEqual([
      { uf: null, municipios: 1239, r: [0.11, 0.09] }, { uf: "AP", municipios: 16, r: [null, null] }, { uf: "RR", municipios: 15, r: [null, 0.77] },
    ]);
  });

  it("emPontos e o movimento do viés em palavras das faixas", () => {
    expect([emPontos(4), emPontos(1)]).toEqual(["4 pontos", "1 ponto"]);
    expect(movimentoVies(21.3, 14.2)).toEqual({ sentido: "esquerda", movimento: "da centro-direita para o centro" });
    expect(movimentoVies(14, 10)).toEqual({ sentido: "esquerda", movimento: "mais para a esquerda, dentro do centro" });
    expect(movimentoVies(25, 30).sentido).toBe("direita");
    expect(movimentoVies(10, 10.2)).toEqual({ sentido: "parado", movimento: "quase igual, dentro do centro" });
  });
});

describe("P7: as faixas e os cargos (q7_vies)", () => {
  const l = (ano: number, cargo: string, partido: string, score: number | null, votos: number): LinhaPartidoQ7 => ({ ano, cargo, partido, score, votos });
  const df = "Deputado federal";
  const linhas = [
    l(2018, df, "A", -70, 15), l(2018, df, "B", 0, 20), l(2018, df, "C", 40, 40), l(2018, df, "D", 80, 20), l(2018, df, "X", null, 5),
    l(2026, df, "A", -70, 20), l(2026, df, "B", 0, 10), l(2026, df, "C", 40, 60), l(2026, df, "D", 80, 10),
    l(2026, "Presidente", "A", -70, 60), l(2026, "Presidente", "C", 40, 40),
    l(2026, "Governador", "C", 40, 1),
  ];

  it("a média pondera pelos votos e ignora os partidos sem nota", () => {
    expect(mediaVies(linhas, 2018, df)).toBeCloseTo((-70 * 15 + 0 + 40 * 40 + 80 * 20) / 95);
    expect(mediaVies(linhas, 2026, "Presidente")).toBeCloseTo((-70 * 60 + 40 * 40) / 100);
    expect(mediaVies(linhas, 2022, df)).toBeNull();
  });

  it("as partes de cada faixa somam 1 com os votos sem nota", () => {
    const [a, b] = faixasDoCargo(linhas, df);
    expect(a.ano).toBe(2018);
    expect(a.partes).toEqual({ e: 0.15, ce: 0, c: 0.2, cd: 0.4, d: 0.2 });
    expect(a.semNota).toBeCloseTo(0.05);
    expect(b.partes.cd).toBeCloseTo(0.6);
  });

  it("a troca: quem perdeu espaço (da maior queda para a menor) e quem ganhou", () => {
    const t = trocaDeFaixas(faixasDoCargo(linhas, df))!;
    expect(t.perderam).toEqual(["c", "d"]);
    expect(t.ganharam).toEqual(["cd", "e"]);
    expect(listaFaixas(t.perderam)).toBe("o centro e a direita");
    expect(trocaDeFaixas(faixasDoCargo(linhas, df).slice(0, 1))).toBeNull();
  });

  it("os cargos de um ano na ordem fixa, na escala de −100 a +100, e os anos com presidente e deputado", () => {
    expect(cargosNoAno(linhas, 2026).map((c) => c.cargo)).toEqual(["Presidente", "Governador", "Deputado federal"]);
    expect(cargosNoAno(linhas, 2026)[1].posicao).toBeCloseTo(0.7);
    expect(anosCargosP7(linhas)).toEqual([2026]);
  });
});

describe("secaoAtiva (trilho de teclas)", () => {
  const ids = ["p1", "p2", "p3", "p4", "p5", "p6"];
  // a âncora leva o topo da seção a 40 px; as seções têm alturas diferentes, algumas mais baixas que meia tela
  const alturas = [946, 1069, 1308, 605, 1030, 594];
  const topos = (alvo: number) => { let y = 40 - alturas.slice(0, alvo).reduce((t, h) => t + h, 0); return ids.map((id, i) => { const t = { id, top: y }; y += alturas[i]; return t; }); };
  it("cada âncora acende a própria tecla, em tela baixa ou alta", () => {
    for (const altura of [900, 1600]) for (let k = 0; k < ids.length - 1; k++) {
      expect(secaoAtiva(topos(k), { linha: Math.min(altura * 0.3, 200), altura, noFim: false }), `${ids[k]} em ${altura}`).toBe(ids[k]);
    }
  });
  it("no fim da página vale a última seção que aparece; antes da primeira, nenhuma", () => {
    expect(secaoAtiva([{ id: "p9", top: -300 }, { id: "p10", top: 250 }, { id: "plenario", top: 900 }], { linha: 200, altura: 1600, noFim: true })).toBe("plenario");
    expect(secaoAtiva([{ id: "p1", top: 700 }], { linha: 200, altura: 900, noFim: false })).toBeNull();
  });
});

describe("abstencaoPorEstado e distanciaEstados", () => {
  it("soma por estado antes de dividir", () => {
    const muns = [{ id_municipio: 1, cod_ibge: "1", nome: "", uf: "RJ" }, { id_municipio: 2, cod_ibge: "2", nome: "", uf: "RJ" }, { id_municipio: 3, cod_ibge: "3", nome: "", uf: "AP" }];
    const e = abstencaoPorEstado([p({ id_municipio: 1, abstencoes: 10 }), p({ id_municipio: 2, aptos: 300, abstencoes: 90 }), p({ id_municipio: 3, abstencoes: 15 }), p({ ano: 2018 })], muns, 2022);
    expect(e).toEqual([{ uf: "AP", taxa: 0.15 }, { uf: "RJ", taxa: 0.25 }]);
    expect(distanciaEstados(e)).toBeCloseTo(0.1);
    expect(distanciaEstados([])).toBeNull();
  });
});

const c = (o: Partial<LinhaCusto>): LinhaCusto => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", vagas: 10, gasto_total: 1000, ...o });

describe("custoPorVaga e custosRecentes", () => {
  it("soma estados e ignora as linhas sem estado", () => {
    expect(custoPorVaga([c({}), c({ uf: "RJ", vagas: 30, gasto_total: 3000 }), c({ uf: null, vagas: 40, gasto_total: 4000 })], 2022, "Deputado federal"))
      .toEqual({ gasto: 4000, vagas: 40, porVaga: 100 });
    expect(custoPorVaga([], 2022, "Vereador")).toBeNull();
  });
  it("usa o ano mais recente de cada cargo e ordena do mais barato", () => {
    const r = custosRecentes([c({ ano: 2018 }), c({ ano: 2022, gasto_total: 5000 }), c({ ano: 2024, cargo: "Vereador", gasto_total: 50 })], ["Deputado federal", "Vereador", "Senador"]);
    expect(r).toEqual([{ cargo: "Vereador", ano: 2024, porVaga: 5, vagas: 10 }, { cargo: "Deputado federal", ano: 2022, porVaga: 500, vagas: 10 }]);
  });
});

const d = (o: Partial<LinhaDecil>): LinhaDecil => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", tinha_cargo: false, decil: 1, candidatos: 10, eleitos: 1, ...o });

describe("escadaPatrimonio e vezesTopoBase", () => {
  it("soma estados e quem tinha o cargo; sem bens à parte", () => {
    const e = escadaPatrimonio([d({}), d({ uf: "RJ", tinha_cargo: true, candidatos: 10, eleitos: 1 }), d({ decil: 10, eleitos: 4 }), d({ decil: 0, candidatos: 50, eleitos: 0 })], 2022, "Deputado federal");
    expect(e.semBens).toEqual({ decil: 0, candidatos: 50, eleitos: 0, taxa: 0 });
    expect(e.degraus).toEqual([{ decil: 1, candidatos: 20, eleitos: 2, taxa: 0.1 }, { decil: 10, candidatos: 10, eleitos: 4, taxa: 0.4 }]);
    expect(vezesTopoBase(e.degraus)).toBeCloseTo(4);
  });
  it("sem a base, sem razão", () => expect(vezesTopoBase([{ decil: 10, candidatos: 1, eleitos: 1, taxa: 1 }])).toBeNull());
  it("semCargo tira quem já tinha o cargo", () => {
    const e = escadaPatrimonio([d({ eleitos: 1 }), d({ tinha_cargo: true, candidatos: 10, eleitos: 9 })], 2022, "Deputado federal", true);
    expect(e.degraus).toEqual([{ decil: 1, candidatos: 10, eleitos: 1, taxa: 0.1 }]);
  });
});

describe("degrauDe", () => {
  it("acha o degrau pelo décimo ou devolve null", () => {
    const ds = [{ decil: 1, candidatos: 10, eleitos: 1, taxa: 0.1 }];
    expect(degrauDe(ds, 1)).toBe(ds[0]);
    expect(degrauDe(ds, 10)).toBeNull();
  });
});

describe("vitoriasPorPosicao", () => {
  const p = (o: Partial<LinhaPosicao>): LinhaPosicao => ({ ano: 2024, cargo: "Prefeito", uf: "MG", reeleicao: false, posicao: 1, candidatos: 10, eleitos: 4, ...o });
  it("soma estados por posição, sem bens à parte, e pode tirar as disputas com reeleição", () => {
    const ls = [p({}), p({ uf: "RJ", reeleicao: true, eleitos: 6 }), p({ posicao: 4, candidatos: 20, eleitos: 2 }), p({ posicao: 0, candidatos: 5, eleitos: 1 }), p({ ano: 2020, eleitos: 10 })];
    const todos = vitoriasPorPosicao(ls, 2024, "Prefeito");
    expect(todos.semBens).toEqual({ decil: 0, candidatos: 5, eleitos: 1, taxa: 0.2 });
    expect(todos.degraus).toEqual([{ decil: 1, candidatos: 20, eleitos: 10, taxa: 0.5 }, { decil: 4, candidatos: 20, eleitos: 2, taxa: 0.1 }]);
    expect(vitoriasPorPosicao(ls, 2024, "Prefeito", true).degraus[0]).toEqual({ decil: 1, candidatos: 10, eleitos: 4, taxa: 0.4 });
    expect(vitoriasPorPosicao(ls, 2024, "Governador").degraus).toEqual([]);
  });
});

const f = (o: Partial<LinhaFontes>): LinhaFontes => ({ ano: 2022, cargo: "Vereador", eleito: true, fundo_eleitoral: 60, fundo_partidario: 20, doacoes_pessoas: 10, recursos_proprios: 5, outros_privados: 5, ...o });

describe("fundosPorGrupo", () => {
  it("público = Fundo Eleitoral + Partidário; o resto é privado", () => {
    const r = fundosPorGrupo([f({}), f({ eleito: false, fundo_eleitoral: 0, fundo_partidario: 50 })], 2022)!;
    expect(r.eleitos).toEqual({ publico: 80, privado: 20, parte: 0.8 });
    expect(r.naoEleitos.parte).toBeCloseTo(50 / 70);
  });
  it("ano sem linhas, null", () => expect(fundosPorGrupo([f({})], 2018)).toBeNull());
});

const m = (o: Partial<LinhaMedianaQ8>): LinhaMedianaQ8 => ({ ano: 2022, cargo: "Deputado federal", uf: null, eleito: true, mediana_total: 1000, mediana_publico: 800, mediana_privado: 200, ...o });

describe("tipicosDoCargo", () => {
  it("usa só a linha dos seis estados juntos", () => {
    const r = tipicosDoCargo([m({}), m({ eleito: false, mediana_total: 50 }), m({ uf: "MG", eleito: false, mediana_total: 1 })], 2022, "Deputado federal")!;
    expect(r.vezes).toBe(20);
    expect(r.naoEleito.total).toBe(50);
  });
  it("sem um dos grupos, null", () => expect(tipicosDoCargo([m({})], 2022, "Deputado federal")).toBeNull());
});

const g = (o: Partial<LinhaPropaganda>): LinhaPropaganda => ({ ano: 2024, cargo: "Vereador", uf: null, grupo: "propaganda_fisica", campanhas: 50, soma_centavos: 790, despesas_centavos: 2400, ...o });
/** A propaganda de um cargo num ano, com os três tipos em centavos. */
const tres = (cargo: string, ano: number, fis: number, dig: number, av: number, despesas = (fis + dig + av) * 2, campanhas = 50) => [
  g({ cargo, ano, grupo: "propaganda_fisica", soma_centavos: fis, despesas_centavos: despesas, campanhas }),
  g({ cargo, ano, grupo: "propaganda_digital", soma_centavos: dig, despesas_centavos: despesas, campanhas }),
  g({ cargo, ano, grupo: "propaganda_audiovisual", soma_centavos: av, despesas_centavos: despesas, campanhas }),
];

describe("propagandaDoCargo", () => {
  it("divide só a propaganda (os três somam 100) e diz quanto ela pesou no gasto", () => {
    const r = propagandaDoCargo([...tres("Vereador", 2024, 792, 146, 62, 2400), g({ uf: "MG", soma_centavos: 9999 })], 2024, "Vereador")!;
    expect(r.de100).toEqual({ fisica: 79, digital: 15, audiovisual: 6 });
    expect(r.parteDoGasto).toBeCloseTo(1000 / 2400);
    expect(r.campanhas).toBe(50);
  });
  it("sem propaganda ou sem linhas, null", () => {
    expect(propagandaDoCargo([], 2024, "Vereador")).toBeNull();
    expect(propagandaDoCargo(tres("Vereador", 2024, 0, 0, 0, 100), 2024, "Vereador")).toBeNull();
  });
});

describe("serieDoCargo", () => {
  it("as eleições do cargo, da mais antiga à mais recente, só com o total nacional", () => {
    const r = serieDoCargo([...tres("Presidente", 2026, 27, 59, 14), ...tres("Presidente", 2018, 24, 12, 64), ...tres("Vereador", 2024, 1, 1, 1)], "Presidente");
    expect(r.map((s) => s.ano)).toEqual([2018, 2026]);
  });
});

describe("segmentosBarra", () => {
  it("ordem fixa; sem número abaixo de 5; letra menor abaixo de 9", () => {
    expect(segmentosBarra({ fisica: 79, digital: 15, audiovisual: 6 })).toEqual([
      { tipo: "fisica", de100: 79, numero: true, estreito: false },
      { tipo: "digital", de100: 15, numero: true, estreito: false },
      { tipo: "audiovisual", de100: 6, numero: true, estreito: true },
    ]);
    expect(segmentosBarra({ fisica: 95, digital: 1, audiovisual: 4 }).map((s) => s.numero)).toEqual([true, false, false]);
  });
});

describe("tipicaDoCargo", () => {
  const t = (o: Partial<LinhaTipicaPropaganda>): LinhaTipicaPropaganda => ({ ano: 2018, cargo: "Presidente", uf: "BR", grupo: "propaganda_digital", mediana: 0.09, campanhas: 12, ...o });
  it("a mediana de cada tipo em reais de cada R$ 100, só nos anos com os três tipos e só da UF pedida", () => {
    const r = tipicaDoCargo([
      t({}), t({ grupo: "propaganda_fisica", mediana: 0.3 }), t({ grupo: "propaganda_audiovisual", mediana: 0.61 }),
      t({ ano: 2022, mediana: 0.22 }), t({ uf: "MG", mediana: 0.5 }),
    ], "Presidente");
    expect([...r.keys()]).toEqual([2018]);
    expect(r.get(2018)).toEqual({ fisica: 30, digital: 9, audiovisual: 61 });
  });
});

describe("lerPecas", () => {
  it("lista de peças; 202 (objeto), erro ou lista vazia viram null", () => {
    expect(lerPecas([{ termo: "santinho", grupo: "propaganda_fisica", generico: false, centavos: 10 }, { semTermo: 1 }])).toEqual([{ termo: "santinho", grupo: "propaganda_fisica", generico: false, centavos: 10 }]);
    expect(lerPecas({ estado: "preparando" })).toBeNull();
    expect(lerPecas(null)).toBeNull();
    expect(lerPecas([])).toBeNull();
  });
});

describe("mancheteP9", () => {
  const peca = (termo: string, centavos: number, generico = false, grupo = "propaganda_fisica"): PecaPropaganda => ({ termo, grupo, generico, centavos });
  const prop = (cargo: string, fisica: number, digital: number, audiovisual: number): PropagandaCargo => ({ ano: 2024, cargo, campanhas: 50, de100: { fisica, digital, audiovisual }, parteDoGasto: 0.4 });
  const ver = { prop: prop("Vereador", 79, 15, 6), pecas: [peca("adesivo", 28), peca("santinho", 22), peca("impressos", 30, true), peca("anúncios", 20, false, "propaganda_digital")] };
  const pre = { prop: prop("Prefeito", 67, 12, 21), pecas: [peca("adesivo", 23), peca("santinho", 17), peca("rádio/TV", 9, false, "propaganda_audiovisual"), peca("outros", 51, true)] };
  const pres = { prop: prop("Presidente", 27, 59, 14), pecas: [peca("anúncios", 30, false, "propaganda_digital"), peca("adesivo", 17), peca("santinho", 0.5), peca("redes", 52.5, false, "propaganda_digital")] };
  it("pecas: as duas peças do topo se repetem e uma quase some no cargo de contraste", () => {
    expect(mancheteP9([ver, pre, pres])).toEqual({
      chave: "pecas",
      valores: { cargos: "vereador e prefeito", pecas: "adesivo e santinho", faixa: "de R$ 40 a R$ 50", internet: 59, peca: "o santinho", resto: "menos de R$ 1" },
    });
  });
  it("tipos: sem as peças, compara o tipo que lidera", () => {
    expect(mancheteP9([{ ...ver, pecas: null }, pre, pres])).toEqual({
      chave: "tipos", valores: { cargos: "vereador e prefeito", tipo: "o impresso e de rua", faixa: "de R$ 67 a R$ 79", tipoPres: "a internet", valorPres: 59 },
    });
  });
  it("simples: sem o cargo de contraste, a divisão do primeiro cargo", () => {
    expect(mancheteP9([ver, pre])).toEqual({ chave: "simples", valores: { cargo: "vereador", ano: 2024, valor: 79, tipo: "em impresso e de rua" } });
    expect(mancheteP9([])).toBeNull();
  });
});

describe("inclinacaoPropaganda", () => {
  const serie = (vs: [number, number, number, number][]): PropagandaCargo[] => vs.map(([ano, fisica, digital, audiovisual]) => ({ ano, cargo: "Presidente", campanhas: 11, de100: { fisica, digital, audiovisual }, parteDoGasto: 0.5 }));
  const d = { esquerda: 0, direita: 200, topo: 0, base: 100, vao: 18 };
  it("escala até o múltiplo de 10 acima do maior valor; uma eleição por coluna", () => {
    const r = inclinacaoPropaganda(serie([[2018, 24, 12, 64], [2022, 28, 32, 40], [2026, 27, 59, 14]]), d)!;
    expect(r.anos).toEqual([{ ano: 2018, x: 0 }, { ano: 2022, x: 100 }, { ano: 2026, x: 200 }]);
    expect(r.linhas.find((l) => l.tipo === "audiovisual")!.pontos[0].y).toBeCloseTo(100 - 64 / 70 * 100);
  });
  it("marca onde a internet passa rádio, TV e vídeo", () => {
    const c = inclinacaoPropaganda(serie([[2018, 24, 12, 64], [2022, 28, 32, 40], [2026, 27, 59, 14]]), d)!.cruzamento!;
    expect([c.de, c.ate]).toEqual([2022, 2026]);
    expect(c.x).toBeCloseTo(100 + 100 * (8 / 53));
  });
  it("afasta os rótulos das pontas que ficariam colados", () => {
    const r = inclinacaoPropaganda(serie([[2018, 30, 31, 39], [2022, 30, 31, 39]]), d)!;
    const ys = r.linhas.map((l) => l.yInicio).sort((a, b) => a - b);
    expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(18 - 1e-9);
    expect(r.cruzamento).toBeNull();
  });
  it("menos de duas eleições, null", () => expect(inclinacaoPropaganda(serie([[2026, 27, 59, 14]]), d)).toBeNull());
});

describe("textosSerieP9", () => {
  const s = (ano: number, digital: number, audiovisual: number): PropagandaCargo => ({ ano, cargo: "Presidente", campanhas: 11, de100: { fisica: 100 - digital - audiovisual, digital, audiovisual }, parteDoGasto: 0.5 });
  it("troca quando a internet começa atrás e termina na frente; a típica só com o primeiro e o último ano", () => {
    const tipica = new Map([[2018, { fisica: 30, digital: 9, audiovisual: 61 }], [2026, { fisica: 38, digital: 42, audiovisual: 0 }]]);
    expect(textosSerieP9([s(2018, 12, 64), s(2022, 32, 40), s(2026, 59, 14)], tipica)).toEqual({
      chave: "troca",
      valores: { cargo: "presidente", anoIni: 2018, anoFim: 2026, dIni: 12, dFim: 59, avIni: 64, avFim: 14 },
      tipica: { dIni: 9, dFim: 42, avIni: 61, avFim: 0 },
      impulsionamento: true,
    });
  });
  it("subida quando não há troca; sem a típica de um dos anos, sem a frase dela", () => {
    const r = textosSerieP9([s(2022, 20, 10), s(2026, 40, 5)], new Map([[2026, { fisica: 1, digital: 1, audiovisual: 1 }]]))!;
    expect([r.chave, r.tipica, r.impulsionamento]).toEqual(["subida", null, false]);
  });
});

const leg = (o: Partial<LinhaLegenda>): LinhaLegenda => ({ ano: 2018, cargo: "Deputado federal", uf: "MG", numero: 10, partido: "A", votos_nominais: 90, votos_legenda: 10, eleitos: 0, ...o });

describe("legendaPorAno", () => {
  it("legenda ÷ (legenda + nominais), por ano", () => {
    expect(legendaPorAno([leg({}), leg({ uf: "RJ", votos_nominais: 190, votos_legenda: 10 }), leg({ ano: 2020, votos_legenda: 5, votos_nominais: 95 })])).toEqual([
      { ano: 2018, parte: 20 / 300, legenda: 20, municipal: false },
      { ano: 2020, parte: 0.05, legenda: 5, municipal: true },
    ]);
  });
});

const cad = (o: Partial<LinhaCadeira>): LinhaCadeira => ({
  ano: 2022, casa: "camara", uf: "MG", ano_eleicao: 2022, id_candidato: 1, id_candidatura: 1, nome: "X", sigla: "A",
  score: 0, erro_padrao: null, fonte: null, gasto: null, renovacao: "estreante", ...o,
});

describe("renovacaoDaCasa", () => {
  it("conta e ordena em blocos", () => {
    const r = renovacaoDaCasa([cad({}), cad({ renovacao: "reeleito" }), cad({ renovacao: "ja_eleito" }), cad({ casa: "senado" }), cad({ ano: 2018 })], 2022, "camara");
    expect(r.total).toBe(3);
    expect(r.contagem).toEqual({ reeleito: 1, ja_eleito: 1, estreante: 1 });
    expect(r.ordem).toEqual(["reeleito", "ja_eleito", "estreante"]);
  });
});

const ds = (o: Partial<LinhaDestinoQ10>): LinhaDestinoQ10 => ({ cargo: "Prefeito", ano_mandato: 2020, ano_seguinte: 2024, destino: "reeleito", n: 1, ...o });

describe("destinoDoMandato e recordeReeleicao", () => {
  const linhas = [
    ds({ n: 6 }), ds({ destino: "perdeu_reeleicao", n: 1 }), ds({ destino: "outro_perdeu", n: 1 }), ds({ destino: "limite", n: 2 }),
    ds({ ano_mandato: 2016, ano_seguinte: 2020, n: 1 }), ds({ ano_mandato: 2016, ano_seguinte: 2020, destino: "perdeu_reeleicao", n: 1 }),
    ds({ ano_mandato: 2012, ano_seguinte: 2016, n: 1 }), ds({ ano_mandato: 2012, ano_seguinte: 2016, destino: "perdeu_reeleicao", n: 3 }),
    ds({ cargo: "Vereador", n: 50 }),
  ];
  it("o ciclo mais recente do cargo, em grupos que somam 100, e a taxa de quem tentou a reeleição", () => {
    const d = destinoDoMandato(linhas, "Prefeito")!;
    expect(d).toMatchObject({ ano: 2020, seguinte: 2024, total: 10 });
    expect(d.grupos.map((g) => [g.grupo, g.de100])).toEqual([["reeleito", 60], ["perdeu", 20], ["limite", 20]]);
    expect(d.tentaram.map((x) => [x.ano, x.taxa])).toEqual([[2012, 0.25], [2016, 0.5], [2020, 6 / 7]]);
    expect(recordeReeleicao(d.tentaram)).toBe("maior");
  });
  it("sem o cargo, null; com menos de 3 eleições, sem recorde", () => {
    expect(destinoDoMandato(linhas, "Senador")).toBeNull();
    expect(recordeReeleicao([{ taxa: 0.9 }, { taxa: 0.1 }])).toBeNull();
    expect(recordeReeleicao([{ taxa: 0.5 }, { taxa: 0.9 }, { taxa: 0.7 }])).toBeNull();
  });
  it("as UFs fora do ciclo", () => {
    const ex = [{ cargo: "Deputado federal", ano_mandato: 2022, ano_seguinte: 2026, uf: "AP", mandatos: 8 }];
    expect(exclusoesDoCiclo(ex, "Deputado federal", 2022)).toEqual(["AP"]);
    expect(exclusoesDoCiclo(ex, "Deputado federal", 2018)).toEqual([]);
  });
});

describe("extremosCarreira e listaCargos", () => {
  const x = (o: Partial<LinhaExtremoQ10>): LinhaExtremoQ10 => ({ tipo: "sem_vitoria", id_candidato: 1, nome: "JOSÉ DA SILVA", uf: "RJ", disputas: 2, mandatos: 0, estreia: 1998, ultimo_ano: 2002, cargos: "Vereador, Prefeito", ...o });
  it("separa os dois extremos e monta a linha do tempo com os anos sem disputa", () => {
    const r = extremosCarreira([x({}), x({ tipo: "recorde", id_candidato: 2, mandatos: 1 })],
      [{ id_candidato: 1, ano: 1998, cargo: "Vereador", eleito: false }, { id_candidato: 2, ano: 2002, cargo: "Prefeito", eleito: true }], 1998, 2002);
    expect(r.semVitoria[0]).toMatchObject({ id: 1, nome: "José da Silva", cargos: ["Vereador", "Prefeito"] });
    expect(r.semVitoria[0].anos).toEqual([{ ano: 1998, cargo: "Vereador", eleito: false }, { ano: 2000, cargo: null, eleito: null }, { ano: 2002, cargo: null, eleito: null }]);
    expect(r.recorde[0].anos[2]).toEqual({ ano: 2002, cargo: "Prefeito", eleito: true });
    expect(listaCargos(["Vereador", "Deputado estadual", "Prefeito"])).toBe("vereador, deputado estadual e prefeito");
  });
});

describe("instrucaoComparada", () => {
  it("partes dos quatro graus, eleitos e população", () => {
    const r = instrucaoComparada(
      [{ ano: 2024, cargo: "Vereador", uf: "MG", cod_ibge: "1", nivel: 4, eleitos: 1 }, { ano: 2024, cargo: "Prefeito", uf: "MG", cod_ibge: "1", nivel: 3, eleitos: 1 }],
      [{ uf: "MG", cod_ibge: "1", nivel: 1, populacao: 3 }, { uf: "MG", cod_ibge: "1", nivel: 4, populacao: 1 }], 2024)!;
    expect(r.eleitos).toEqual([0, 0, 0.5, 0.5]);
    expect(r.populacao).toEqual([0.75, 0, 0, 0.25]);
    expect(r.nEleitos).toBe(2);
    expect(instrucaoComparada([], [], 2024)).toBeNull();
    expect(instrucaoComparada(
      [{ ano: 2024, cargo: "Vereador", uf: "MG", cod_ibge: "1", nivel: 4, eleitos: 1 }, { ano: 2024, cargo: "Prefeito", uf: "MG", cod_ibge: "1", nivel: 3, eleitos: 1 }],
      [{ uf: "MG", cod_ibge: "1", nivel: 4, populacao: 1 }], 2024, "Prefeito")!.eleitos).toEqual([0, 0, 1, 0]);
    expect(instrucaoComparada([{ ano: 2022, cargo: "Deputado federal", uf: "MG", nivel: 4, eleitos: 3 }, { ano: 2022, cargo: "Deputado federal", uf: "RJ", nivel: 2, eleitos: 1 }],
      [{ uf: "MG", cod_ibge: "1", nivel: 4, populacao: 1 }], 2022, "Deputado federal")!.eleitos).toEqual([0, 0.25, 0, 0.75]);
    expect(vezes(0.55, 0.16)).toBe("3,4");
    expect(vezes(1, 0)).toBeNull();
  });
});

describe("camarasXPopulacao", () => {
  const ei = (cod_ibge: string, nivel: number, eleitos: number, cargo = "Vereador") => ({ ano: 2024, cargo, uf: "PE", cod_ibge, nivel, eleitos });
  const po = (cod_ibge: string, nivel: number, populacao: number) => ({ uf: "PE", cod_ibge, nivel, populacao });
  it("conta as câmaras acima da população e escolhe a maior distância entre as cidades grandes o bastante", () => {
    const r = camarasXPopulacao(
      [ei("1", 4, 6), ei("1", 3, 3), ei("2", 3, 9), ei("3", 4, 9), ei("1", 4, 1, "Prefeito")],
      [po("1", 4, 400), po("1", 1, 9600), po("2", 4, 1000), po("2", 1, 9000), po("3", 4, 10), po("3", 1, 990)],
      [{ id_municipio: 7, cod_ibge: "1", nome: "BETÂNIA", uf: "PE" }], 2024)!;
    expect(r).toMatchObject({ cidades: 3, camaraMaior: 2, semSuperior: 1 });
    expect(r.exemplo).toMatchObject({ nome: "Betânia", id_municipio: 7, vereadores: 9, comSuperior: 6, adultos: 10000 });
    expect(r.exemplo!.partePopulacao).toBeCloseTo(0.04);
    expect(camarasXPopulacao([], [], [], 2024)).toBeNull();
  });
});

const el = (o: Partial<LinhaEleitorado>): LinhaEleitorado => ({ ano: 2024, uf: "MG", cod_ibge: "1", eleitores: 100, soma_idade: 4500, jovens: 20, idosos: 25, ...o });
const vo = (o: Partial<LinhaVotados>): LinhaVotados => ({ ano: 2024, cargo: "Vereador", uf: "MG", cod_ibge: "1", votos: 100, votos_idade: 100, soma_idade: 4500, votos_jovem: 0, ...o });

describe("idadeDoEleitorado e idadeXVotados", () => {
  it("idade média e partes por ano", () => {
    expect(idadeDoEleitorado([el({}), el({ cod_ibge: "2", soma_idade: 5500 })])).toEqual([{ ano: 2024, media: 50, jovens: 0.2, idosos: 0.25 }]);
  });
  it("correlação entre as duas idades nos municípios", () => {
    const els = ["1", "2", "3"].map((c, i) => el({ cod_ibge: c, soma_idade: 4000 + i * 500 }));
    const vos = ["1", "2", "3"].map((c, i) => vo({ cod_ibge: c, soma_idade: 4000 + i * 300 }));
    expect(idadeXVotados(els, vos, 2024, "Vereador")).toEqual({ r: expect.closeTo(1), n: 3 });
  });
  it("lerRelacao", () => {
    expect(lerRelacao(0.05)).toBe("quase nenhuma relação");
    expect(lerRelacao(0.33)).toBe("relação moderada");
  });
});

describe("viesProporcionais e fmtScore", () => {
  it("deputado federal e vereador, com sinal", () => {
    const linhas: LinhaVies[] = [
      { ano: 2018, cargo: "Deputado federal", uf: "MG", cod_ibge: "1", votos: 10, votos_score: 10, soma_score: 200 },
      { ano: 2020, cargo: "Vereador", uf: "MG", cod_ibge: "1", votos: 10, votos_score: 10, soma_score: -50 },
    ];
    const s = viesProporcionais(linhas);
    expect(s.map((x) => x.cargo)).toEqual(["Deputado federal", "Vereador"]);
    expect(s[0].pontos).toEqual([{ ano: 2018, score: 20 }]);
    expect(fmtScore(13.84)).toBe("+13,8");
    expect(fmtScore(-5.5)).toBe("−5,5");
    expect(fmtScore(0)).toBe("0,0");
  });
});

describe("quintosDoAno", () => {
  it("põe cada município no quinto da abstenção do ano, pelo código do IBGE", () => {
    const muns = [1, 2, 3, 4, 5].map((id) => ({ id_municipio: id, cod_ibge: `x${id}`, nome: "", uf: "MG" }));
    const part = [1, 2, 3, 4, 5].map((id) => p({ id_municipio: id, abstencoes: id * 10 }));
    const q = quintosDoAno(part, muns, 2022);
    expect(q[0]).toEqual({ ibge: "x1", classe: "q0" });
    expect(q[4]).toEqual({ ibge: "x5", classe: "q4" });
    expect(quintosDoAno(part, muns, 2018)).toEqual([]);
  });
});

describe("anosDe", () => {
  it("lista os anos sem repetir, do mais antigo ao mais novo, e filtra pelo cargo", () => {
    const ls = [{ ano: 2024, cargo: "A" }, { ano: 2020, cargo: "A" }, { ano: 2024, cargo: "A" }, { ano: 2018, cargo: "B" }];
    expect(anosDe(ls)).toEqual([2018, 2020, 2024]);
    expect(anosDe(ls, "A")).toEqual([2020, 2024]);
    expect(anosDe(ls, "C")).toEqual([]);
  });
});

describe("ultimoAnoDo", () => {
  it("o ano mais novo do cargo", () => {
    expect(ultimoAnoDo([{ ano: 2018, cargo: "A" }, { ano: 2022, cargo: "A" }, { ano: 2026, cargo: "B" }], "A")).toBe(2022);
    expect(ultimoAnoDo([], "A")).toBeNull();
  });
});

describe("custoNoTempo", () => {
  it("um ponto por eleição com dados, em ordem", () => {
    expect(custoNoTempo([c({ ano: 2022 }), c({ ano: 2018, gasto_total: 500 }), c({ ano: 2018, uf: null, gasto_total: 9e9 }), c({ cargo: "Vereador" })], "Deputado federal"))
      .toEqual([{ ano: 2018, porVaga: 50 }, { ano: 2022, porVaga: 100 }]);
  });
});

const s = (o: Partial<LinhaSucessoQ8>): LinhaSucessoQ8 => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", faixa: 4, candidaturas: 10, eleitos: 2, ...o });

describe("sucessoPorFaixa", () => {
  it("soma estados, tira quem não prestou contas e ordena as faixas", () => {
    const r = sucessoPorFaixa([s({}), s({ uf: "RJ", eleitos: 3 }), s({ faixa: 1, eleitos: 0 }), s({ faixa: 0, eleitos: 1 }), s({ faixa: -1, eleitos: 9 }), s({ uf: null, eleitos: 99 })], 2022, "Deputado federal");
    expect(r.map((x) => x.faixa)).toEqual([0, 1, 4]);
    expect(r[2]).toEqual({ faixa: 4, candidaturas: 20, eleitos: 5, taxa: 0.25 });
  });
});

describe("estreantesPorAno", () => {
  it("a parte de estreantes da casa em cada ano", () => {
    const r = estreantesPorAno([cad({ ano: 2018 }), cad({ ano: 2018, renovacao: "reeleito" }), cad({ ano: 2022, renovacao: "reeleito" }), cad({ casa: "senado" })], "camara");
    expect(r).toEqual([{ ano: 2018, total: 2, estreantes: 1, parte: 0.5 }, { ano: 2022, total: 1, estreantes: 0, parte: 0 }]);
  });
});

describe("sempreCaindo", () => {
  it("só quando cai a cada passo", () => {
    expect(sempreCaindo([{ parte: 0.3 }, { parte: 0.2 }, { parte: 0.1 }])).toBe(true);
    expect(sempreCaindo([{ parte: 0.3 }, { parte: 0.4 }, { parte: 0.1 }])).toBe(false);
    expect(sempreCaindo([{ parte: 0.3 }])).toBe(false);
  });
});

describe("percentil", () => {
  it("posto mais próximo", () => {
    expect(percentil([5, 1, 4, 2, 3, 6, 7, 8, 9, 10], 0.1)).toBe(1);
    expect(percentil([5, 1, 4, 2, 3, 6, 7, 8, 9, 10], 0.9)).toBe(9);
    expect(percentil([], 0.5)).toBeNull();
  });
});

const r = (o: Partial<{ ano: number; eleitorado: number | null; prefeito_gasto: number; vereador_gasto: number; vereador_vagas: number }>) =>
  ({ ano: 2024, eleitorado: 1000, prefeito_gasto: 10000, vereador_gasto: 9000, vereador_vagas: 9, ...o });

describe("custoPorPorte e contrastePortes", () => {
  it("agrupa pelo porte (faixas de PORTES) com a mediana por vaga e por eleitor", () => {
    const f = custoPorPorte([r({}), r({ eleitorado: 2000, prefeito_gasto: 30000 }), r({ eleitorado: 300_000, prefeito_gasto: 6e6 }), r({ prefeito_gasto: 0 }), r({ ano: 2020 }), r({ eleitorado: null })], 2024, "Prefeito");
    expect(f.map((x) => x.chave)).toEqual(["ate5", "mais200"]);
    expect(f[0]).toMatchObject({ cidades: 2, porVaga: 20000, porEleitor: 12.5 });
    expect(f[1]).toMatchObject({ cidades: 1, porVaga: 6e6, porEleitor: 20 });
    expect(contrastePortes(f)!.vezesVaga).toBe(300);
    expect(contrastePortes(f.slice(0, 1))).toBeNull();
  });
  it("vereador divide pelas vagas da cidade", () => {
    expect(custoPorPorte([r({})], 2024, "Vereador")[0]).toMatchObject({ porVaga: 1000, porEleitor: 9 });
  });
});

describe("custoPorEstado", () => {
  it("gasto do estado por vaga e por eleitor apto da mesma eleição", () => {
    const muns = [{ id_municipio: 1, cod_ibge: "1", nome: "", uf: "MG" }, { id_municipio: 2, cod_ibge: "2", nome: "", uf: "AP" }];
    const part = [p({ id_municipio: 1, aptos: 1000 }), p({ id_municipio: 2, aptos: 100 }), p({ id_municipio: 1, ano: 2018, aptos: 5 })];
    const e = custoPorEstado([c({ uf: "MG", vagas: 10, gasto_total: 5000 }), c({ uf: "AP", vagas: 2, gasto_total: 1000 }), c({ uf: null })], part, muns, 2022, "Deputado federal");
    expect(e).toEqual([{ uf: "MG", porVaga: 500, porEleitor: 5 }, { uf: "AP", porVaga: 500, porEleitor: 10 }]);
  });
});

describe("faltando", () => {
  it("os estados sem linha", () => expect(faltando(["AP", "MG", "RR"], [{ uf: "MG" }])).toEqual(["AP", "RR"]));
});

describe("ultimoAnoCompleto", () => {
  const ufs = ["AP", "MG"];
  it("pega o ano mais novo com todos os estados do cargo", () => {
    const ls = [
      { ano: 2022, cargo: "Deputado federal", uf: "AP" }, { ano: 2022, cargo: "Deputado federal", uf: "MG" },
      { ano: 2026, cargo: "Deputado federal", uf: "MG" }, { ano: 2026, cargo: "Governador", uf: "AP" },
    ];
    expect(ultimoAnoCompleto(ls, ufs, "Deputado federal")).toBe(2022);
    expect(ultimoAnoCompleto(ls, ufs, "Senador")).toBeNull();
  });
  it("linha nacional (BR ou sem estado) conta como completa; sem cargo, olha todas as linhas", () => {
    expect(ultimoAnoCompleto([{ ano: 2026, cargo: "Presidente", uf: "BR" }], ufs, "Presidente")).toBe(2026);
    expect(ultimoAnoCompleto([{ ano: 2024, uf: "AP" }, { ano: 2024, uf: "MG" }, { ano: 2028, uf: "MG" }], ufs)).toBe(2024);
    // um total (sem estado) ao lado de estados que faltam não completa o ano
    expect(ultimoAnoCompleto([{ ano: 2026, cargo: "Deputado federal", uf: null }, { ano: 2026, cargo: "Deputado federal", uf: "MG" }], ufs, "Deputado federal")).toBeNull();
  });
});

describe("preencher", () => {
  it("troca as chaves e separa o destaque", () => {
    expect(preencher("Em {ano}, **{n} de cada 100** se elegeram.", { ano: 2022, n: 21 })).toEqual([
      { texto: "Em 2022, ", destaque: false }, { texto: "21 de cada 100", destaque: true }, { texto: " se elegeram.", destaque: false },
    ]);
  });
  it("sem um valor, não devolve a frase", () => {
    expect(preencher("Em {ano}, {n}.", { ano: 2022 })).toBeNull();
    expect(preencher("Em {ano}.", { ano: null })).toBeNull();
  });
});

