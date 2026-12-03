import { describe, expect, it } from "vitest";
import type { LinhaLegenda } from "../src/lib/legenda";
import { agrupar, candidatoNaPaleta, filtrarPaleta, indicePaleta } from "../src/lib/paleta";
import { anoNaLegenda, casasDosCortes, conjunto, escalaDoMaior, dinheiroTotal, doCargo, faixasFixas, legendaPorUf, medirLegenda, rankingPartidos, resumoCamadas, seloUf, situacaoComparativo } from "../src/lib/mapa";
import {
  censoDoAno, classe, compararComReferencia, composicaoEleitorado, corMunicipio, correlacao, distribuicao, extremosAbstencao, reguaIndicador, enquadrar, formatarIndicador, indicadorNoCenso, indicadoresDoCenso, indicadoresPorMunicipio, lerCorrelacao, mediaPonderada, nomeProprio, posicao, quantis,
  rotulosFaixas, serieAbstencao, somarParticipacao, taxaDe, tendencia, type LinhaParticipacao,
} from "../src/lib/abstencao";
import { aproximar, arrastar, centrarLupa, LUPA_INICIAL, LUPA_MAX, TELA } from "../src/lib/lupa";
import { lerFicha, naRegua, posicionarDica } from "../src/lib/dica";
import { anosDoEixo, naLinhaDoTempo, rotulosPartido } from "../src/lib/carreira";
import type { CarreiraItem } from "../src/lib/types";
import { destacarBusca, normalizarBusca } from "../src/lib/busca";
import { fotoDaBusca, fotoDaPessoa, fotoDoPerfil, urlFoto } from "../src/lib/foto-candidato";
import { compacto, curto, iniciais, pctSinal, reais, textoVotos } from "../src/lib/format";
import {
  MEDIDAS, contarNaMedida, grauDoEleito, linhasNiveis, medidaDe, parteNaMedida, perfilEleitos, perfilPopulacao, porMunicipio, predominante, rotuloNivel,
  separarEleitos, type EleitoInstrucao, type LinhaEleitosInstrucao, type LinhaPopulacaoInstrucao, type LinhaPrefeito,
} from "../src/lib/instrucao";
import { colunasSucessoP8, entradaDoTopo, fontesPorResultado, fraseP8, ligacaoP8, privadosNosAnos, p8DaCidade, type LinhaCidadeP8, sucessoDaCidade, prefeitoDaCidade, type LinhaCidadeSucesso, type LinhaCidadePrefeito, gruposP8, maioriaPublica, partePublica, partePublicaNosAnos, setaPP, tipicosP8, topoDaRegua, vezesMais } from "../src/lib/financiamento";
import {
  respostaSucesso, resumoCampanhas, semPrestacao, SEM_PRESTACAO, contarFaixas, deCada100, sucessoPorFaixa, sucessoTresGrupos, type LinhaSucesso, medianasPorCargo, porAno, porPartido, porUf, somar, type LinhaFaixa, type LinhaFontes, type LinhaMediana,
} from "../src/lib/financiamento";

describe("format", () => {
  it("abrevia números e gera iniciais", () => {
    expect(compacto(629200)).toBe("629,2 mil");
    expect(compacto(3700000)).toBe("3,7 mi");
    expect(iniciais("MARIA DA SILVA")).toBe("MS");
    expect(pctSinal(0.25)).toBe("+25%");
    expect(pctSinal(-0.555, 1)).toBe("−55,5%");
    expect(pctSinal(-0.004)).toBe("0%");
  });
});

describe("financiamento (pergunta 8)", () => {
  const fo = (o: Partial<LinhaFontes>): LinhaFontes => ({
    ano: 2022, cargo: "Deputado federal", uf: "MG", partido: "PT", eleito: false, candidaturas: 10, com_receita: 8,
    fundo_eleitoral: 600, fundo_partidario: 100, doacoes_pessoas: 200, recursos_proprios: 100, outros_privados: 0, ...o,
  });
  const linhas = [fo({}), fo({ uf: "PE", partido: "PL", eleito: true, fundo_eleitoral: 0, fundo_partidario: 0 }), fo({ ano: 2024, cargo: "Vereador" })];

  it("soma as fontes e separa público de privado", () => {
    const s = somar(linhas, { ano: 2022, uf: "MG" });
    expect(s.total).toBe(1000);
    expect(s.publico).toBe(700);
    expect(s.privado).toBe(300);
    expect(s.candidaturas).toBe(10);
    expect(somar(linhas, { ano: 2022 }).total).toBe(1300);
  });
  it("agrupa por ano e por partido (maior primeiro)", () => {
    expect(porAno(linhas, { cargo: "Vereador" }).map((a) => a.soma.total)).toEqual([0, 1000]);
    expect(porPartido(linhas, { ano: 2022 }).map((p) => p.partido)).toEqual(["PT", "PL"]);
  });
  it("compara estados pelo % público, sem a campanha nacional", () => {
    const l = [...linhas, fo({ uf: "BR", cargo: "Presidente" })];
    const u = porUf(l, { ano: 2022 });
    expect(u.map((x) => x.uf)).toEqual(["MG", "PE"]);
    expect(u[0].soma.publico).toBe(700);
  });
  it("calcula a taxa de eleição por faixa de dinheiro público", () => {
    const su = (o: Partial<LinhaSucesso>): LinhaSucesso => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", faixa: 4, candidaturas: 100, eleitos: 22, publico_min: 200000, publico_max: 3000000, ...o });
    const r = sucessoPorFaixa([su({}), su({ uf: "PE", candidaturas: 100, eleitos: 18 }), su({ faixa: 0, candidaturas: 50, eleitos: 0, publico_min: 0, publico_max: 0 })], { ano: 2022 });
    expect(r).toHaveLength(5);
    expect(r[4].taxa).toBeCloseTo(0.2);
    expect(r[0].taxa).toBe(0);
    expect(r[2].candidaturas).toBe(0);
  });
  it("junta as faixas em nada / pouco / muito", () => {
    const su = (o: Partial<LinhaSucesso>): LinhaSucesso => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", faixa: 1, candidaturas: 100, eleitos: 1, publico_min: 1, publico_max: 2, ...o });
    const g = sucessoTresGrupos([su({ faixa: 0, eleitos: 0 }), su({}), su({ faixa: 2 }), su({ faixa: 3, eleitos: 4 }), su({ faixa: 4, eleitos: 22 })], { ano: 2022 });
    expect(g.nada.taxa).toBe(0);
    expect(g.pouco.candidaturas).toBe(300);
    expect(g.pouco.taxa).toBeCloseTo(0.02);
    expect(g.muito.taxa).toBeCloseTo(0.22);
  });
  it("divide em 100 sem sobrar nem faltar", () => {
    expect(deCada100([1, 1, 1])).toEqual([34, 33, 33]);
    expect(deCada100([600, 100, 200, 100, 0])).toEqual([60, 10, 20, 10, 0]);
    expect(deCada100([0, 0]).reduce((a, b) => a + b, 0)).toBe(0);
  });
  it("conta faixas e filtra eleitos", () => {
    const fx = (o: Partial<LinhaFaixa>): LinhaFaixa => ({ ano: 2022, cargo: "Senador", uf: "RJ", eleito: false, faixa: "so_publico", candidaturas: 3, ...o });
    const l = [fx({}), fx({ faixa: "sem_receita", candidaturas: 1 }), fx({ eleito: true, faixa: "mais_privado", candidaturas: 2 })];
    expect(contarFaixas(l, { ano: 2022 }).total).toBe(6);
    expect(contarFaixas(l, { ano: 2022 }, true).porFaixa.mais_privado).toBe(2);
  });
  it("usa a linha sem UF para 'todas as UFs' nas medianas", () => {
    const m = (o: Partial<LinhaMediana>): LinhaMediana => ({ ano: 2024, cargo: "Vereador", uf: null, eleito: true, candidaturas: 5, mediana_total: 20000, mediana_publico: 12000, mediana_pct_publico: 0.6, ...o });
    const l = [m({}), m({ eleito: false, mediana_total: 2000 }), m({ uf: "MG", mediana_total: 1 }), m({ cargo: "Prefeito" })];
    const r = medianasPorCargo(l, 2024);
    expect(r.map((x) => x.cargo)).toEqual(["Prefeito", "Vereador"]);
    expect(r[1].eleito?.mediana_total).toBe(20000);
    expect(r[1].naoEleito?.mediana_total).toBe(2000);
  });
});

describe("destacarBusca", () => {
  const marcado = (nome: string, q: string) => destacarBusca(nome, q).filter((t) => t.casou).map((t) => t.texto).join("|");

  it("normaliza como a API", () => {
    expect(normalizarBusca("  João, do Comércio! ")).toBe("joao do comercio");
  });
  it("marca o trecho contínuo ignorando acento e caixa", () => {
    expect(destacarBusca("JOÃO DO COMÉRCIO", "joao do com")).toEqual([
      { texto: "JOÃO DO COM", casou: true },
      { texto: "ÉRCIO", casou: false },
    ]);
    expect(marcado("MARIA DA SILVA SANTOS", "silva san")).toBe("SILVA SAN");
  });
  it("atravessa pontuação", () => {
    expect(marcado("DR. LULA PEREIRA", "dr lula")).toBe("DR. LULA");
  });
  it("só casa no início de palavra e na ordem", () => {
    expect(marcado("CELULAR", "lula")).toBe("");
    expect(marcado("MARIA DA SILVA", "maria silva")).toBe("");
    expect(destacarBusca("MARIA DA SILVA", "maria silva")).toEqual([{ texto: "MARIA DA SILVA", casou: false }]);
  });
});

describe("urlFoto", () => {
  it("monta a rota da API pela chave (ano, ue, sequencial)", () => {
    expect(urlFoto({ ano: 2022, ue: "RR", sequencial: "230001604255" })).toBe("/api/fotos/2022/RR/230001604255?tam=mini");
    expect(urlFoto({ ano: 2024, ue: "54038", sequencial: "1" }, "ficha")).toBe("/api/fotos/2024/54038/1?tam=ficha");
  });
  it("sem chave ou antes de 2018 não pede foto", () => {
    expect(urlFoto({ ano: 2016, ue: "MG", sequencial: "1" })).toBeNull();
    expect(urlFoto({ ano: 2022, ue: "MG" })).toBeNull();
    expect(urlFoto({ ano: 2022, ue: null, sequencial: "1" })).toBeNull();
  });
});

describe("fotoDaPessoa", () => {
  it("a mesma rota para a pessoa, qualquer que seja a candidatura", () => {
    expect(fotoDaPessoa({ id_candidato: 7, ultimo_ano: 2022 })).toBe("/api/candidatos/7/foto?tam=mini");
    expect(fotoDaBusca({ id_candidato: 7, ultimo_ano: 2024 }, "ficha")).toBe("/api/candidatos/7/foto?tam=ficha");
  });
  it("sem pessoa ou sem candidatura de 2018 em diante, sem foto", () => {
    expect(fotoDaPessoa({ id_candidato: null, ultimo_ano: 2022 })).toBeNull();
    expect(fotoDaPessoa({ id_candidato: 7, ultimo_ano: 2016 })).toBeNull();
    expect(fotoDaPessoa({ id_candidato: 7 })).toBe("/api/candidatos/7/foto?tam=mini");   // sem o último ano, a API decide
  });
  it("no perfil, pela candidatura mais recente da carreira", () => {
    expect(fotoDoPerfil(3, [{ ano: 2014 }, { ano: 2018 }])).toBe("/api/candidatos/3/foto?tam=ficha");
    expect(fotoDoPerfil(3, [{ ano: 2010 }])).toBeNull();
    expect(fotoDoPerfil(3, [])).toBeNull();
  });
});

describe("naLinhaDoTempo", () => {
  const c = (o: Partial<CarreiraItem>): CarreiraItem => ({
    id_candidatura: 1, ano: 2020, cargo: "Vereador", id_cargo: 13, nivel: 1, eh_titular: true, uf: "MG", municipio: null, partido: "PT",
    nome_urna: null, numero_urna: null, ue: "MG", sequencial: "1", tipo_eleicao: "ORDINARIA", resultado: "ELEITO", eleito: true, disputou: true, votos_1t: 0, ...o,
  });

  it("inclui vice-prefeito entre vereador e prefeito e deixa outros vices de fora", () => {
    const r = naLinhaDoTempo([
      c({ id_candidatura: 3, ano: 2024, id_cargo: 11 }),
      c({ id_candidatura: 2, ano: 2020, id_cargo: 12, eh_titular: false }),
      c({ id_candidatura: 1, ano: 2016, id_cargo: 13 }),
      c({ id_candidatura: 4, ano: 2022, id_cargo: 4, eh_titular: false }),
    ]);
    expect(r.map((x) => [x.id_candidatura, x.nivel])).toEqual([[1, 1], [2, 2], [3, 3]]);
  });
  it("descarta suplementar e quem não disputou", () => {
    expect(naLinhaDoTempo([c({ tipo_eleicao: "SUPLEMENTAR" }), c({ disputou: false })])).toEqual([]);
  });
});

describe("anosDoEixo", () => {
  it("vai de 1998 à última eleição da base (2026), de dois em dois", () => {
    const a = anosDoEixo([2010, 2026]);
    expect([a[0], a[a.length - 1], a.length]).toEqual([1998, 2026, 15]);
    expect(anosDoEixo([])).toEqual(anosDoEixo([2002]));
  });
  it("estica até um ano da carreira posterior à base", () => {
    expect(anosDoEixo([2030]).at(-1)).toBe(2030);
  });
});

describe("rotulosPartido", () => {
  it("uma etiqueta por ponto e partido, empilhando as que se sobrepõem", () => {
    const r = rotulosPartido([{ x: 100, partido: "REPUBLICANOS" }, { x: 140, partido: "PT" }, { x: 140, partido: "PT" }, { x: 300, partido: null }], 10);
    expect(r.map((e) => [e.partido, e.linha])).toEqual([["REPUBLICANOS", 0], ["PT", 1]]);
  });
  it("lado a lado quando há espaço e sem passar dos limites", () => {
    const r = rotulosPartido([{ x: 0, partido: "PT" }, { x: 200, partido: "PSD" }], 10, { min: 0, max: 210 });
    expect(r.map((e) => e.linha)).toEqual([0, 0]);
    expect(r[0].x - r[0].largura / 2).toBe(0);
    expect(r[1].x + r[1].largura / 2).toBe(210);
    expect(r[0].xPonto).toBe(0);
  });
});

describe("resumoCampanhas", () => {
  const cand = (o: Partial<CarreiraItem>): CarreiraItem => ({
    id_candidatura: 1, ano: 2024, cargo: "Vereador", id_cargo: 13, nivel: 1, eh_titular: true, uf: "MG", municipio: null, partido: "PT",
    nome_urna: null, numero_urna: null, ue: "MG", sequencial: "1", tipo_eleicao: "ORDINARIA", resultado: "ELEITO", eleito: true, disputou: true, votos_1t: 0, ...o,
  });
  const rec = (publica: number, privada: number) => ({
    id_candidatura: 1, publica, privada, total: publica + privada, pct_publica: null, mediana_pct_publica_cargo: null,
    fundo_eleitoral: publica, fundo_partidario: 0, doacoes_pessoas: privada, recursos_proprios: 0, outros_privados: 0,
  });

  it("uma linha por campanha, na ordem recebida, com a parte pública de cada R$ 100", () => {
    const r = resumoCampanhas([
      { c: cand({ id_candidatura: 2, ano: 2024 }), r: rec(300, 100) },
      { c: cand({ id_candidatura: 1, ano: 2020, eleito: false }), r: rec(0, 0) },
      { c: cand({ id_candidatura: 3, ano: 2018 }), r: null },
    ]);
    expect(r.map((x) => [x.id, x.total, x.publicoDe100, x.eleito])).toEqual([[2, 400, 75, true], [1, 0, 0, false], [3, null, 0, true]]);
  });
});

describe("respostaSucesso", () => {
  const grupo = (chave: "nada" | "pouco" | "muito", candidaturas: number, eleitos: number) => ({ chave, candidaturas, eleitos, taxa: candidaturas ? eleitos / candidaturas : 0 });
  it("compara 'muito' com 'nada' e diz quantas vezes mais", () => {
    const r = respostaSucesso({ nada: grupo("nada", 100, 10), pouco: grupo("pouco", 100, 12), muito: grupo("muito", 100, 30) });
    expect(r.curta).toBe("Sim.");
    expect(r.base.chave).toBe("nada");
    expect(r.vezes).toBeCloseTo(3);
  });
  it("sem ninguém em 'nada', compara com 'pouco'; diferença pequena não é 'sim'", () => {
    const r = respostaSucesso({ nada: grupo("nada", 0, 0), pouco: grupo("pouco", 100, 20), muito: grupo("muito", 100, 22) });
    expect(r.base.chave).toBe("pouco");
    expect(r.curta).toBe("Sem diferença clara.");
    expect(respostaSucesso({ nada: grupo("nada", 100, 0), pouco: grupo("pouco", 100, 0), muito: grupo("muito", 100, 5) }).vezes).toBeNull();
  });
});

describe("mapa", () => {
  const fo = (o: Partial<LinhaFontes>): LinhaFontes => ({
    ano: 2022, cargo: "Deputado federal", uf: "MG", partido: "PT", eleito: false, candidaturas: 1, com_receita: 1,
    fundo_eleitoral: 0, fundo_partidario: 0, doacoes_pessoas: 0, recursos_proprios: 0, outros_privados: 0, ...o,
  });
  const le = (o: Partial<LinhaLegenda>): LinhaLegenda => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", numero: 13, partido: "PT", votos_nominais: 90, votos_legenda: 10, eleitos: 0, ...o });

  it("legendaPorUf: soma partidos do estado e ignora outros anos", () => {
    const r = legendaPorUf([le({}), le({ partido: "PL", votos_nominais: 70, votos_legenda: 30 }), le({ uf: "AP", votos_legenda: 50, votos_nominais: 50 }), le({ ano: 2018, votos_legenda: 1000 })], 2022);
    expect(r).toEqual([{ uf: "AP", valor: 0.5, base: 100 }, { uf: "MG", valor: 0.2, base: 200 }]);
    expect(legendaPorUf([le({ votos_legenda: 0, votos_nominais: 0 })], 2022)).toEqual([]);
  });

  it("conjunto: média ponderada pela base", () => {
    expect(conjunto([{ uf: "MG", valor: 0.5, base: 300 }, { uf: "AP", valor: 0.1, base: 100 }])).toEqual({ uf: "todos", valor: 0.4, base: 400 });
    expect(conjunto([])).toBeNull();
  });

  it("anoNaLegenda: o mesmo ano ou o mais perto do mesmo tipo de eleição", () => {
    const anos = [2018, 2020, 2022, 2024];
    expect(anoNaLegenda(2022, anos)).toBe(2022);
    expect(anoNaLegenda(2012, anos)).toBe(2020);
    expect(anoNaLegenda(2010, anos)).toBe(2018);
    expect(anoNaLegenda(2016, [2018, 2022])).toBe(2018);   // sem municipal: o mais perto
    expect(anoNaLegenda(2012, [])).toBeUndefined();
  });

  it("doCargo: recorta só as eleições gerais", () => {
    const ls = [le({}), le({ cargo: "Deputado estadual" }), le({ ano: 2024, cargo: "Vereador" })];
    expect(doCargo(ls, "ambos")).toHaveLength(3);
    expect(doCargo(ls, "estadual").map((l) => l.cargo)).toEqual(["Deputado estadual", "Vereador"]);
  });

  it("medirLegenda: parte da legenda sobre todos os votos; com partido, a dele sobre os votos de legenda", () => {
    const ls = [le({}), le({ partido: "PL", votos_nominais: 70, votos_legenda: 30 }), le({ uf: "AP", votos_legenda: 50, votos_nominais: 50 })];
    expect(medirLegenda(ls, { ano: 2022, uf: "MG" })).toEqual({ valor: 0.2, legenda: 40, total: 200 });
    expect(medirLegenda(ls, { ano: 2022, uf: "MG", partido: "PL" })).toEqual({ valor: 0.75, legenda: 30, total: 40 });
    expect(medirLegenda(ls, { ano: 2022 }).total).toBe(300);
    expect(medirLegenda(ls, { ano: 2022, uf: "AP", partido: "PL" }).valor).toBeNull();   // não disputou: sem dado, não zero
    expect(medirLegenda(ls, { ano: 2018 }).valor).toBeNull();
  });

  it("rankingPartidos: maior legenda primeiro, sem quem não teve voto de legenda", () => {
    const r = rankingPartidos([le({}), le({ partido: "PL", votos_nominais: 70, votos_legenda: 30 }), le({ partido: "NOVO", votos_legenda: 0 })], { ano: 2022 });
    expect(r).toEqual([{ partido: "PL", legenda: 30, valor: 0.75 }, { partido: "PT", legenda: 10, valor: 0.25 }]);
  });

  it("faixasFixas e casasDosCortes: passos redondos até o maior valor", () => {
    expect(faixasFixas(0.14)).toEqual([0.03, 0.06, 0.09, 0.12]);
    expect(faixasFixas(0.1)).toEqual([0.02, 0.04, 0.06, 0.08]);
    expect(faixasFixas(0.012)).toEqual([0.0025, 0.005, 0.0075, 0.01]);
    expect(faixasFixas(0)).toEqual([]);
    expect(casasDosCortes([0.03, 0.06])).toBe(0);
    expect(casasDosCortes([0.0025, 0.005])).toBe(2);
    expect(casasDosCortes([0.025])).toBe(1);
  });

  it("dinheiroTotal: soma todos os anos sem as campanhas nacionais", () => {
    const r = dinheiroTotal([fo({ fundo_eleitoral: 60, doacoes_pessoas: 40 }), fo({ ano: 2024, uf: "PE", fundo_partidario: 50 }), fo({ uf: "BR", cargo: "Presidente", fundo_eleitoral: 1000 })]);
    expect(r).toEqual({ total: 150, publico: 110, anos: [2022, 2024] });
    expect(dinheiroTotal([])).toBeNull();
  });
});

const pa = (o: Partial<LinhaParticipacao>): LinhaParticipacao => ({ id_municipio: 1, ano: 2012, aptos: 100, comparecimento: 80, abstencoes: 20, brancos: 2, nulos: 3, ...o });

describe("somarParticipacao", () => {
  it("taxa do conjunto é abstenções / aptos, não a média das taxas", () => {
    const t = somarParticipacao([pa({}), pa({ id_municipio: 2, aptos: 900, abstencoes: 90, comparecimento: 810 })]);
    expect(t.aptos).toBe(1000);
    expect(t.taxa).toBeCloseTo(0.11);
    expect(somarParticipacao([]).taxa).toBe(0);
  });
});

describe("serieAbstencao", () => {
  it("uma taxa por ano, só dos municípios pedidos", () => {
    const linhas = [pa({}), pa({ id_municipio: 2, abstencoes: 50 }), pa({ ano: 2008, abstencoes: 10 })];
    expect(serieAbstencao(linhas, new Set([1]))).toEqual([{ ano: 2008, taxa: 0.1 }, { ano: 2012, taxa: 0.2 }]);
    expect(serieAbstencao(linhas, null)[1].taxa).toBeCloseTo(0.35);
  });
});

describe("censoDoAno", () => {
  it("a eleição do ano do Censo e as municipais em volta; nos outros anos, nenhum", () => {
    expect([2008, 2010, 2012].map(censoDoAno)).toEqual([2010, 2010, 2010]);
    expect([2020, 2022, 2024].map(censoDoAno)).toEqual([2022, 2022, 2022]);
    expect([2014, 2016, 2018].map(censoDoAno)).toEqual([undefined, undefined, undefined]);
  });
});

describe("indicadoresDoCenso e indicadorNoCenso", () => {
  it("o Censo 2022 só tem os equivalentes do IBGE, com o rótulo da definição dele", () => {
    expect(indicadoresDoCenso(2010)).toHaveLength(10);
    expect(indicadoresDoCenso(2022)).toEqual([
      { chave: "rdpc", rotulo: "Renda por pessoa" }, { chave: "pmpob", rotulo: "Pobres" },
      { chave: "t_analf18m", rotulo: "Analfabetismo (15 anos ou mais)" }, { chave: "t_med18m", rotulo: "Ensino médio completo (18 ou mais)" },
      { chave: "t_des18m", rotulo: "Desocupação (14 ou mais)" },
    ]);
  });
  it("mantém o pedido se o Censo o tem; senão, o primeiro do Censo", () => {
    expect(indicadorNoCenso("pmpob", 2022)).toBe("pmpob");
    expect(indicadorNoCenso("idhm", 2022)).toBe("rdpc");
    expect(indicadorNoCenso("idhm", 2010)).toBe("idhm");
  });
});

describe("indicadores", () => {
  const ind = indicadoresPorMunicipio([
    { id_municipio: 1, censo: 2010, indicador: "idhm", valor: 0.8 }, { id_municipio: 1, censo: 2010, indicador: "pesotot", valor: 300 },
    { id_municipio: 2, censo: 2010, indicador: "idhm", valor: 0.6 }, { id_municipio: 2, censo: 2010, indicador: "pesotot", valor: 100 },
    { id_municipio: 3, censo: 2010, indicador: "pesotot", valor: 500 },
    { id_municipio: 1, censo: 2022, indicador: "idhm", valor: 0.1 }, { id_municipio: 1, censo: 2022, indicador: "pesotot", valor: 900 },
  ], 2010);
  it("indicadoresPorMunicipio fica só com o Censo pedido", () => {
    expect(ind.get(1)).toEqual({ idhm: 0.8, pesotot: 300 });
  });
  it("mediaPonderada pesa pela população e pula quem não tem o dado", () => {
    expect(mediaPonderada([1, 2, 3], ind, "idhm")).toBeCloseTo(0.75);
    expect(mediaPonderada([3], ind, "idhm")).toBeNull();
  });
  it("formatarIndicador usa a unidade de cada um", () => {
    expect(formatarIndicador("idhm", 0.7)).toBe("0,700");
    expect(formatarIndicador("t_analf18m", 12.34)).toBe("12,3%");
    expect(formatarIndicador("rdpc", 1234.5)).toBe("R$ 1.235");
    expect(formatarIndicador("espvida", 73.25)).toBe("73,3 anos");
  });
});

describe("quantis e classe", () => {
  it("divide em grupos de mesmo tamanho", () => {
    const c = quantis([5, 1, 4, 2, 3, 6], 3);
    expect(c).toEqual([3, 5]);
    expect([1, 2, 3, 4, 5, 6].map((v) => classe(v, c))).toEqual([0, 0, 1, 1, 2, 2]);
    expect(quantis([], 5)).toEqual([]);
  });
});

describe("correlacao e tendencia", () => {
  it("reta perfeita dá r = ±1", () => {
    const p = [1, 2, 3, 4].map((x) => ({ x, y: 10 - 2 * x }));
    expect(correlacao(p)).toBeCloseTo(-1);
    expect(tendencia(p)).toEqual({ a: 10, b: -2 });
  });
  it("sem variação ou com poucos pontos não há correlação", () => {
    expect(correlacao([{ x: 1, y: 1 }, { x: 2, y: 2 }])).toBeNull();
    expect(correlacao([1, 2, 3].map((y) => ({ x: 5, y })))).toBeNull();
    expect(tendencia([1, 2].map((y) => ({ x: 5, y })))).toBeNull();
  });
  it("lerCorrelacao descreve força e sentido", () => {
    expect(lerCorrelacao(-0.6, "IDHM")).toBe("Relação forte: onde IDHM é maior, a abstenção tende a ser menor");
    expect(lerCorrelacao(0.2, "Gini")).toMatch(/^Relação fraca: .* maior$/);
    expect(lerCorrelacao(0.05, "Gini")).toMatch(/^Quase nenhuma/);
  });
});

describe("posicao", () => {
  it("0 no menor, 1 no maior", () => {
    expect(posicao(1, [1, 2, 3])).toBe(0);
    expect(posicao(3, [1, 2, 3])).toBe(1);
    expect(posicao(2, [2])).toBe(0.5);
  });
});

describe("nomeProprio", () => {
  it("capitaliza nomes de municípios", () => {
    expect(nomeProprio("SÃO JOSÉ DO EGITO")).toBe("São José do Egito");
    expect(nomeProprio("PALMEIRA D'OESTE")).toBe("Palmeira D'Oeste");
    expect(nomeProprio("BOM JESUS DOS PERDÕES")).toBe("Bom Jesus dos Perdões");
    expect(nomeProprio("E")).toBe("E");
  });
});

describe("enquadrar", () => {
  it("centraliza a caixa e a ajusta ao lado mais apertado", () => {
    expect(enquadrar([0, 0, 100, 50], 400, 400, 0)).toEqual({ x: 0, y: 100, k: 4 });
    const c = enquadrar([10, 10, 20, 20], 100, 100, 0.25);
    expect(c.k).toBeCloseTo(100 / 15);
  });
});

describe("taxaDe", () => {
  it("abstenções / aptos; null sem linha ou sem eleitorado", () => {
    expect(taxaDe(pa({}))).toBe(0.2);
    expect(taxaDe(undefined)).toBeNull();
    expect(taxaDe(pa({ aptos: 0 }))).toBeNull();
  });
});

describe("rotulosFaixas", () => {
  it("uma faixa a mais que os cortes, abertas nas pontas", () => {
    expect(rotulosFaixas([0.1, 0.2], (v) => `${v * 100}%`)).toEqual(["até 10%", "10%–20%", "20% ou mais"]);
    expect(rotulosFaixas([], String)).toEqual([]);
  });
});

describe("corMunicipio", () => {
  const c = { quintos: [0.1, 0.15, 0.2, 0.25], tercosAbst: [0.12, 0.2], tercosInd: [0.6, 0.7] };
  it("quinto da abstenção ou terço do indicador × terço da abstenção", () => {
    expect(corMunicipio(0.22, 0.65, c, false)).toBe("q3");
    expect(corMunicipio(0.22, 0.65, c, true)).toBe("b12");
    expect(corMunicipio(0.05, 0.9, c, true)).toBe("b20");
  });
  it("sem o dado usado, sem cor", () => {
    expect(corMunicipio(null, 0.7, c, false)).toBe("sem");
    expect(corMunicipio(0.2, undefined, c, true)).toBe("sem");
    expect(corMunicipio(0.2, undefined, c, false)).toBe("q3");   // no corte, já é o quinto de cima
  });
});

describe("lupa", () => {
  it("aproximar mantém parado o ponto do cursor", () => {
    const p = { x: 200, y: 100 };
    const l = aproximar(LUPA_INICIAL, 2, p);
    expect(l.k).toBe(2);
    expect(p.x * l.k + l.x).toBeCloseTo(p.x);
    expect(p.y * l.k + l.y).toBeCloseTo(p.y);
  });
  it("a escala fica entre 1 e o máximo, e afastar até 1 volta ao início", () => {
    expect(aproximar(LUPA_INICIAL, 1000, { x: 0, y: 0 }).k).toBe(LUPA_MAX);
    expect(aproximar(aproximar(LUPA_INICIAL, 3, { x: 300, y: 300 }), 0.01, { x: 0, y: 0 })).toEqual(LUPA_INICIAL);
  });
  it("arrastar não deixa a tela sair do desenho", () => {
    const l = aproximar(LUPA_INICIAL, 2, { x: 0, y: 0 });
    expect(arrastar(l, 5000, 5000)).toEqual({ k: 2, x: 0, y: 0 });
    expect(arrastar(l, -5000, -5000)).toEqual({ k: 2, x: -TELA.larg, y: -TELA.alt });
  });
});

describe("paleta (busca rápida)", () => {
  const indice = indicePaleta([[1, "Belo Horizonte", "MG"], [2, "Belém de Maria", "PE"], [3, "Macapá", "AP"]]);
  const titulos = (busca: string) => filtrarPaleta(indice, busca).map((i) => i.titulo);

  it("indicePaleta: páginas, um estado por UF dos municípios e os municípios com o link do mapa", () => {
    expect(indice.filter((i) => i.tipo === "estado").map((i) => i.titulo)).toEqual(["Amapá", "Minas Gerais", "Pernambuco"]);
    expect(indice.find((i) => i.titulo === "Belo Horizonte")).toEqual({ tipo: "municipio", titulo: "Belo Horizonte", detalhe: "Município · MG", href: "/mapa?uf=MG&mun=1#mapa" });
  });

  it("filtrarPaleta: cada palavra começa uma palavra do título ou do detalhe, sem acento", () => {
    expect(titulos("bel hor")).toEqual(["Belo Horizonte"]);
    expect(titulos("macapa")).toEqual(["Macapá"]);
    expect(titulos("orizonte")).toEqual([]);   // só início de palavra
    expect(titulos("mg")).toEqual(["Minas Gerais", "Belo Horizonte"]);   // pelo detalhe; estados antes, na ordem dos itens
    expect(titulos("")).toEqual([]);
  });

  it("filtrarPaleta: quem começa pelo texto inteiro vem primeiro; limite por grupo", () => {
    expect(titulos("bel")).toEqual(["Belém de Maria", "Belo Horizonte"]);
    expect(filtrarPaleta(indice, "legenda").map((i) => i.titulo)).toEqual(["Mapa do voto de legenda"]);
    expect(filtrarPaleta(indice, "bel", 1).map((i) => i.titulo)).toEqual(["Belém de Maria"]);   // no máximo 1 por grupo
  });

  it("candidatoNaPaleta: nome de urna e a última candidatura", () => {
    const c = { id_candidato: 7, nome_civil: "MARIA DA SILVA", nome_urna: "MARIA", uf: "PE", ultimo_ano: 2022, partido: "PT", ultimo_cargo: "Deputado federal", ultimo_eleito: true };
    expect(candidatoNaPaleta(c)).toEqual({ tipo: "candidato", titulo: "MARIA", detalhe: "Deputado federal · PE · 2022 · PT · eleito", href: "/candidato/7", foto: "/api/candidatos/7/foto?tam=mini" });
    expect(candidatoNaPaleta({ ...c, nome_urna: null, partido: null, ultimo_eleito: false }).detalhe).toBe("Deputado federal · PE · 2022");
    expect(candidatoNaPaleta({ ...c, ultimo_ano: 2016 }).foto).toBeUndefined();   // antes de 2018 o TSE não tem foto
  });

  it("agrupar: na ordem dos grupos, sem grupo vazio", () => {
    const g = agrupar([{ tipo: "candidato", titulo: "X", detalhe: "", href: "/candidato/1" }, ...filtrarPaleta(indice, "bel")]);
    expect(g.map((x) => x.tipo)).toEqual(["municipio", "candidato"]);
  });
});

describe("situacaoComparativo", () => {
  const anosPorCenso = { 2010: [2008, 2010, 2012], 2022: [2020, 2022, 2024] };
  it("fora dos anos de Censo, a camada não existe e o motivo lista os anos de cada um", () => {
    expect(situacaoComparativo({ ano: 2018, anosPorCenso, uf: "PE" })).toEqual({
      disponivel: false, pinta: false,
      motivo: "Os indicadores do Censo só são comparados com as eleições em volta dele: 2008, 2010 e 2012 (Censo 2010) e 2020, 2022 e 2024 (Censo 2022).",
    });
  });
  it("sem estado aberto, guarda a escolha mas não pinta; com estado, pinta", () => {
    expect(situacaoComparativo({ ano: 2012, anosPorCenso })).toMatchObject({ disponivel: true, pinta: false });
    expect(situacaoComparativo({ ano: 2024, anosPorCenso, uf: "RJ" })).toEqual({ disponivel: true, pinta: true, motivo: null });
  });
});

describe("resumoCamadas", () => {
  it("descreve a visão e a camada ligada", () => {
    expect(resumoCamadas({ ver: "abstencao" })).toBe("Abstenção");
    expect(resumoCamadas({ ver: "abstencao", comparativo: "IDHM" })).toBe("Abstenção × IDHM");
    expect(resumoCamadas({ ver: "legenda", partido: "PSOL" })).toBe("Voto de legenda · PSOL");
    expect(resumoCamadas({ ver: "candidato", comparativo: "IDHM" })).toBe("Votos de um candidato");
    expect(resumoCamadas({ ver: "dinheiro" })).toBe("Gasto por vaga");
    expect(resumoCamadas({ ver: "instrucao", instrucao: "Superior completo" })).toBe("Instrução · Superior completo");
  });
});

describe("composicaoEleitorado", () => {
  const t = { aptos: 100, abstencoes: 20, comparecimento: 80, brancos: 6, nulos: 4, taxa: 0.2 };
  it("divide os aptos em quem faltou, branco ou nulo e voto válido", () => {
    expect(composicaoEleitorado(t).map((x) => [x.chave, x.n, x.p])).toEqual([["faltaram", 20, 0.2], ["brancos_nulos", 10, 0.1], ["validos", 70, 0.7]]);
  });
  it("sem eleitorado, tudo zero", () => {
    expect(composicaoEleitorado({ aptos: 0, abstencoes: 0, comparecimento: 0, brancos: 0, nulos: 0, taxa: 0 }).map((x) => x.p)).toEqual([0, 0, 0]);
  });
});

describe("compararComReferencia", () => {
  it("diferença em pontos e posição das duas na mesma régua", () => {
    const c = compararComReferencia(0.2, 0.15);
    expect(c.sentido).toBe("acima");
    expect(c.pontos).toBeCloseTo(5);
    expect(c.pTaxa).toBeCloseTo(1 / 1.2);
    expect(c.pRef).toBeCloseTo(0.75 / 1.2);
    expect(compararComReferencia(0.1, 0.15).sentido).toBe("abaixo");
    expect(compararComReferencia(0.1502, 0.15).sentido).toBe("igual");
  });
});

describe("naRegua", () => {
  const cortes = [0.1, 0.2];   // três faixas: até 10%, 10–20%, 20% ou mais; valores de 0 a 0,4
  it("cai na faixa da cor e interpola dentro dela", () => {
    expect(naRegua(0.05, cortes, 0, 0.4)).toBeCloseTo(0.5 / 3);
    expect(naRegua(0.15, cortes, 0, 0.4)).toBeCloseTo(1.5 / 3);
    expect(naRegua(0.4, cortes, 0, 0.4)).toBeCloseTo(1);
    expect(naRegua(0.1, cortes, 0, 0.4)).toBeCloseTo(1 / 3);   // no corte, já é a faixa de cima
  });
  it("faixa sem largura fica no meio dela", () => {
    expect(naRegua(0.4, [0.1, 0.4], 0, 0.4)).toBeCloseTo(2.5 / 3);   // o maior valor é o próprio corte de cima
  });
});

describe("posicionarDica", () => {
  const dica = { larg: 200, alt: 100 }, janela = { larg: 1000, alt: 800 };
  it("abaixo e à direita do cursor quando cabe", () => {
    expect(posicionarDica({ x: 100, y: 100 }, dica, janela)).toEqual({ x: 116, y: 116, esquerda: false, acima: false });
  });
  it("vira para a esquerda perto da borda direita e para cima perto da de baixo", () => {
    expect(posicionarDica({ x: 900, y: 750 }, dica, janela)).toEqual({ x: 684, y: 634, esquerda: true, acima: true });
  });
  it("numa janela menor que a dica, fica presa à margem", () => {
    expect(posicionarDica({ x: 150, y: 50 }, dica, { larg: 180, alt: 800 })).toMatchObject({ x: 8 });
  });
});

describe("lerFicha", () => {
  it("só aceita uma ficha válida", () => {
    expect(lerFicha('{"titulo":"Recife","sub":"PE","medidas":[]}')).toEqual({ titulo: "Recife", sub: "PE", medidas: [] });
    expect(lerFicha("Recife: 20%")).toBeNull();
    expect(lerFicha('{"x":1}')).toBeNull();
    expect(lerFicha(null)).toBeNull();
  });
});

describe("distribuicao", () => {
  const v = [{ id: 1, v: 0.1 }, { id: 2, v: 0.3 }, { id: 3, v: 0.2 }];
  it("escala do menor ao maior, posição e ordem do escolhido", () => {
    const d = distribuicao(v, 3);
    expect(d.pontos.map((x) => x.p)).toEqual([0, 1, expect.closeTo(0.5)]);
    expect(d).toMatchObject({ p: expect.closeTo(0.5), ordem: 2, total: 3 });
    expect(distribuicao(v, 2).ordem).toBe(1);
  });
  it("sem o escolhido, sem posição", () => {
    expect(distribuicao(v, 9)).toMatchObject({ p: null, ordem: null });
  });
});

describe("extremosAbstencao", () => {
  const l = [0.1, 0.4, 0.2, 0.3, 0.25].map((t, i) => ({ id: i, t }));
  it("os que mais e os que menos faltaram, com barras de 0 ao maior", () => {
    const e = extremosAbstencao(l, 2, 0.2);
    expect(e.mais.map((x) => x.t)).toEqual([0.4, 0.3]);
    expect(e.menos.map((x) => x.t)).toEqual([0.1, 0.2]);   // do menor para o maior
    expect(e.mais[0].p).toBe(1);
    expect(e.pMedia).toBeCloseTo(0.5);
  });
  it("com poucos municípios, não repete nenhum", () => {
    const e = extremosAbstencao(l.slice(0, 3), 4, 0.2);
    expect(e.mais.map((x) => x.id)).toEqual([1, 2]);
    expect(e.menos.map((x) => x.id)).toEqual([0]);
  });
});

describe("centrarLupa", () => {
  it("leva o ponto ao centro da tela", () => {
    const l = centrarLupa({ x: 100, y: 50 }, 3);
    expect(100 * l.k + l.x).toBe(TELA.larg / 2);
    expect(50 * l.k + l.y).toBe(TELA.alt / 2);
  });
});

describe("reguaIndicador", () => {
  it("escala do menor ao maior, um traço por posição e a média na mesma régua", () => {
    const r = reguaIndicador(0.6, [0.5, 0.7, 0.6, 0.6], 0.65);
    expect(r).toMatchObject({ min: 0.5, max: 0.7, p: expect.closeTo(0.5), pMedia: expect.closeTo(0.75) });
    expect(r.tracos).toBe("M0 0V10M50 0V10M100 0V10");
  });
  it("média fora da escala fica presa à ponta; sem dado, sem posição", () => {
    expect(reguaIndicador(null, [1, 2], 3)).toMatchObject({ p: null, pMedia: 1 });
    expect(reguaIndicador(1, [1, 2], null).pMedia).toBeNull();
  });
});

describe("escalaDoMaior", () => {
  it("o maior vale 1 e os outros, a fração dele", () => {
    expect(escalaDoMaior([{ valor: 0.26 }, { valor: 0.13 }]).map((x) => x.p)).toEqual([1, 0.5]);
    expect(escalaDoMaior([{ valor: 0 }]).map((x) => x.p)).toEqual([0]);
  });
});

describe("semPrestacao (pergunta 8)", () => {
  const su = (o: Partial<LinhaSucesso>): LinhaSucesso => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", faixa: 0, candidaturas: 10, eleitos: 1, publico_min: 0, publico_max: 0, ...o });
  it("conta só a faixa -1 do recorte e não a põe em nenhum grupo", () => {
    const linhas = [su({}), su({ faixa: SEM_PRESTACAO, candidaturas: 6 }), su({ faixa: SEM_PRESTACAO, cargo: "Senador", candidaturas: 2 })];
    expect(semPrestacao(linhas, { ano: 2022 })).toBe(8);
    expect(semPrestacao(linhas, { ano: 2022 }, ["Senador"])).toBe(2);
    expect(sucessoPorFaixa(linhas, { ano: 2022 }).reduce((a, g) => a + g.candidaturas, 0)).toBe(10);
  });
});

describe("instrução (pergunta 4)", () => {
  const e = (o: Partial<LinhaEleitosInstrucao>): LinhaEleitosInstrucao => ({ ano: 2024, cargo: "Vereador", uf: "MG", cod_ibge: "3100001", nivel: 4, eleitos: 1, ...o });
  const pp = (o: Partial<LinhaPopulacaoInstrucao>): LinhaPopulacaoInstrucao => ({ uf: "MG", cod_ibge: "3100001", nivel: 1, populacao: 0, ...o });
  const pf = (o: Partial<LinhaPrefeito>): LinhaPrefeito => ({ ano: 2024, uf: "MG", cod_ibge: "3100001", nome_urna: "ZÉ", nivel: 4, ...o });
  // Alvorada (MG): 10 eleitos (1 prefeito com superior; 9 vereadores, 3 com superior); Bela Vista (PE): 2 vereadores
  const eleitos = [
    e({ cargo: "Prefeito", nivel: 4 }), e({ nivel: 4, eleitos: 3 }), e({ nivel: 3, eleitos: 4 }), e({ nivel: 1, eleitos: 2 }),
    e({ uf: "PE", cod_ibge: "2600002", nivel: 2, eleitos: 2 }), e({ ano: 2020, nivel: 1, eleitos: 9 }),
  ];
  // Alvorada: 100 pessoas, a metade até o fundamental incompleto, 10 com superior; Bela Vista: 50 pessoas
  const pop = [pp({ nivel: 1, populacao: 50 }), pp({ nivel: 3, populacao: 40 }), pp({ nivel: 4, populacao: 10 }), pp({ uf: "PE", cod_ibge: "2600002", nivel: 2, populacao: 30 }), pp({ uf: "PE", cod_ibge: "2600002", nivel: 4, populacao: 20 })];
  const prefeitos = [pf({}), pf({ ano: 2020, nivel: 3 }), pf({ uf: "PE", cod_ibge: "2600002", nivel: null })];
  const superior = medidaDe("superior");

  it("medidaDe e rotuloNivel: chave inválida volta a superior completo; nível nulo não tem rótulo", () => {
    expect(MEDIDAS.map((m) => m.niveis)).toEqual([[1], [2, 3, 4], [3, 4], [4]]);   // acumulados, do menor ao maior grau
    expect(medidaDe("medio").niveis).toEqual([3, 4]);
    expect(medidaDe("x").chave).toBe("superior");
    expect(rotuloNivel(3)).toBe("Médio completo");
    expect(rotuloNivel(null)).toBeNull();
  });

  it("perfilEleitos: soma por nível no ano e no lugar; com cargo, só os dele", () => {
    expect(perfilEleitos(eleitos, { ano: 2024, ibge: "3100001" })).toEqual({ total: 10, niveis: [2, 0, 4, 4] });
    expect(perfilEleitos(eleitos, { ano: 2024, uf: "MG", cargo: "Prefeito" }).total).toBe(1);
    expect(perfilEleitos(eleitos, { ano: 2024 }).total).toBe(12);   // os seis estados
    expect(perfilEleitos(eleitos, { ano: 2020 }).total).toBe(9);
  });

  it("perfilPopulacao, parteNaMedida e predominante", () => {
    const p = perfilPopulacao(pop, { ibge: "3100001" });
    expect(p).toEqual({ total: 100, niveis: [50, 0, 40, 10] });
    expect(parteNaMedida(p, superior)).toBeCloseTo(0.1);
    expect(parteNaMedida(p, medidaDe("medio"))).toBeCloseTo(0.5);
    expect(parteNaMedida(p, medidaDe("fundamental"))).toBeCloseTo(0.5);
    expect(parteNaMedida(p, medidaDe("sem-fundamental"))).toBeCloseTo(0.5);
    expect(predominante(p)).toBe(1);
    expect(predominante({ total: 4, niveis: [0, 2, 2, 0] })).toBe(2);   // empate: o mais baixo
    expect(parteNaMedida({ total: 0, niveis: [0, 0, 0, 0] }, superior)).toBeNull();
    expect(predominante({ total: 0, niveis: [0, 0, 0, 0] })).toBeNull();
  });

  it("porMunicipio: a taxa da população na medida, o nível mais comum e o prefeito eleito do ano", () => {
    const m = porMunicipio(pop, prefeitos, { ano: 2024, medida: superior });
    expect(m.get("3100001")).toEqual({ taxa: 0.1, predominante: 1, prefeito: prefeitos[0] });
    expect(m.get("2600002")!.taxa).toBeCloseTo(0.4);
    expect(m.get("2600002")!.predominante).toBe(2);
    expect(m.get("2600002")!.prefeito!.nivel).toBeNull();   // não informou
    expect(porMunicipio(pop, prefeitos, { ano: 2020, medida: superior }).get("2600002")!.prefeito).toBeNull();   // sem prefeito eleito
  });

  it("linhasNiveis: população, todos os eleitos e, fora do município, cada cargo; sem linhas vazias", () => {
    const uf = linhasNiveis(eleitos, pop, { ano: 2024, uf: "MG" });
    expect(uf.map((l) => l.chave)).toEqual(["populacao", "eleitos", "cargo-Prefeito", "cargo-Vereador"]);
    expect(uf[0].partes).toEqual([0.5, 0, 0.4, 0.1]);
    expect(linhasNiveis(eleitos, pop, { ano: 2024, ibge: "3100001" }).map((l) => l.chave)).toEqual(["populacao", "eleitos"]);
    // Bela Vista: só vereadores eleitos nos dados, e a linha deles repetiria a de todos
    expect(linhasNiveis(eleitos, pop, { ano: 2024, uf: "PE" }).map((l) => l.chave)).toEqual(["populacao", "eleitos"]);
  });

  it("grauDoEleito: o rótulo do TSE em letra de frase; sem ele, o do nível", () => {
    expect(grauDoEleito({ escolaridade: "ENSINO MÉDIO COMPLETO", nivel: 3 })).toBe("Ensino médio completo");
    expect(grauDoEleito({ escolaridade: "LÊ E ESCREVE", nivel: 1 })).toBe("Lê e escreve");
    expect(grauDoEleito({ escolaridade: null, nivel: 4 })).toBe("Superior completo");
    expect(grauDoEleito({ escolaridade: null, nivel: null })).toBe("Não informado");
  });

  it("separarEleitos e contarNaMedida", () => {
    const el = (o: Partial<EleitoInstrucao>): EleitoInstrucao => ({ cargo: "Vereador", id_candidato: 1, id_candidatura: 1, nome_urna: "A", partido: "PT", ano: 2024, ue: "11111", sequencial: "1", escolaridade: null, nivel: 4, votos: 10, ...o });
    const lista = [el({ cargo: "Prefeito", id_candidatura: 9 }), el({ id_candidatura: 2 }), el({ id_candidatura: 3, nivel: 3 }), el({ id_candidatura: 4, nivel: null })];
    const { prefeito, vereadores } = separarEleitos(lista);
    expect(prefeito!.id_candidatura).toBe(9);
    expect(vereadores.map((v) => v.id_candidatura)).toEqual([2, 3, 4]);
    expect(contarNaMedida(vereadores, medidaDe("superior"))).toEqual({ n: 1, de: 2 });   // quem não informou não conta
    expect(contarNaMedida(vereadores, medidaDe("medio"))).toEqual({ n: 2, de: 2 });
    expect(separarEleitos([]).prefeito).toBeNull();
  });
});

describe("curto", () => {
  it("só usa casa decimal abaixo de 10", () => {
    expect(curto(222_800)).toBe("223 mil");
    expect(curto(9_540)).toBe("9,5 mil");
    expect(curto(5_120_000)).toBe("5,1 mi");
    expect(curto(999_700)).toBe("1 mi");
    expect(curto(850)).toBe("850");
  });
});

describe("seloUf", () => {
  it("mantém o selo padrão até 4 caracteres e, depois, alarga com o valor colado na sigla", () => {
    expect(seloUf("16%")).toEqual({ larg: 66, xSigla: -15, xValor: 13 });
    expect(seloUf("100%")).toEqual({ larg: 66, xSigla: -15, xValor: 13 });
    const s = seloUf("223 mil");
    expect(s.larg).toBeGreaterThan(66);
    expect(s.xSigla - -s.larg / 2).toBe(18);                          // a sigla fica à mesma distância da borda
    expect(s.xValor - (7 * 7.5) / 2 - (s.xSigla + 10)).toBe(5);       // o valor começa logo depois da sigla
  });
});

// ---------- pergunta 8 no mapa: eleitos × não eleitos, no público e no privado ----------
const f8 = (o: Partial<LinhaFontes>): LinhaFontes => ({
  ano: 2022, cargo: "Deputado federal", uf: "MG", partido: "PT", eleito: false, candidaturas: 10, com_receita: 8,
  fundo_eleitoral: 600, fundo_partidario: 100, doacoes_pessoas: 200, recursos_proprios: 100, outros_privados: 0, ...o,
});
const m8 = (o: Partial<LinhaMediana>): LinhaMediana => ({
  ano: 2022, cargo: "Deputado federal", uf: "MG", eleito: true, candidaturas: 10, mediana_total: 400_000, mediana_publico: 300_000, mediana_pct_publico: 0.75, ...o,
});
const x8 = (o: Partial<LinhaFaixa>): LinhaFaixa => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", eleito: true, faixa: "so_publico", candidaturas: 1, ...o });

describe("fontesPorResultado", () => {
  const linhas = [f8({ eleito: true }), f8({}), f8({ uf: "PE" }), f8({ ano: 2018, eleito: true })];
  it("soma eleitos e não eleitos separados", () => {
    const r = fontesPorResultado(linhas, { ano: 2022, cargo: "Deputado federal", uf: "MG" });
    expect(r.eleitos.total).toBe(1000);
    expect(r.naoEleitos.total).toBe(1000);
  });
  it("sem uf, os seis estados somam as UFs", () => {
    expect(fontesPorResultado(linhas, { ano: 2022, cargo: "Deputado federal" }).naoEleitos.total).toBe(2000);
  });
});

describe("gruposP8", () => {
  it("junta os dois fundos no grupo público e mantém a ordem fixa, com a cor de cada fonte", () => {
    const s = fontesPorResultado([f8({ eleito: true, outros_privados: 100 })], { ano: 2022 }).eleitos;
    const g = gruposP8(s);
    expect(g.map((x) => [x.rotulo, x.valor, x.cor])).toEqual([["Fundos públicos", 700, "f1"], ["Doações", 200, "f3"], ["Recursos próprios", 100, "f4"], ["Outros", 100, "f5"]]);
    expect(g[0].parte).toBeCloseTo(700 / 1100);
  });
});

describe("partePublica", () => {
  it("público ÷ total, e null sem dinheiro", () => {
    expect(partePublica(fontesPorResultado([f8({})], { ano: 2022 }).naoEleitos)).toBeCloseTo(0.7);
    expect(partePublica(fontesPorResultado([], { ano: 2022 }).eleitos)).toBeNull();
  });
});

describe("tipicosP8", () => {
  it("lê eleito e não eleito do recorte; o privado só da coluna mediana_privado", () => {
    const t = tipicosP8([m8({ mediana_privado: 90_000 }), m8({ eleito: false, mediana_total: 50_000, mediana_publico: 40_000 })], { ano: 2022, cargo: "Deputado federal", uf: "MG" });
    expect(t.eleito).toEqual({ total: 400_000, publico: 300_000, privado: 90_000 });
    expect(t.naoEleito).toEqual({ total: 50_000, publico: 40_000, privado: null });   // sem a coluna: nunca total − público
  });
  it("sem uf, a linha de uf nula; sem a linha, null", () => {
    const t = tipicosP8([m8({ uf: null, mediana_total: 1 }), m8({})], { ano: 2022, cargo: "Deputado federal" });
    expect(t.eleito?.total).toBe(1);
    expect(t.naoEleito).toBeNull();
  });
});

describe("vezesMais", () => {
  it("arredonda e dá null quando o não eleito típico não recebeu nada", () => {
    expect(vezesMais(400_000, 50_000)).toBe(8);
    expect(vezesMais(10_000, 0)).toBeNull();
  });
});

describe("maioriaPublica", () => {
  it("só público + mais público, sobre o total do grupo, inclusive quem não recebeu nada", () => {
    const linhas = [x8({ candidaturas: 3 }), x8({ faixa: "mais_publico", candidaturas: 3 }), x8({ faixa: "so_privado", candidaturas: 2 }), x8({ faixa: "sem_receita", candidaturas: 2 }),
      x8({ eleito: false, faixa: "sem_receita", candidaturas: 4 }), x8({ eleito: false, candidaturas: 1 })];
    expect(maioriaPublica(linhas, { ano: 2022, cargo: "Deputado federal", uf: "MG" })).toEqual({ eleitos: 0.6, naoEleitos: 0.2 });
  });
  it("devolve números finitos nos dois grupos (o que a grade e a legenda usam)", () => {
    const m = maioriaPublica([x8({}), x8({ eleito: false, faixa: "mais_publico", candidaturas: 7 }), x8({ eleito: false, faixa: "so_privado", candidaturas: 3 })], { ano: 2022, cargo: "Deputado federal", uf: "MG" });
    expect(Object.keys(m)).toEqual(["eleitos", "naoEleitos"]);
    expect(Number.isFinite(m.eleitos)).toBe(true);
    expect(Number.isFinite(m.naoEleitos)).toBe(true);
    expect(m.naoEleitos).toBe(0.7);
  });
  it("sem ninguém no grupo, null; sem uf, as UFs somadas", () => {
    expect(maioriaPublica([x8({})], { ano: 2022 }).naoEleitos).toBeNull();
    expect(maioriaPublica([x8({}), x8({ uf: "PE", faixa: "so_privado" })], { ano: 2022 }).eleitos).toBe(0.5);
  });
});

describe("p8DaCidade", () => {
  const c8 = (o: Partial<LinhaCidadeP8>): LinhaCidadeP8 => ({
    ano: 2024, cargo: "Vereador", uf: "MG", cod_ibge: "3106200", eleito: true, candidaturas: 41, maioria_publica: 30,
    mediana_total: 200_000, mediana_publico: 150_000, mediana_privado: 40_000,
    fundos_publicos: 6_000_000, doacoes: 1_000_000, proprios: 500_000, outros: 500_000, ...o,
  });
  const f = { ano: 2024, cargo: "Vereador", cod_ibge: "3106200" };
  it("filtra por ano, cargo e cod_ibge; sem linha, null", () => {
    const linhas = [c8({}), c8({ eleito: false, candidaturas: 900, mediana_total: 5_000 }), c8({ cod_ibge: "3100104", mediana_total: 1 }),
      c8({ cargo: "Prefeito", mediana_total: 2 }), c8({ ano: 2020, mediana_total: 3 })];
    const d = p8DaCidade(linhas, f)!;
    expect(d.tipicos.eleito?.total).toBe(200_000);
    expect(d.tipicos.naoEleito?.total).toBe(5_000);
    expect(d.anos?.antes).toBe(2020);   // ano − 4, porque há linha de 2020
    expect(p8DaCidade(linhas, { ...f, cod_ibge: "9999999" })).toBeNull();
    expect(p8DaCidade(linhas, { ...f, ano: 2016 })).toBeNull();
  });
  it("grupo pequeno devolve a contagem; grupo grande, só a parte", () => {
    const d = p8DaCidade([c8({ cargo: "Prefeito", candidaturas: 1, maioria_publica: 1 }), c8({ cargo: "Prefeito", eleito: false, candidaturas: 3, maioria_publica: 2 })], { ...f, cargo: "Prefeito" })!;
    expect(d.contagens).toEqual({ eleitos: { n: 1, de: 1 }, naoEleitos: { n: 2, de: 3 } });
    expect(d.maioria.naoEleitos).toBeCloseTo(2 / 3);
    expect(p8DaCidade([c8({})], f)!.contagens.eleitos).toBeNull();
    expect(p8DaCidade([c8({})], f)!.anos).toBeNull();
  });
  it("as barras somam as 4 colunas; a mediana do privado vem da coluna", () => {
    const d = p8DaCidade([c8({})], f)!;
    expect(d.somas.eleitos.total).toBe(8_000_000);
    expect(d.partes.eleitos).toBe(0.75);
    expect(gruposP8(d.somas.eleitos).map((x) => x.valor)).toEqual([6_000_000, 1_000_000, 500_000, 500_000]);
    expect(d.tipicos.eleito?.privado).toBe(40_000);   // não é 200 mil − 150 mil
  });
});

describe("sucessoDaCidade", () => {
  const s8 = (o: Partial<LinhaCidadeSucesso>): LinhaCidadeSucesso => ({ ano: 2024, cargo: "Vereador", uf: "MG", cod_ibge: "3106200", faixa: 4, candidaturas: 100, eleitos: 20, ...o });
  const f = { ano: 2024, cargo: "Vereador", cod_ibge: "3106200" };
  it("filtra por ano, cargo e cod_ibge; sem linha, null", () => {
    const d = sucessoDaCidade([s8({}), s8({ faixa: 0, candidaturas: 50, eleitos: 1 }), s8({ cod_ibge: "3100104", eleitos: 99 }), s8({ ano: 2020, eleitos: 99 }), s8({ cargo: "Prefeito", eleitos: 99 })], f)!;
    expect(d.faixas.map((g) => g.eleitos)).toEqual([1, 0, 0, 0, 20]);
    expect(d.faixas[4].taxa).toBe(0.2);
    expect(d.pequena).toBe(false);   // faixas vazias não contam
    expect(sucessoDaCidade([s8({})], { ...f, cod_ibge: "9999999" })).toBeNull();
  });
  it("uma faixa com candidatos abaixo do mínimo marca a cidade como pequena (sem prestação não conta)", () => {
    expect(sucessoDaCidade([s8({}), s8({ faixa: 1, candidaturas: 8, eleitos: 1 })], f)!.pequena).toBe(true);
    expect(sucessoDaCidade([s8({}), s8({ faixa: -1, candidaturas: 3, eleitos: 0 })], f)!.pequena).toBe(false);
  });
});

describe("prefeitoDaCidade", () => {
  const p8 = (o: Partial<LinhaCidadePrefeito>): LinhaCidadePrefeito => ({ ano: 2024, uf: "MG", cod_ibge: "3106200", candidaturas: 3, todos_prestaram: true, maior_publico: 1_000_000, n_topo: 1, topo_venceu: true, ...o });
  const f = { ano: 2024, cod_ibge: "3106200" };
  it("venceu e não venceu", () => {
    expect(prefeitoDaCidade([p8({})], f)).toEqual({ resultado: "venceu" });
    expect(prefeitoDaCidade([p8({ topo_venceu: false })], f)).toEqual({ resultado: "nao_venceu" });
  });
  it("cada motivo de não comparável; sem linha, null", () => {
    const motivo = (o: Partial<LinhaCidadePrefeito>) => { const r = prefeitoDaCidade([p8(o)], f); return r?.resultado === "nao_comparavel" ? r.motivo : null; };
    expect(motivo({ candidaturas: 1 })).toBe("um só candidato");
    expect(motivo({ todos_prestaram: false })).toBe("prestação de contas incompleta");
    expect(motivo({ maior_publico: 0 })).toBe("ninguém recebeu dinheiro público");
    expect(motivo({ n_topo: 2 })).toBe("empate no topo");
    expect(prefeitoDaCidade([p8({})], { ...f, ano: 2020 })).toBeNull();
  });
});

describe("partePublicaNosAnos", () => {
  it("a parte pública de cada grupo na eleição anterior e na atual", () => {
    const linhas = [f8({ ano: 2018, eleito: true, fundo_eleitoral: 300, fundo_partidario: 0, doacoes_pessoas: 700, recursos_proprios: 0 }), f8({ eleito: true }), f8({ ano: 2018 }), f8({})];
    const r = partePublicaNosAnos(linhas, { cargo: "Deputado federal", uf: "MG" }, [2018, 2022]);
    expect(r.eleitos.antes).toBeCloseTo(0.3);
    expect(r.eleitos.depois).toBeCloseTo(0.7);
    expect(r.naoEleitos).toEqual({ antes: 0.7, depois: 0.7 });
    expect(partePublicaNosAnos(linhas, { cargo: "Vereador" }, [2020, 2024]).eleitos.antes).toBeNull();
  });
});

describe("fraseP8", () => {
  const t = (e: number, n: number) => ({ eleito: { total: e, publico: 0, privado: null }, naoEleito: { total: n, publico: 0, privado: null } });
  it("o número com sujeito (o típico, não a soma), os dois valores e de onde veio a parte maior (3 p.p. ou mais), em reais de cada R$ 100", () => {
    expect(fraseP8(t(400, 100), { eleitos: 0.8, naoEleitos: 0.6 })).toEqual({
      numero: "O eleito típico recebeu 4× mais",
      frase: `${reais(400)} contra ${reais(100)}. Uma parte maior do dinheiro dos eleitos veio de fundos públicos: R$ 80 de cada R$ 100, contra R$ 60.`,
    });
    expect(fraseP8(t(400, 100), { eleitos: 0.844, naoEleitos: 0.891 })!.frase).toBe(`${reais(400)} contra ${reais(100)}. Uma parte maior do dinheiro dos eleitos veio de fontes privadas: R$ 16 de cada R$ 100, contra R$ 11.`);
    expect(fraseP8(t(400, 100), { eleitos: 0.61, naoEleitos: 0.6 })!.frase).toBe(`${reais(400)} contra ${reais(100)}. A mistura de público e privado é parecida nos dois grupos.`);
  });
  it("não eleito típico sem nada: o total do eleito e a frase própria; sem medianas, null", () => {
    expect(fraseP8(t(20_000, 0), { eleitos: 0.8, naoEleitos: 0.6 })).toEqual({ numero: `O eleito típico recebeu ${reais(20_000)}`, frase: "O não eleito típico não recebeu nada." });
    expect(fraseP8({ eleito: null, naoEleito: null }, { eleitos: null, naoEleitos: null })).toBeNull();
  });
});

describe("topoDaRegua e setaPP", () => {
  it("o múltiplo de 0,1 logo acima da maior taxa", () => {
    expect(topoDaRegua([0.05, 0.23])).toBe(0.3);
    expect(topoDaRegua([0.3])).toBe(0.3);
    expect(topoDaRegua([])).toBe(0.1);
  });
  it("a diferença em pontos percentuais, com a seta", () => {
    expect(setaPP(0.64, 0.82)).toEqual({ texto: "▲ 18 p.p.", classe: "sobe" });
    expect(setaPP(0.7, 0.67)).toEqual({ texto: "▼ 3 p.p.", classe: "desce" });
    expect(setaPP(0.5, 0.5)).toEqual({ texto: "= 0 p.p.", classe: "" });
    expect(setaPP(null, 0.5)).toBeNull();
  });
  it("conta com os percentuais já arredondados, os mesmos da tela (76% → 84% é 8, e não 9)", () => {
    expect(setaPP(0.756, 0.844)).toEqual({ texto: "▲ 8 p.p.", classe: "sobe" });
    expect(setaPP(0.756, 0.891)).toEqual({ texto: "▲ 13 p.p.", classe: "sobe" });
  });
});

describe("colunasSucessoP8", () => {
  const s = (o: Partial<LinhaSucesso>): LinhaSucesso => ({ ano: 2022, cargo: "Deputado federal", uf: "MG", faixa: 1, candidaturas: 10, eleitos: 1, publico_min: 0, publico_max: 0, ...o });
  it("as faixas 0 a 4, sem quem não prestou contas, com as cores e o topo da régua", () => {
    const r = colunasSucessoP8([s({ faixa: -1, eleitos: 9 }), s({ faixa: 0, eleitos: 0 }), s({}), s({ faixa: 4, eleitos: 4 })], { ano: 2022 });
    expect(r.colunas.map((c) => c.chave)).toEqual(["0", "1", "2", "3", "4"]);
    expect(r.colunas.map((c) => c.classe)).toEqual(["fx5", "fx2", "fx2", "fx2", undefined]);
    expect(r.colunas[4]).toMatchObject({ parte: 0.4, linhas: ["4 eleitos de 10"] });
    expect(r.colunas[1].linhas).toEqual(["1 eleito de 10"]);
    expect(r.colunas[2].parte).toBeNull();
    expect(r.max).toBe(0.4);
  });
});

describe("textoVotos", () => {
  it("só o 1º turno quando não houve 2º; os dois quando houve", () => {
    expect(textoVotos(21_475_211, null).replace(/\u00a0/g, " ")).toBe("21,5 mi votos");
    expect(textoVotos(1200, undefined)).toBe("1,2 mil votos");
    expect(textoVotos(53_879_538, 64_256_232).replace(/\u00a0/g, " ")).toBe("53,9 mi votos no 1º turno e 64,3 mi no 2º");
    expect(textoVotos(10, 0, String)).toBe("10 votos no 1º turno e 0 no 2º");
  });
});

describe("ligacaoP8", () => {
  const fx = [{ faixa: 0, candidaturas: 218, eleitos: 0 }, { faixa: 1, candidaturas: 731, eleitos: 1 }, { faixa: 2, candidaturas: 592, eleitos: 4 },
    { faixa: 3, candidaturas: 629, eleitos: 2 }, { faixa: 4, candidaturas: 635, eleitos: 143 }];
  it("as duas barras pelos mesmos grupos, na mesma ordem, de 0 a 1; a frase e a nota", () => {
    const l = ligacaoP8(fx)!;
    expect([l.candidatos, l.eleitos, l.candidatosTopo, l.eleitosTopo]).toEqual([2805, 150, 635, 143]);
    expect(l.grupos.map((g) => g.faixa)).toEqual([0, 1, 2, 3, 4]);
    expect(l.grupos[4].inicioC + l.grupos[4].larguraC).toBeCloseTo(1);
    expect(l.grupos[4].larguraE).toBeCloseTo(143 / 150);
    expect(l.grupos[0].larguraE).toBe(0);
    expect(l.frase).toBe("143 dos 150 eleitos estavam entre os 25% que mais receberam");
    expect(l.nota).toBe("7 dos outros grupos · nenhum de quem não recebeu");
  });
  it("faixa que falta entra com zero; sem eleitos ou sem candidatos, null", () => {
    expect(ligacaoP8([{ faixa: 4, candidaturas: 10, eleitos: 2 }, { faixa: 0, candidaturas: 5, eleitos: 1 }])!.nota).toBe("0 dos outros grupos · 1 de quem não recebeu");
    expect(ligacaoP8([{ faixa: 4, candidaturas: 10, eleitos: 0 }])).toBeNull();
    expect(ligacaoP8([])).toBeNull();
  });
});

describe("entradaDoTopo", () => {
  const l = (uf: string | null, publico_min: number, faixa = 4) => ({ ano: 2022, cargo: "Deputado federal", uf, faixa, publico_min });
  it("com vários estados, o menor e o maior; com um, só ele; sem a faixa 4, null", () => {
    expect(entradaDoTopo([l("RJ", 200_417), l("ES", 630_682), l("MG", 223_847), l("PE", 1, 3), l(null, 5)], { ano: 2022 })).toBe("a partir de R$ 200 mil a 631 mil, conforme o estado");
    expect(entradaDoTopo([l("RJ", 200_417), l("ES", 630_682)], { ano: 2022, uf: "ES" })).toBe("a partir de R$ 631 mil");
    expect(entradaDoTopo([l("RJ", 1, 3)], { ano: 2022 })).toBeNull();
  });
});

describe("privadosNosAnos", () => {
  const p = (ano: number, uf: string, eleitos: number, eleitos_privado: number) => ({ ano, cargo: "Deputado federal", uf, eleitos, eleitos_privado });
  const linhas = [p(2018, "MG", 53, 15), p(2018, "RJ", 46, 20), p(2022, "MG", 53, 5), p(2022, "RJ", 46, 1), { ...p(2022, "MG", 9, 9), cargo: "Senador" }];
  it("soma os estados do recorte nas duas eleições (ou só o estado pedido)", () => {
    expect(privadosNosAnos(linhas, { cargo: "Deputado federal" }, [2018, 2022])).toEqual({ antes: { n: 35, de: 99 }, depois: { n: 6, de: 99 } });
    expect(privadosNosAnos(linhas, { cargo: "Deputado federal", uf: "MG" }, [2018, 2022])).toEqual({ antes: { n: 15, de: 53 }, depois: { n: 5, de: 53 } });
  });
  it("sem eleitos numa das duas eleições, null", () => {
    expect(privadosNosAnos(linhas, { cargo: "Deputado federal" }, [2014, 2022])).toBeNull();
  });
});
