import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalizarTermo, type PorTipo, type TermoNuvem } from "../src/lib/nuvem";
import {
  analisar, composicaoPorTipo, mostrarNuvem, noEstado, numerosDestaque, parteDosGastos, parteTabela, PECA_MANCHETE, pecaManchete,
  tabelaCategorias, tabelaPecas, TIPO_COMUM, tipoComum, tipoDominante, tiposPorValor, totalTabela, UF_COM_PREPOSICAO, LIMIAR_GRUPO_PEQUENO,
  grupoPequeno, mediana, NOTA_DESPESA_DUPLA, temDespesaDupla, tipica, tipicasPorTipo, type LinhaParcelas,
  type Categoria, type LinhaReferencia,
} from "../src/lib/propaganda";

const FIS = "propaganda_fisica", AV = "propaganda_audiovisual", DIG = "propaganda_digital";
const ORIGEM: Record<string, string> = { [FIS]: "Publicidade por materiais impressos", [AV]: "Produção de jingles, vinhetas e slogans", [DIG]: "Despesa com Impulsionamento de Conteúdos" };
/** Peça como a API devolve; por_tipo = [[grupo, centavos], ...] (o grupo dominante é o de maior valor). */
const peca = (termo: string, porTipo: [string, number][], o: Partial<TermoNuvem> = {}): TermoNuvem => normalizarTermo({
  termo, generico: false, despesas: 1, pela_categoria_centavos: 0, explicacao: null, detalhes: [],
  centavos: porTipo.reduce((s, [, c]) => s + c, 0), grupo: [...porTipo].sort((a, b) => b[1] - a[1])[0][0],
  por_tipo: porTipo.map(([grupo, centavos]) => ({ grupo, centavos }) as PorTipo), ...o,   // sem despesas: normalizarTermo completa
})!;
const g = { generico: true };
/** Categorias oficiais coerentes com as peças (o total de cada tipo = soma do por_tipo das peças nesse tipo). */
const categoriasDe = (pecas: TermoNuvem[]): Categoria[] => {
  const porGrupo = new Map<string, number>();
  for (const p of pecas) for (const x of p.por_tipo) porGrupo.set(x.grupo, (porGrupo.get(x.grupo) ?? 0) + x.centavos);
  return [...porGrupo].map(([grupo, centavos]) => ({ origem: ORIGEM[grupo], grupo, lancamentos: 1, centavos }));
};
/** Tudo o que a seção usa: tipos oficiais, total de propaganda, peças e total de despesas (padrão: o dobro da propaganda). */
const caso = (pecas: TermoNuvem[], o: { categorias?: Categoria[]; despesas?: number } = {}) => {
  const categorias = o.categorias ?? categoriasDe(pecas);
  const prop = categorias.reduce((s, k) => s + k.centavos, 0);
  const a = analisar({ lancamentos: 10, total_centavos: o.despesas ?? prop * 2, propaganda_centavos: prop }, categorias);
  if (a.estado !== "com_propaganda") throw new Error("caso sem propaganda");
  return { a, tipos: composicaoPorTipo(a), total: a.propagandaCentavos, pecas, despesas: a.totalCentavos };
};
type Caso = ReturnType<typeof caso>;
const analise = (c: Caso) => c.a;
const sp = (s: string | null) => s?.replace(/\s/g, " ");   // formatos de moeda usam espaço não separável

// Campanhas reais (cópia local de 24/10, mesmas peças que a API devolve), em centavos.
/** Dilma Rousseff, senado MG 2018 (607029); despesas consideradas: R$ 4.165.774,01. */
const dilma = () => caso([
  peca("adesivo", [[FIS, 14_274_500]], { despesas: 6 }), peca("panfleto", [[FIS, 9_600_000]], { despesas: 2 }),
  peca("santinho", [[FIS, 8_902_670]], { despesas: 24 }), peca("Facebook", [[DIG, 7_111_581]], { despesas: 2 }),
  peca("bóton", [[FIS, 4_083_300]]), peca("som", [[FIS, 370_000]]), peca("faixa", [[FIS, 86_000]], { despesas: 2 }),
], { despesas: 416_577_401, categorias: [
  { origem: "Publicidade por materiais impressos", grupo: FIS, lancamentos: 28, centavos: 29_082_970 },
  { origem: "Publicidade por adesivos", grupo: FIS, lancamentos: 4, centavos: 7_418_500 },
  { origem: "Despesa com Impulsionamento de Conteúdos", grupo: DIG, lancamentos: 2, centavos: 7_111_581 },
  { origem: "Publicidade por jornais e revistas", grupo: FIS, lancamentos: 1, centavos: 445_000 },
  { origem: "Publicidade por carros de som", grupo: FIS, lancamentos: 1, centavos: 370_000 },
] });
/** Governador RJ 2018 (609707). */
const governador = () => caso([
  peca("rádio/TV", [[AV, 373_850_000], [FIS, 4_218]]), peca("vídeo", [[AV, 369_800_000]]), peca("santinho", [[FIS, 191_311_068]]),
  peca("anúncios", [[DIG, 65_000_000]]), peca("redes", [[AV, 53_900_000]]), peca("adesivo", [[FIS, 49_652_140]]),
  peca("bandeira", [[FIS, 26_902_000]]), peca("jornal", [[FIS, 17_743_238]]), peca("Facebook", [[DIG, 15_458_600]]),
  peca("jingle", [[AV, 14_500_000]]), peca("impressos", [[FIS, 13_830_800]], g), peca("marketing", [[AV, 6_000_000]], g),
  peca("panfleto", [[FIS, 1_837_700]]), peca("carta", [[FIS, 792_000]]), peca("faixa", [[FIS, 761_539]]),
]);
/** Prefeito MG 2020 (677474). */
const prefeito = () => caso([
  peca("santinho", [[FIS, 1_319_800]]), peca("jornal", [[FIS, 490_000]]), peca("anúncios", [[DIG, 344_379]]),
  peca("camiseta", [[FIS, 150_000]]), peca("bandeira", [[FIS, 100_800]]), peca("redes", [[DIG, 100_000]]), peca("bóton", [[FIS, 89_000]]),
]);
/** Vereador MG 2024 (805216): uma peça só. */
const vereador = () => caso([peca("santinho", [[FIS, 117_000]])], { despesas: 300_000 });
const ref = (o: Partial<LinhaReferencia>): LinhaReferencia => ({ ano: 2018, id_cargo: 5, cargo: "Senador", uf: "MG", grupo: FIS, mediana: 0.68, campanhas: 12, ...o });
const senadorMG = { id_cargo: 5, cargo: "Senador", ano: 2018, uf: "MG" };

describe("PECA_MANCHETE e TIPO_COMUM", () => {
  it("toda peça do dicionário da API (api/app/nuvem.py, PECA) tem forma por extenso", () => {
    const py = readFileSync(new URL("../../api/app/nuvem.py", import.meta.url), "utf-8");
    const bloco = py.slice(py.indexOf("PECA = {"), py.indexOf("}", py.indexOf("PECA = {")));
    const pecas = new Set([...bloco.matchAll(/:\s*"([^"]+)"/g)].map((m) => m[1]).concat("jornal"));
    expect(pecas.size).toBeGreaterThan(20);
    for (const p of pecas) expect(PECA_MANCHETE[p], `peça sem forma por extenso: ${p}`).toBeTruthy();
    expect([pecaManchete("jornal"), pecaManchete("rádio/TV")]).toEqual(["jornais", "programas de rádio/TV"]);
  });
  it("trocas de nome: faixas, programas de rádio/TV, brindes, carros de som", () => {
    expect(["faixa", "rádio/TV", "pirulito", "som"].map(pecaManchete)).toEqual(["faixas", "programas de rádio/TV", "brindes", "carros de som"]);
    expect(Object.values(PECA_MANCHETE).filter((f) => / e /.test(f))).toEqual(["marketing e criação"]);
  });
  it("rótulos dos tipos em linguagem comum", () => {
    expect([FIS, DIG, AV].map((t) => tipoComum(t).frase)).toEqual(["material impresso e de rua", "internet", "rádio, TV e vídeo"]);
    expect([FIS, DIG, AV].map((t) => tipoComum(t).legenda)).toEqual(["Impresso e de rua", "Internet", "Rádio, TV e vídeo"]);
  });
  it("nenhuma expressão serve ao mesmo tempo para uma peça e para um tipo", () => {
    const tipos = new Set(Object.values(TIPO_COMUM).flatMap((t) => [t.frase, t.em.replace(/^(em|na|no) /, ""), t.legenda])
      .map((s) => s.toLowerCase()));
    for (const forma of Object.values(PECA_MANCHETE)) expect(tipos.has(forma.toLowerCase()), forma).toBe(false);
  });
});

describe("UF_COM_PREPOSICAO e noEstado", () => {
  it("as 27 UFs com a preposição certa; presidente sem estado", () => {
    const esperado: Record<string, string> = {
      AC: "no Acre", AL: "em Alagoas", AP: "no Amapá", AM: "no Amazonas", BA: "na Bahia", CE: "no Ceará", DF: "no Distrito Federal",
      ES: "no Espírito Santo", GO: "em Goiás", MA: "no Maranhão", MT: "em Mato Grosso", MS: "em Mato Grosso do Sul", MG: "em Minas Gerais",
      PA: "no Pará", PB: "na Paraíba", PR: "no Paraná", PE: "em Pernambuco", PI: "no Piauí", RJ: "no Rio de Janeiro",
      RN: "no Rio Grande do Norte", RS: "no Rio Grande do Sul", RO: "em Rondônia", RR: "em Roraima", SC: "em Santa Catarina",
      SP: "em São Paulo", SE: "em Sergipe", TO: "no Tocantins",
    };
    expect(Object.keys(esperado)).toHaveLength(27);
    expect(UF_COM_PREPOSICAO).toEqual(esperado);
    for (const [uf, texto] of Object.entries(esperado)) expect(noEstado(uf)).toBe(` ${texto}`);
    expect([noEstado("BR"), noEstado(null)]).toEqual(["", ""]);
  });
});

describe("numerosDestaque e parteDosGastos", () => {
  it("total curto (mil, milhões), parte inteira e cor pelo tipo de maior valor", () => {
    expect(numerosDestaque(dilma().tipos, dilma().total, dilma().despesas)).toEqual({ total: "R$ 444 mil", parte: "11%", grupo: FIS });
    const gov = governador();
    expect(numerosDestaque(gov.tipos, gov.total, gov.despesas)).toEqual({ total: "R$ 12 milhões", parte: "50%", grupo: AV });
    const net = caso([peca("Facebook", [[DIG, 60_000]]), peca("santinho", [[FIS, 40_000]])]);
    expect(numerosDestaque(net.tipos, net.total, net.despesas).grupo).toBe(DIG);
  });
  it("abaixo de 1%: 'menos de 1%'; sem total de despesas, o número 2 não aparece (null)", () => {
    const d = dilma();
    expect(numerosDestaque(d.tipos, d.total, d.total * 300).parte).toBe("menos de 1%");
    expect(numerosDestaque(d.tipos, d.total, 0).parte).toBeNull();
    expect(parteDosGastos(44_428_051, 416_577_401)).toBe("11%");      // 10,67%
    expect(parteDosGastos(4, 1_000)).toBe("menos de 1%");              // 0,4%
    expect(parteDosGastos(5, 1_000)).toBe("1%");                       // 0,5% arredonda para 1
    expect(parteDosGastos(996, 1_000)).toBe("100%");
    expect(parteDosGastos(1, 0)).toBeNull();
  });
  it("empate entre tipos: física, audiovisual, digital", () => {
    const c = caso([peca("Facebook", [[DIG, 50_000]]), peca("jingle", [[AV, 50_000]])]);
    expect(tipoDominante(c.tipos)).toBe(AV);
    expect(tiposPorValor(c.tipos).map((t) => t.grupo)).toEqual([AV, DIG]);
  });
});

describe("mediana", () => {
  it("como a median() do DuckDB: ímpar, o do meio; par, a média dos dois do meio", () => {
    expect([mediana([3, 1, 2]), mediana([4, 1, 3, 2]), mediana([0.5]), mediana([])]).toEqual([2, 2.5, 0.5, null]);
  });
});

describe("tipica: sem a própria campanha nos grupos pequenos", () => {
  // grupo senador MG 2018 inventado: a campanha 1 (a "Dilma") e mais N, com a parcela física de cada uma
  const parcelas = (fisicas: number[], o: Partial<LinhaParcelas> = {}): LinhaParcelas[] => fisicas.map((f, i) => ({
    id_candidatura: i + 1, ano: 2018, id_cargo: 5, cargo: "Senador", uf: "MG",
    propaganda_fisica: f, propaganda_audiovisual: 0, propaganda_digital: 1 - f, ...o }));
  const dilma1 = { ...senadorMG, id_candidatura: 1 };
  const refDe = (ps: LinhaParcelas[], o: Partial<LinhaReferencia> = {}) => [ref({ campanhas: ps.length, mediana: 0.7, ...o })];
  it("número par de outras campanhas: a média das duas do meio; n = o grupo menos 1", () => {
    const ps = parcelas([0.9, 0.5, 0.6, 0.7, 0.8]);                      // sem a 1: 0,5 0,6 0,7 0,8
    const t = tipica(refDe(ps), dilma1, FIS, ps);
    expect([t?.campanhas, t?.semAPropria]).toEqual([4, true]);
    expect(t?.mediana).toBeCloseTo(0.65, 12);
  });
  it("número ímpar de outras campanhas: a do meio", () => {
    const ps = parcelas([0.9, 0.2, 0.6, 0.4]);                           // sem a 1: 0,2 0,4 0,6
    expect(tipica(refDe(ps), dilma1, FIS, ps)).toEqual({ mediana: 0.4, campanhas: 3, semAPropria: true });
  });
  it("campanha ausente de 'parcelas': a referencia com o grupo inteiro, como antes", () => {
    const ps = parcelas([0.9, 0.5, 0.6, 0.7, 0.8]);
    expect(tipica(refDe(ps), { ...senadorMG, id_candidatura: 99 }, FIS, ps)).toEqual({ mediana: 0.7, campanhas: 5, semAPropria: false });
    expect(tipica(refDe(ps), senadorMG, FIS, ps)?.semAPropria).toBe(false);                     // sem id: idem
  });
  it("limite: 3 outras campanhas comparam; 2 não (nem marca, nem frase)", () => {
    const quatro = parcelas([0.9, 0.2, 0.6, 0.4]), tres = parcelas([0.9, 0.2, 0.6]);
    expect(tipica(refDe(quatro), dilma1, FIS, quatro)?.campanhas).toBe(3);
    expect(tipica(refDe(tres), dilma1, FIS, tres)).toBeNull();
    expect(tipica(refDe(tres), { ...senadorMG, id_candidatura: 99 }, FIS, tres)?.campanhas).toBe(3);   // ausente: grupo inteiro
  });
  it("grupos de 30 ou mais ficam com a referencia, mesmo com a campanha em 'parcelas'", () => {
    const ps = parcelas(Array.from({ length: 30 }, (_, i) => i / 30));
    expect(tipica(refDe(ps), dilma1, FIS, ps)).toEqual({ mediana: 0.7, campanhas: 30, semAPropria: false });
    expect([grupoPequeno(refDe(ps), senadorMG), grupoPequeno(refDe(ps.slice(1)), senadorMG), grupoPequeno(null, senadorMG)]).toEqual([false, true, false]);
  });
  it("presidente: o grupo é o país (BR), sem a própria campanha", () => {
    const p = { id_cargo: 1, cargo: "Presidente", ano: 2022, uf: null, id_candidatura: 1 };
    const ps = parcelas([0.1, 0.3, 0.5, 0.2, 0.6], { ano: 2022, id_cargo: 1, cargo: "Presidente", uf: "BR" });
    const refs = [ref({ id_cargo: 1, ano: 2022, uf: "BR", grupo: FIS, mediana: 0.3, campanhas: 5 })];
    expect(tipicasPorTipo(refs, p, ps)[FIS]?.mediana).toBeCloseTo(0.4, 12);   // sem a 1: 0,2 0,3 0,5 0,6
  });
  it("o limite de grupo pequeno é o mesmo na q9.sql e na lib", () => {
    const sql = readFileSync(new URL("../../api/app/analises/q9.sql", import.meta.url), "utf-8");
    const limite = sql.match(/QUALIFY count\(\*\) OVER \(PARTITION BY ano, id_cargo, uf\) < (\d+)/);
    expect(Number(limite?.[1])).toBe(LIMIAR_GRUPO_PEQUENO);
  });
});

describe("temDespesaDupla", () => {
  it("Dilma: as peças de impresso e de rua somam 36 despesas, o tipo tem 34: a nota aparece", () => {
    const d = dilma(), t = tabelaPecas(d.tipos, d.pecas, d.total);
    expect([t[0].linhas.reduce((s, l) => s + l.despesas, 0), t[0].despesas]).toEqual([36, 34]);
    expect(temDespesaDupla(t)).toBe(true);
    expect(NOTA_DESPESA_DUPLA).toBe("Uma despesa que cita mais de uma peça é contada em cada uma.");
  });
  it("sem despesa dupla: não aparece", () => {
    const c = caso([peca("santinho", [[FIS, 60]], { despesas: 2 }), peca("adesivo", [[FIS, 40]], { despesas: 3 })],
      { categorias: [{ origem: "Publicidade por materiais impressos", grupo: FIS, lancamentos: 5, centavos: 100 }] });
    expect(temDespesaDupla(tabelaPecas(c.tipos, c.pecas, c.total))).toBe(false);
  });
});

describe("parteTabela", () => {
  it("uma casa decimal; abaixo de 0,1%, '< 0,1%'", () => {
    expect([parteTabela(0.2163), parteTabela(0.001), parteTabela(0.00099), parteTabela(0), parteTabela(1)]).toEqual(["21,6%", "0,1%", "< 0,1%", "0,0%", "100,0%"]);
  });
});

describe("tabelaPecas", () => {
  it("Dilma: agrupada por tipo, grupos e linhas em ordem decrescente, nomes por extenso", () => {
    const d = dilma();
    const t = tabelaPecas(d.tipos, d.pecas, d.total);
    expect(t.map((x) => [x.rotulo, parteTabela(x.parte)])).toEqual([["Impresso e de rua", "84,0%"], ["Internet", "16,0%"]]);
    expect(t[0].linhas.map((l) => [l.nome, parteTabela(l.parte)])).toEqual([
      ["adesivos", "32,1%"], ["panfletos", "21,6%"], ["santinhos", "20,0%"], ["bótons", "9,2%"], ["carros de som", "0,8%"], ["faixas", "0,2%"]]);
  });
  it("peça em dois tipos aparece nos dois grupos, com o valor e as despesas de cada um; '< 0,1%'", () => {
    const gov = governador();
    const t = tabelaPecas(gov.tipos, [peca("rádio/TV", [[AV, 373_850_000], [FIS, 4_218]], { despesas: 7,
      por_tipo: [{ grupo: AV, centavos: 373_850_000, despesas: 6 }, { grupo: FIS, centavos: 4_218, despesas: 1 }] }), ...gov.pecas.slice(1)], gov.total);
    const radio = t.flatMap((x) => x.linhas.filter((l) => l.nome === "programas de rádio/TV").map((l) => [x.grupo, l.centavos, l.despesas, parteTabela(l.parte)]));
    expect(radio).toEqual([[AV, 373_850_000, 6, "31,1%"], [FIS, 4_218, 1, "< 0,1%"]]);
    expect(t[1].linhas.at(-1)!.nome).toBe("programas de rádio/TV");
  });
  it("detalhe: os formatos com % ou a explicação; genérica marcada", () => {
    const c = caso([
      peca("adesivo", [[FIS, 100]], { detalhes: [{ termo: "praguinha", centavos: 48 }, { termo: "adesivo", centavos: 41 }, { termo: "adesivo para-choque", centavos: 11 }] }),
      peca("Facebook", [[DIG, 50]], { explicacao: "Facebook, Instagram e WhatsApp" }), peca("impressos", [[FIS, 30]], g),
    ]);
    const linhas = tabelaPecas(c.tipos, c.pecas, c.total).flatMap((x) => x.linhas).map((l) => [l.nome, l.detalhe, l.generico]);
    expect(linhas).toEqual([
      ["adesivos", "praguinha 48%, adesivo 41%, para-choque 11%", false], ["material impresso", null, true],
      ["anúncios no Facebook", "Facebook, Instagram e WhatsApp", false]]);
  });
});

describe("cabeçalhos dos grupos das tabelas", () => {
  it("totais oficiais do tipo, iguais nas duas tabelas; a soma dos cabeçalhos é o total de propaganda", () => {
    for (const c of [dilma(), governador(), prefeito(), vereador()]) {
      const pecas = tabelaPecas(c.tipos, c.pecas, c.total), cats = tabelaCategorias(c.a, c.tipos);
      expect(pecas.reduce((s, g) => s + g.centavos, 0)).toBe(c.total);
      expect(cats.reduce((s, g) => s + g.centavos, 0)).toBe(c.total);
      expect(pecas.map((g) => [g.grupo, g.despesas, g.centavos])).toEqual(cats.map((g) => [g.grupo, g.despesas, g.centavos]));
      for (const g of pecas) expect(g.linhas.reduce((s, l) => s + l.centavos, 0)).toBe(g.centavos);   // as linhas fecham o cabeçalho
    }
    expect(tabelaCategorias(analise(dilma()), dilma().tipos).map((g) => [g.rotulo, g.despesas, g.centavos]))
      .toEqual([["Impresso e de rua", 34, 37_316_470], ["Internet", 2, 7_111_581]]);
  });
});

describe("tabelaCategorias e totalTabela", () => {
  it("Dilma: categorias do TSE no mesmo formato, rótulo curto e classificação original embaixo", () => {
    const a = analise(dilma());
    const t = tabelaCategorias(a, composicaoPorTipo(a));
    expect(t.map((x) => x.rotulo)).toEqual(["Impresso e de rua", "Internet"]);
    expect(t[0].linhas.map((l) => [l.nome, l.detalhe, l.despesas, parteTabela(l.parte)])).toEqual([
      ["Materiais impressos", "Publicidade por materiais impressos", 28, "65,5%"], ["Adesivos", "Publicidade por adesivos", 4, "16,7%"],
      ["Jornais e revistas", "Publicidade por jornais e revistas", 1, "1,0%"], ["Carros de som", "Publicidade por carros de som", 1, "0,8%"]]);
    const total = totalTabela(a);
    expect([total.despesas, total.centavos, total.parte, sp(total.frase)])
      .toEqual([36, 44_428_051, "10,7% do total", "Total de despesas da campanha: R$ 4.165.774,01, em 10 lançamentos."]);
  });
  it("sem total de despesas: a linha só com despesas e valor, sem a frase", () => {
    const a = analisar({ lancamentos: 1, total_centavos: 0, propaganda_centavos: 100 }, [{ origem: "Publicidade por adesivos", grupo: FIS, lancamentos: 1, centavos: 100 }]);
    if (a.estado !== "com_propaganda") throw new Error("caso sem propaganda");
    expect(totalTabela(a)).toEqual({ despesas: 1, centavos: 100, parte: null, frase: null });
  });
});

describe("mostrarNuvem", () => {
  it("só com 4 ou mais peças específicas", () => {
    const tres = [peca("adesivo", [[FIS, 1]]), peca("santinho", [[FIS, 1]]), peca("bandeira", [[FIS, 1]]), peca("impressos", [[FIS, 9]], g)];
    expect(mostrarNuvem(tres)).toBe(false);
    expect(mostrarNuvem([...tres, peca("panfleto", [[FIS, 1]])])).toBe(true);
  });
});
