// A página inicial (/): as perguntas do dossiê respondidas em uma rolagem. Toda conta mora aqui: a página lê as tabelas
// das análises (e o mapa.json), chama estas funções e só desenha. Nenhum número é escrito à mão: tudo sai das linhas.
import { mediana, porteDe, PORTES, type LinhaResumo } from "./territorio";
import { censoDoAno, classe, correlacao, indicadoresPorMunicipio, nomeProprio, quantis, somarParticipacao, taxaDe, type LinhaIndicador, type LinhaMunicipio, type LinhaParticipacao } from "./abstencao";
import type { LinhaLegenda } from "./legenda";
import { faixaVies, posicaoNaEscala, type LinhaCadeira, type Casa, type Faixa, type Renovacao } from "./legislativo";
import { perfilEleitos, perfilPopulacao, partes, type LinhaEleitosEstado, type LinhaEleitosInstrucao, type LinhaPopulacaoInstrucao } from "./instrucao";
import { idadePorMunicipio, medirIdade, parear, serieVies, votadosPorMunicipio, type ChaveCargo, type LinhaEleitorado, type LinhaVies, type LinhaVotados } from "./vies";
import { escala, espalhar } from "./grafico";

// ---------- As teclas: cada pergunta do dossiê é uma tecla do teclado da urna ----------

export type IdSecao = "p1" | "p2" | "p3" | "p4" | "p5" | "p6" | "p7" | "p8" | "p9" | "p10" | "plenario";

/** Teclas na ordem do teclado da urna (1 2 3 / 4 5 6 / 7 8 9 / 0); a tecla 0 é a pergunta 10. */
export const TECLAS: { tecla: string; id: IdSecao; curto: string }[] = [
  { tecla: "1", id: "p1", curto: "Custo da cadeira" },
  { tecla: "2", id: "p2", curto: "Patrimônio" },
  { tecla: "3", id: "p3", curto: "Abstenção" },
  { tecla: "4", id: "p4", curto: "Instrução" },
  { tecla: "5", id: "p5", curto: "Voto de legenda" },
  { tecla: "6", id: "p6", curto: "Idade" },
  { tecla: "7", id: "p7", curto: "Viés dos votos" },
  { tecla: "8", id: "p8", curto: "Dinheiro público" },
  { tecla: "9", id: "p9", curto: "Propaganda" },
  { tecla: "0", id: "p10", curto: "Carreira" },
];

/** A ordem das seções na página: a das teclas (1 a 0), para o índice lateral ler em sequência; o plenário fecha. */
export const ORDEM_SECOES: IdSecao[] = ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "plenario"];

// ---------- Utilidades ----------

/** "N de cada 100", inteiro (arredondado); valores pequenos não viram zero. */
export function deCada100(parte: number): string {
  if (parte <= 0) return "0";
  if (parte < 0.005) return "menos de 1";
  return String(Math.round(parte * 100));
}

/**
 * Partes que somam 1 viram inteiros que somam `total` (100 numa grade de quadradinhos), pelos maiores restos: o
 * arredondamento simples poderia dar 99 ou 101.
 */
export function maioresRestos(partesIn: number[], total = 100): number[] {
  const soma = partesIn.reduce((s, p) => s + p, 0);
  if (soma <= 0) return partesIn.map(() => 0);
  const brutos = partesIn.map((p) => (p / soma) * total);
  const inteiros = brutos.map(Math.floor);
  let falta = total - inteiros.reduce((s, n) => s + n, 0);
  const ordem = brutos.map((b, i) => ({ i, resto: b - Math.floor(b) })).sort((a, b) => b.resto - a.resto || a.i - b.i);
  for (const { i } of ordem) { if (falta <= 0) break; inteiros[i] += 1; falta -= 1; }
  return inteiros;
}

/** Lado de um quadrado cuja ÁREA é proporcional ao valor (o maior tem lado `ladoMax`). */
export function ladoProporcional(valor: number, maior: number, ladoMax: number): number {
  if (maior <= 0 || valor <= 0) return 0;
  return ladoMax * Math.sqrt(valor / maior);
}

// ---------- P3: abstenção (mapa.json) ----------

export interface AnoAbstencao { ano: number; taxa: number; abstencoes: number; aptos: number; municipal: boolean }

/** A abstenção dos seis estados juntos em cada eleição (somas antes da divisão, como no mapa). */
export function serieAbstencaoSeis(linhas: LinhaParticipacao[]): AnoAbstencao[] {
  const anos = [...new Set(linhas.map((l) => l.ano))].sort((a, b) => a - b);
  return anos.map((ano) => {
    const t = somarParticipacao(linhas.filter((l) => l.ano === ano));
    return { ano, taxa: t.taxa, abstencoes: t.abstencoes, aptos: t.aptos, municipal: ano % 4 === 0 };
  }).filter((a) => a.aptos > 0);
}

/** Primeiro, último e maior ano da série, para a frase-resposta. */
export function resumoAbstencao(serie: AnoAbstencao[]): { primeiro: AnoAbstencao; ultimo: AnoAbstencao; maior: AnoAbstencao } | null {
  if (!serie.length) return null;
  const maior = serie.reduce((m, a) => (a.taxa > m.taxa ? a : m));
  return { primeiro: serie[0], ultimo: serie[serie.length - 1], maior };
}

/**
 * A cor de cada município no relevo da abertura: o quinto da abstenção no ano (q0 = os 20% que menos faltaram, q4 = os
 * 20% que mais faltaram), a mesma regra do mapa. Junta pelo código do IBGE, o que a malha usa.
 */
export function quintosDoAno(participacao: LinhaParticipacao[], municipios: LinhaMunicipio[], ano: number): { ibge: string; classe: string }[] {
  const taxa = new Map(participacao.filter((l) => l.ano === ano).flatMap((l) => { const t = taxaDe(l); return t == null ? [] : [[l.id_municipio, t] as const]; }));
  const cortes = quantis([...taxa.values()], 5);
  return municipios.flatMap((m) => { const t = taxa.get(m.id_municipio); return t == null ? [] : [{ ibge: m.cod_ibge, classe: `q${classe(t, cortes)}` }]; });
}

/**
 * Correlação, município a município, entre um indicador do Censo e a abstenção da eleição do ano. Cada eleição usa o
 * Censo dela (decisão 11: 2008 a 2012 com o de 2010, 2020 a 2024 com o de 2022); fora desses anos, null.
 */
export function indicadorXAbstencao(participacao: LinhaParticipacao[], indicadores: LinhaIndicador[], ano: number, chave: string): { r: number; n: number; ano: number; censo: number } | null {
  const censo = censoDoAno(ano);
  if (censo === undefined) return null;
  const ind = indicadoresPorMunicipio(indicadores, censo);
  const pares = participacao.filter((l) => l.ano === ano).flatMap((l) => {
    const x = ind.get(l.id_municipio)?.[chave], y = taxaDe(l);
    return x == null || y == null ? [] : [{ x, y }];
  });
  const r = correlacao(pares);
  return r === null ? null : { r, n: pares.length, ano, censo };
}

// ---------- P3: quem deixou de votar, pelo porte da cidade (análise q3_abstencao_porte) ----------

export interface LinhaPorte { ano: number; porte: number; municipios: number; abstencao: number }
export interface LinhaEleitoresAdultos { ano: number; municipios: number; mais_eleitores: number; abstencao_perderam: number | null; abstencao_cresceram: number | null }
export interface LinhaExemploEleitores { ano: number; cod_ibge: string; nome: string; uf: string; aptos: number; adultos: number; razao: number }

/** Os portes da análise (pelo eleitorado de 2022). Só as pontas têm destaque: é nelas que o "X" aparece. */
export const PORTES_P3: Record<number, { rotulo: string; destaque: boolean }> = {
  1: { rotulo: "até 10 mil eleitores", destaque: true },
  2: { rotulo: "10 a 50 mil", destaque: false },
  3: { rotulo: "50 a 200 mil", destaque: false },
  4: { rotulo: "200 mil ou mais", destaque: true },
};

export interface PontoPorte { ano: number; valor: number; municipal: boolean }
export interface SeriePorte { porte: number; rotulo: string; municipios: number; destaque: boolean; pontos: PontoPorte[] }

/** Uma série por porte, do menor ao maior, com os anos em ordem; o número de municípios é o do ano do porte (2022). */
export function seriesPorPorte(linhas: LinhaPorte[]): SeriePorte[] {
  const portes = [...new Set(linhas.map((l) => l.porte))].filter((p) => PORTES_P3[p]).sort((a, b) => a - b);
  return portes.map((porte) => {
    const ls = linhas.filter((l) => l.porte === porte).sort((a, b) => a.ano - b.ano);
    const municipios = ls.find((l) => l.ano === 2022)?.municipios ?? Math.max(...ls.map((l) => l.municipios));
    return { porte, ...PORTES_P3[porte], municipios, pontos: ls.map((l) => ({ ano: l.ano, valor: l.abstencao, municipal: l.ano % 4 === 0 })) };
  });
}

/**
 * A cidade pequena (o menor porte) e a grande (o maior) na última eleição municipal e na última geral, e se o "X" se
 * repete: em todo ano municipal a pequena falta menos que a grande, e em todo ano geral, mais. null sem as duas pontas.
 */
export function contrastePorte(series: SeriePorte[]): {
  desde: number; repete: boolean;
  pequena: { municipal: PontoPorte; geral: PontoPorte }; grande: { municipal: PontoPorte; geral: PontoPorte };
} | null {
  if (series.length < 2) return null;
  const peq = series[0], gde = series[series.length - 1];
  const ultimo = (s: SeriePorte, municipal: boolean) => s.pontos.filter((p) => p.municipal === municipal).at(-1);
  const pm = ultimo(peq, true), pg = ultimo(peq, false), gm = ultimo(gde, true), gg = ultimo(gde, false);
  if (!pm || !pg || !gm || !gg) return null;
  const repete = peq.pontos.every((p) => {
    const g = gde.pontos.find((q) => q.ano === p.ano);
    return !g || (p.municipal ? p.valor < g.valor : p.valor > g.valor);
  });
  return { desde: Math.min(...peq.pontos.map((p) => p.ano)), repete, pequena: { municipal: pm, geral: pg }, grande: { municipal: gm, geral: gg } };
}

/**
 * O eixo vertical da abstenção (0 a 1): de 2 em 2 pontos, com 1 ponto de folga acima e abaixo dos valores. Não começa
 * no zero (todas as taxas ficam entre 15% e 25%), mas também não fecha nos valores: as pontas de 14% a 26% deixam a
 * diferença de cerca de 8 pontos num eixo de 12, sem exagerá-la nem deixar faixa vazia.
 */
export function eixoAbstencao(valores: number[]): { de: number; ate: number; marcas: number[] } | null {
  if (!valores.length) return null;
  const de = Math.max(0, Math.floor((Math.min(...valores) - 0.01) * 50 + 1e-9) / 50);
  const ate = Math.min(1, Math.ceil((Math.max(...valores) + 0.01) * 50 - 1e-9) / 50);
  const marcas = Array.from({ length: Math.round((ate - de) * 50) + 1 }, (_, i) => Math.round((de + i * 0.02) * 100) / 100);
  return { de, ate, marcas };
}

export interface CrescimentoAno { ano: number; perderam: number; cresceram: number }

/**
 * O cartão do descompasso entre eleitores e moradores: na eleição mais recente, quantas cidades de cada 100 têm mais
 * eleitores que adultos; a abstenção das cidades que mais perderam e das que mais cresceram, em cada eleição geral e na
 * última municipal; e o exemplo da análise, com o nome escrito como nome próprio.
 */
export function cartaoEleitores(linhas: LinhaEleitoresAdultos[], exemplo: LinhaExemploEleitores | undefined): {
  ano: number; deCada100: string; gerais: CrescimentoAno[]; municipal: CrescimentoAno | null;
  exemplo: { nome: string; uf: string; ano: number; aptos: number; adultos: number; razao: number } | null;
} | null {
  const validas = linhas.filter((l) => l.municipios > 0).sort((a, b) => a.ano - b.ano);
  const ultima = validas.at(-1);
  if (!ultima) return null;
  const comAmbos = validas.flatMap((l) => (l.abstencao_perderam == null || l.abstencao_cresceram == null ? [] : [{ ano: l.ano, perderam: l.abstencao_perderam, cresceram: l.abstencao_cresceram }]));
  return {
    ano: ultima.ano,
    deCada100: deCada100(ultima.mais_eleitores / ultima.municipios),
    gerais: comAmbos.filter((c) => c.ano % 4 !== 0),
    municipal: comAmbos.filter((c) => c.ano % 4 === 0).at(-1) ?? null,
    exemplo: exemplo ? { nome: nomeProprio(exemplo.nome), uf: exemplo.uf, ano: exemplo.ano, aptos: exemplo.aptos, adultos: exemplo.adultos, razao: exemplo.razao } : null,
  };
}

/** "27 contra 21 em 2022, 26 contra 21 em 2026": as eleições gerais do cartão, em "de cada 100". */
export function paresCrescimento(gerais: CrescimentoAno[]): string {
  return gerais.map((g) => `${deCada100(g.perderam)} contra ${deCada100(g.cresceram)} em ${g.ano}`).join(", ");
}

/** A diferença entre os dois grupos quase some: os "de cada 100" arredondados diferem em 1 ou menos. */
export const quaseIgual = (a: number, b: number) => Math.abs(Math.round(a * 100) - Math.round(b * 100)) <= 1;

/** A abstenção de cada estado no ano (somas antes da divisão), em ordem de sigla. */
export function abstencaoPorEstado(participacao: LinhaParticipacao[], municipios: LinhaMunicipio[], ano: number): { uf: string; taxa: number }[] {
  const uf = new Map(municipios.map((m) => [m.id_municipio, m.uf]));
  const porUf = new Map<string, LinhaParticipacao[]>();
  for (const l of participacao) {
    const u = uf.get(l.id_municipio);
    if (l.ano !== ano || !u) continue;
    if (!porUf.has(u)) porUf.set(u, []);
    porUf.get(u)!.push(l);
  }
  return [...porUf.entries()].sort((a, b) => a[0].localeCompare(b[0])).flatMap(([u, ls]) => {
    const t = somarParticipacao(ls);
    return t.aptos > 0 ? [{ uf: u, taxa: t.taxa }] : [];
  });
}

/** Distância entre o estado com mais e o com menos abstenção (em pontos de 0 a 1). */
export function distanciaEstados(estados: { taxa: number }[]): number | null {
  return estados.length < 2 ? null : Math.max(...estados.map((e) => e.taxa)) - Math.min(...estados.map((e) => e.taxa));
}

// ---------- P1: custo da cadeira (q1, tabela custo) ----------

export interface LinhaCusto { ano: number; cargo: string; uf: string | null; vagas: number; gasto_total: number }

/** Gasto de todas as campanhas ao cargo ÷ vagas, nos seis estados (só as linhas por estado, para não somar duas vezes). */
export function custoPorVaga(linhas: LinhaCusto[], ano: number, cargo: string): { gasto: number; vagas: number; porVaga: number } | null {
  let gasto = 0, vagas = 0;
  for (const l of linhas) if (l.ano === ano && l.cargo === cargo && l.uf) { gasto += Number(l.gasto_total); vagas += Number(l.vagas); }
  return vagas > 0 ? { gasto, vagas, porVaga: gasto / vagas } : null;
}

/** O custo por vaga de cada cargo na eleição mais recente dele que tenha dados, do mais barato ao mais caro. */
export function custosRecentes(linhas: LinhaCusto[], cargos: string[]): { cargo: string; ano: number; porVaga: number; vagas: number }[] {
  return cargos.flatMap((cargo) => {
    const anos = [...new Set(linhas.filter((l) => l.cargo === cargo && l.uf).map((l) => l.ano))].sort((a, b) => b - a);
    for (const ano of anos) {
      const c = custoPorVaga(linhas, ano, cargo);
      if (c) return [{ cargo, ano, porVaga: c.porVaga, vagas: c.vagas }];
    }
    return [];
  }).sort((a, b) => a.porVaga - b.porVaga);
}

// ---------- P2: patrimônio × sucesso (q2, tabela pat_decis) ----------

export interface LinhaDecil { ano: number; cargo: string; uf: string | null; tinha_cargo: boolean; decil: number; candidatos: number; eleitos: number }
export interface Degrau { decil: number; candidatos: number; eleitos: number; taxa: number }

/**
 * A escada da pergunta 2 nos seis estados: em cada décimo do patrimônio (1 = os 10% que declararam menos bens na própria
 * disputa, 10 = os 10% que declararam mais), quantos se elegeram. Os décimos já vêm calculados dentro de cada disputa;
 * aqui só se somam estados e os dois grupos (com e sem quem já tinha o cargo). Decil 0 = não declarou bens.
 */
export function escadaPatrimonio(linhas: LinhaDecil[], ano: number, cargo: string, semCargo = false): { semBens: Degrau | null; degraus: Degrau[] } {
  const soma = new Map<number, { candidatos: number; eleitos: number }>();
  for (const l of linhas) {
    if (l.ano !== ano || l.cargo !== cargo || (semCargo && l.tinha_cargo)) continue;
    const s = soma.get(l.decil) ?? { candidatos: 0, eleitos: 0 };
    s.candidatos += Number(l.candidatos); s.eleitos += Number(l.eleitos);
    soma.set(l.decil, s);
  }
  const degrau = (decil: number): Degrau | null => {
    const s = soma.get(decil);
    return s && s.candidatos > 0 ? { decil, ...s, taxa: s.eleitos / s.candidatos } : null;
  };
  return { semBens: degrau(0), degraus: Array.from({ length: 10 }, (_, i) => degrau(i + 1)).filter((d): d is Degrau => d !== null) };
}

/** O degrau de um décimo (ou posição), se existir. */
export function degrauDe(degraus: Degrau[], n: number): Degrau | null {
  return degraus.find((d) => d.decil === n) ?? null;
}

/** A tabela pat_posicoes da q2: disputas de um eleito só, por posição no patrimônio (1 = o mais rico, 4 = 4º ou abaixo, 0 = sem bens). */
export interface LinhaPosicao { ano: number; cargo: string; uf: string | null; reeleicao: boolean; posicao: number; candidatos: number; eleitos: number }

/**
 * Prefeito (e outros cargos de um eleito só): em quantas de cada 100 vezes venceu o candidato que era o mais rico da
 * disputa, o 2º, o 3º, o 4º ou abaixo, e quem não declarou bens. Somam-se os estados. semReeleicao = só as disputas sem
 * ninguém tentando a reeleição. O campo `decil` do Degrau guarda a posição (0 a 4).
 */
export function vitoriasPorPosicao(linhas: LinhaPosicao[], ano: number, cargo: string, semReeleicao = false): { semBens: Degrau | null; degraus: Degrau[] } {
  const soma = new Map<number, { candidatos: number; eleitos: number }>();
  for (const l of linhas) {
    if (l.ano !== ano || l.cargo !== cargo || (semReeleicao && l.reeleicao)) continue;
    const s = soma.get(l.posicao) ?? { candidatos: 0, eleitos: 0 };
    s.candidatos += Number(l.candidatos); s.eleitos += Number(l.eleitos);
    soma.set(l.posicao, s);
  }
  const degrau = (posicao: number): Degrau | null => {
    const s = soma.get(posicao);
    return s && s.candidatos > 0 ? { decil: posicao, ...s, taxa: s.eleitos / s.candidatos } : null;
  };
  return { semBens: degrau(0), degraus: [1, 2, 3, 4].map(degrau).filter((d): d is Degrau => d !== null) };
}

/** Quantas vezes a taxa do décimo mais rico é a do menos rico (com bens); null sem os dois ou com zero embaixo. */
export function vezesTopoBase(degraus: Degrau[]): number | null {
  const base = degraus.find((d) => d.decil === 1), topo = degraus.find((d) => d.decil === 10);
  return base && topo && base.taxa > 0 ? topo.taxa / base.taxa : null;
}

// ---------- P8: público × privado (q8, tabelas fontes e medianas) ----------

export interface LinhaFontes {
  ano: number; cargo: string; eleito: boolean; fundo_eleitoral: number; fundo_partidario: number;
  doacoes_pessoas: number; recursos_proprios: number; outros_privados: number;
}
export interface Fundos { publico: number; privado: number; parte: number }

/** De onde veio o dinheiro de eleitos e de não eleitos na eleição (todos os cargos): a parte dos fundos públicos. */
export function fundosPorGrupo(linhas: LinhaFontes[], ano: number): { eleitos: Fundos; naoEleitos: Fundos } | null {
  const g = { eleitos: { publico: 0, privado: 0 }, naoEleitos: { publico: 0, privado: 0 } };
  for (const l of linhas) {
    if (l.ano !== ano) continue;
    const alvo = l.eleito ? g.eleitos : g.naoEleitos;
    alvo.publico += Number(l.fundo_eleitoral) + Number(l.fundo_partidario);
    alvo.privado += Number(l.doacoes_pessoas) + Number(l.recursos_proprios) + Number(l.outros_privados);
  }
  const fechar = (x: { publico: number; privado: number }): Fundos => ({ ...x, parte: x.publico + x.privado > 0 ? x.publico / (x.publico + x.privado) : 0 });
  if (g.eleitos.publico + g.eleitos.privado + g.naoEleitos.publico + g.naoEleitos.privado === 0) return null;
  return { eleitos: fechar(g.eleitos), naoEleitos: fechar(g.naoEleitos) };
}

export interface LinhaMedianaQ8 { ano: number; cargo: string; uf: string | null; eleito: boolean; mediana_total: number; mediana_publico: number; mediana_privado: number }
export interface Tipico { total: number; publico: number; privado: number }

/** O candidato típico (mediana) eleito e não eleito do cargo nos seis estados juntos, e quantas vezes um é o outro. */
export function tipicosDoCargo(linhas: LinhaMedianaQ8[], ano: number, cargo: string): { eleito: Tipico; naoEleito: Tipico; vezes: number | null } | null {
  const pega = (eleito: boolean) => linhas.find((l) => l.ano === ano && l.cargo === cargo && l.uf == null && l.eleito === eleito);
  const e = pega(true), n = pega(false);
  if (!e || !n) return null;
  const t = (l: LinhaMedianaQ8): Tipico => ({ total: Number(l.mediana_total), publico: Number(l.mediana_publico), privado: Number(l.mediana_privado) });
  return { eleito: t(e), naoEleito: t(n), vezes: Number(n.mediana_total) > 0 ? Number(e.mediana_total) / Number(n.mediana_total) : null };
}

// ---------- P9: propaganda (q9, tabelas geral e referencia; peças de /api/dinheiro/pecas) ----------
// A seção divide só o dinheiro de propaganda ("de cada R$ 100 gastos com propaganda") e diz, ao lado, quanto a propaganda
// pesou no gasto total. A segunda faixa segue um cargo (presidente) eleição a eleição.

export interface LinhaPropaganda { ano: number; cargo: string; uf: string | null; grupo: string; campanhas?: number; soma_centavos: number; despesas_centavos: number }
/** A campanha típica (tabela referencia da q9): a mediana da parcela de cada tipo, por cargo + ano + UF (presidente: 'BR'). */
export interface LinhaTipicaPropaganda { ano: number; cargo: string; uf: string; grupo: string; mediana: number; campanhas: number }
export type TipoPropaganda = "fisica" | "digital" | "audiovisual";
/** A ordem dos pedaços na barra: a mesma em todos os cargos, para comparar de cima para baixo. */
export const TIPOS_PROPAGANDA: TipoPropaganda[] = ["fisica", "digital", "audiovisual"];
export const ROTULO_PROPAGANDA: Record<TipoPropaganda, string> = { fisica: "Impresso e de rua", digital: "Internet", audiovisual: "Rádio, TV e vídeo" };
/** O que cada tipo reúne, para a legenda. */
export const EXEMPLOS_PROPAGANDA: Record<TipoPropaganda, string> = {
  fisica: "santinhos, adesivos, jornais, carro de som", digital: "impulsionamento e páginas", audiovisual: "programas, vídeos e jingles",
};
/** O tipo como sujeito de uma frase ("a internet fica com R$ 59"). */
export const PROPAGANDA_NA_FRASE: Record<TipoPropaganda, string> = { fisica: "o impresso e de rua", digital: "a internet", audiovisual: "rádio, TV e vídeo" };
/** O tipo depois de um verbo de gasto ("puseram R$ 59 na internet"). */
export const PROPAGANDA_EM: Record<TipoPropaganda, string> = { fisica: "em impresso e de rua", digital: "na internet", audiovisual: "em rádio, TV e vídeo" };
/** O cargo que a manchete põe em contraste com os outros, e cuja série vira a segunda faixa. */
export const CARGO_CONTRASTE_P9 = "Presidente";
/** A primeira eleição em que a lei permitiu pagar para impulsionar conteúdo na internet (Lei 13.488/2017). */
export const ANO_IMPULSIONAMENTO = 2018;
/** Abaixo disso (de cada R$ 100), o pedaço da barra fica sem número: o valor está na descrição e na legenda. */
export const MIN_NUMERO_BARRA = 5;
/** Abaixo disso, o número do pedaço sai em letra menor. */
export const ESTREITO_BARRA = 9;

export interface PropagandaCargo {
  ano: number; cargo: string; campanhas: number | null;
  /** De cada R$ 100 gastos com propaganda (maiores restos: os três somam 100). */ de100: Record<TipoPropaganda, number>;
  /** Propaganda ÷ todas as despesas das mesmas campanhas (0 a 1). */ parteDoGasto: number;
}

/** A divisão da propaganda de um cargo num ano (seis estados juntos ou, para presidente, a campanha nacional). */
export function propagandaDoCargo(linhas: LinhaPropaganda[], ano: number, cargo: string): PropagandaCargo | null {
  const doCargo = linhas.filter((l) => l.ano === ano && l.cargo === cargo && l.uf == null);
  if (!doCargo.length) return null;
  const valores = TIPOS_PROPAGANDA.map((t) => doCargo.filter((l) => l.grupo === `propaganda_${t}`).reduce((s, l) => s + Number(l.soma_centavos), 0));
  const propaganda = valores.reduce((s, v) => s + v, 0);
  const total = Number(doCargo[0].despesas_centavos);
  if (propaganda <= 0 || !(total > 0)) return null;
  const inteiros = maioresRestos(valores);
  const campanhas = doCargo[0].campanhas == null ? null : Number(doCargo[0].campanhas);
  return {
    ano, cargo, campanhas,
    de100: Object.fromEntries(TIPOS_PROPAGANDA.map((t, i) => [t, inteiros[i]])) as Record<TipoPropaganda, number>,
    parteDoGasto: propaganda / total,
  };
}

/** Todas as eleições de um cargo, da mais antiga à mais recente (a segunda faixa). */
export function serieDoCargo(linhas: LinhaPropaganda[], cargo: string): PropagandaCargo[] {
  const anos = [...new Set(linhas.filter((l) => l.cargo === cargo && l.uf == null).map((l) => l.ano))].sort((a, b) => a - b);
  return anos.map((ano) => propagandaDoCargo(linhas, ano, cargo)).filter((p): p is PropagandaCargo => p !== null);
}

/** O tipo que levou mais (empate: o primeiro na ordem da barra). */
export const tipoLider = (p: PropagandaCargo): TipoPropaganda => TIPOS_PROPAGANDA.reduce((a, t) => (p.de100[t] > p.de100[a] ? t : a));

/** Os pedaços de uma barra, na ordem fixa: o número só quando cabe (pedaço estreito: letra menor). */
export function segmentosBarra(de100: Record<TipoPropaganda, number>): { tipo: TipoPropaganda; de100: number; numero: boolean; estreito: boolean }[] {
  return TIPOS_PROPAGANDA.map((tipo) => ({ tipo, de100: de100[tipo], numero: de100[tipo] >= MIN_NUMERO_BARRA, estreito: de100[tipo] < ESTREITO_BARRA }));
}

/** A campanha típica de um cargo, por ano: a mediana da parcela de cada tipo, em reais de cada R$ 100. Só anos com os três tipos. */
export function tipicaDoCargo(linhas: LinhaTipicaPropaganda[], cargo: string, uf = "BR"): Map<number, Record<TipoPropaganda, number>> {
  const porAno = new Map<number, Partial<Record<TipoPropaganda, number>>>();
  for (const l of linhas) {
    if (l.cargo !== cargo || l.uf !== uf) continue;
    const tipo = TIPOS_PROPAGANDA.find((t) => l.grupo === `propaganda_${t}`);
    if (!tipo) continue;
    const r = porAno.get(l.ano) ?? {};
    r[tipo] = Math.round(Number(l.mediana) * 100);
    porAno.set(l.ano, r);
  }
  const out = new Map<number, Record<TipoPropaganda, number>>();
  for (const [ano, r] of porAno) if (TIPOS_PROPAGANDA.every((t) => r[t] !== undefined)) out.set(ano, r as Record<TipoPropaganda, number>);
  return out;
}

/** Uma peça de propaganda de /api/dinheiro/pecas (o que a descrição da despesa diz que foi comprado). */
export interface PecaPropaganda { termo: string; grupo: string; generico: boolean; centavos: number }

/** A resposta de /api/dinheiro/pecas; "em preparação" (202), erro ou lista vazia viram null. */
export function lerPecas(resposta: unknown): PecaPropaganda[] | null {
  if (!Array.isArray(resposta)) return null;
  const pecas = resposta
    .filter((t): t is Record<string, unknown> => !!t && typeof t === "object" && typeof (t as Record<string, unknown>).termo === "string")
    .map((t) => ({ termo: t.termo as string, grupo: String(t.grupo ?? ""), generico: t.generico === true, centavos: Number(t.centavos) || 0 }));
  return pecas.length ? pecas : null;
}

/** A parte de uma peça na propaganda do recorte (0 a 1): a soma das peças é o total de propaganda. */
function parteDaPeca(pecas: PecaPropaganda[], termo: string): number {
  const total = pecas.reduce((s, p) => s + p.centavos, 0);
  const p = pecas.find((x) => x.termo === termo);
  return total > 0 && p ? p.centavos / total : 0;
}

/** Artigo das peças que podem entrar na manchete ("e o santinho, menos de R$ 1"); sem artigo conhecido, vai sem. */
const ARTIGO_PECA: Record<string, string> = { santinho: "o", adesivo: "o", panfleto: "o", jornal: "o", "bóton": "o", bandeira: "a", faixa: "a" };
/** Abaixo disso (fração da propaganda), a peça "sumiu" no cargo de contraste. */
const PECA_SUMIU = 0.05;
const listaPt = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);
const faixaReais = (a: number, b: number) => (a === b ? `R$ ${a}` : `de R$ ${a} a R$ ${b}`);
const reaisDe100 = (parte: number) => (parte < 0.01 ? "menos de R$ 1" : `R$ ${Math.round(parte * 100)}`);

export interface CargoP9 { prop: PropagandaCargo; pecas: PecaPropaganda[] | null }
export interface MancheteP9 { chave: "pecas" | "tipos" | "simples"; valores: Record<string, string | number> }

/**
 * A manchete única da seção, comparando os cargos com o de contraste (presidente). Três níveis, do mais concreto ao mais
 * simples, conforme o que os dados sustentam:
 * - "pecas": os outros cargos têm as mesmas duas peças específicas no topo, o contraste lidera na internet e uma das duas
 *   peças quase some nele ("adesivo e santinho levam de R$ 40 a R$ 50…; na de presidente, a internet leva R$ 59…");
 * - "tipos": os outros cargos têm o mesmo tipo líder e o contraste, outro (sem as peças, ou se elas não se repetem);
 * - "simples": a divisão do primeiro cargo.
 */
export function mancheteP9(cargos: CargoP9[]): MancheteP9 | null {
  if (!cargos.length) return null;
  const pres = cargos.find((c) => c.prop.cargo === CARGO_CONTRASTE_P9);
  const outros = cargos.filter((c) => c !== pres);
  if (pres && outros.length) {
    const nomes = listaPt(outros.map((c) => c.prop.cargo.toLowerCase()));
    const pecasPres = pres.pecas;
    if (pecasPres && tipoLider(pres.prop) === "digital" && outros.every((c) => c.pecas)) {
      const pares = outros.map((c) => c.pecas!.filter((t) => !t.generico).sort((a, b) => b.centavos - a.centavos).slice(0, 2).map((t) => t.termo));
      const [x, y] = pares[0];
      if (x && y && pares.every((p) => p.length === 2 && p.includes(x) && p.includes(y))) {
        const noTotal = (termo: string) => outros.reduce((s, c) => s + parteDaPeca(c.pecas!, termo), 0);
        const [p1, p2] = [x, y].sort((a, b) => noTotal(b) - noTotal(a));
        const somas = outros.map((c) => Math.round((parteDaPeca(c.pecas!, p1) + parteDaPeca(c.pecas!, p2)) * 100));
        const menor = parteDaPeca(pecasPres, p1) <= parteDaPeca(pecasPres, p2) ? p1 : p2;
        if (parteDaPeca(pecasPres, menor) < PECA_SUMIU) {
          return {
            chave: "pecas",
            valores: {
              cargos: nomes, pecas: `${p1} e ${p2}`, faixa: faixaReais(Math.min(...somas), Math.max(...somas)), internet: pres.prop.de100.digital,
              peca: [ARTIGO_PECA[menor], menor].filter(Boolean).join(" "), resto: reaisDe100(parteDaPeca(pecasPres, menor)),
            },
          };
        }
      }
    }
    const lideres = outros.map((c) => tipoLider(c.prop));
    const tPres = tipoLider(pres.prop);
    if (lideres.every((t) => t === lideres[0]) && tPres !== lideres[0]) {
      const vs = outros.map((c) => c.prop.de100[lideres[0]]);
      return {
        chave: "tipos",
        valores: { cargos: nomes, tipo: PROPAGANDA_NA_FRASE[lideres[0]], faixa: faixaReais(Math.min(...vs), Math.max(...vs)), tipoPres: PROPAGANDA_NA_FRASE[tPres], valorPres: pres.prop.de100[tPres] },
      };
    }
  }
  const c = cargos[0].prop, t = tipoLider(c);
  return { chave: "simples", valores: { cargo: c.cargo.toLowerCase(), ano: c.ano, valor: c.de100[t], tipo: PROPAGANDA_EM[t] } };
}

/** O gráfico de inclinação da segunda faixa: posições prontas para o SVG. */
export interface Inclinacao {
  anos: { ano: number; x: number }[];
  linhas: { tipo: TipoPropaganda; pontos: { x: number; y: number; v: number }[]; yInicio: number; yFim: number }[];
  /** onde a internet passa rádio, TV e vídeo (o primeiro cruzamento), com as duas eleições do trecho */
  cruzamento: { x: number; y: number; de: number; ate: number } | null;
  topo: number; base: number;
}

/**
 * Uma linha por tipo ligando as eleições, na escala de 0 ao múltiplo de 10 acima do maior valor. Os rótulos das pontas
 * se afastam (`vao`) para não se sobrepor; o cruzamento marca onde a internet passa rádio, TV e vídeo.
 */
export function inclinacaoPropaganda(
  serie: PropagandaCargo[],
  d = { esquerda: 70, direita: 530, topo: 24, base: 290, vao: 18 },
): Inclinacao | null {
  if (serie.length < 2) return null;
  const max = Math.max(10, Math.ceil(Math.max(...serie.flatMap((s) => TIPOS_PROPAGANDA.map((t) => s.de100[t]))) / 10) * 10);
  const x = escala(0, serie.length - 1, d.esquerda, d.direita);
  const y = escala(0, max, d.base, d.topo);
  const linhas = TIPOS_PROPAGANDA.map((tipo) => ({ tipo, pontos: serie.map((s, i) => ({ x: x(i), y: y(s.de100[tipo]), v: s.de100[tipo] })) }));
  const inicio = espalhar(linhas.map((l) => l.pontos[0].y), d.vao, d.topo - 6, d.base + 6);
  const fim = espalhar(linhas.map((l) => l.pontos[l.pontos.length - 1].y), d.vao, d.topo - 6, d.base + 6);
  let cruzamento: Inclinacao["cruzamento"] = null;
  for (let i = 0; i + 1 < serie.length && !cruzamento; i++) {
    const a = serie[i].de100.digital - serie[i].de100.audiovisual, b = serie[i + 1].de100.digital - serie[i + 1].de100.audiovisual;
    if (a < 0 && b > 0) {
      const t = a / (a - b);
      const v = serie[i].de100.digital + (serie[i + 1].de100.digital - serie[i].de100.digital) * t;
      cruzamento = { x: x(i) + (x(i + 1) - x(i)) * t, y: y(v), de: serie[i].ano, ate: serie[i + 1].ano };
    }
  }
  return {
    anos: serie.map((s, i) => ({ ano: s.ano, x: x(i) })),
    linhas: linhas.map((l, k) => ({ ...l, yInicio: inicio[k], yFim: fim[k] })),
    cruzamento, topo: d.topo, base: d.base,
  };
}

/**
 * Os números da segunda faixa: a manchete ("troca" quando a internet começa atrás de rádio, TV e vídeo e termina na
 * frente; senão "subida"), a confirmação pela campanha típica (só com a típica da primeira e da última eleição) e a nota
 * do impulsionamento (só quando a série começa no ano em que ele passou a valer).
 */
export function textosSerieP9(serie: PropagandaCargo[], tipica: Map<number, Record<TipoPropaganda, number>>): {
  chave: "troca" | "subida"; valores: Record<string, string | number>; tipica: Record<string, number> | null; impulsionamento: boolean;
} | null {
  if (serie.length < 2) return null;
  const a = serie[0], z = serie[serie.length - 1];
  const troca = a.de100.audiovisual > a.de100.digital && z.de100.digital > z.de100.audiovisual;
  const ta = tipica.get(a.ano), tz = tipica.get(z.ano);
  return {
    chave: troca ? "troca" : "subida",
    valores: { cargo: a.cargo.toLowerCase(), anoIni: a.ano, anoFim: z.ano, dIni: a.de100.digital, dFim: z.de100.digital, avIni: a.de100.audiovisual, avFim: z.de100.audiovisual },
    tipica: ta && tz ? { dIni: ta.digital, dFim: tz.digital, avIni: ta.audiovisual, avFim: tz.audiovisual } : null,
    impulsionamento: a.ano === ANO_IMPULSIONAMENTO,
  };
}

// ---------- P5: voto de legenda (q5, tabela legenda) ----------

/** A parte dos votos dada só ao partido (legenda ÷ legenda + nominais) em cada eleição, nos seis estados. */
export function legendaPorAno(linhas: LinhaLegenda[]): { ano: number; parte: number; legenda: number; municipal: boolean }[] {
  const soma = new Map<number, { leg: number; tot: number }>();
  for (const l of linhas) {
    const s = soma.get(l.ano) ?? { leg: 0, tot: 0 };
    s.leg += Number(l.votos_legenda); s.tot += Number(l.votos_legenda) + Number(l.votos_nominais);
    soma.set(l.ano, s);
  }
  return [...soma.entries()].sort((a, b) => a[0] - b[0]).filter(([, s]) => s.tot > 0)
    .map(([ano, s]) => ({ ano, parte: s.leg / s.tot, legenda: s.leg, municipal: ano % 4 === 0 }));
}

// ---------- P5: quem vota só no partido (análise q5_legenda) ----------

/** O recorte único da seção: manchete, barras e cartão são de deputado federal; a linha do tempo junta o vereador. */
export const CARGO_P5 = "Deputado federal";

export interface LinhaSerieLeg { ano: number; cargo: string; votos_legenda: number; votos_nominais: number }
export interface LinhaPartidoLeg {
  ano: number; cargo: string; numero: number; partido: string; votos_legenda: number; votos_nominais: number; ufs_legenda_maior: string | null;
}
export interface LinhaExclusaoLeg { ano: number; cargo: string; uf: string; votos_legenda: number }

const proporcaoLeg = (legenda: number, nominais: number) => (legenda + nominais > 0 ? legenda / (legenda + nominais) : 0);

/** A linha do tempo: deputado federal nos anos gerais e vereador nos municipais, a parte dos votos só na legenda. */
export function serieLegendaP5(linhas: LinhaSerieLeg[]): { deputados: { ano: number; valor: number; municipal: boolean }[]; vereadores: { ano: number; valor: number; municipal: boolean }[] } {
  const de = (cargo: string, municipal: boolean) => linhas.filter((l) => l.cargo === cargo).sort((a, b) => a.ano - b.ano)
    .map((l) => ({ ano: l.ano, valor: proporcaoLeg(Number(l.votos_legenda), Number(l.votos_nominais)), municipal }));
  return { deputados: de(CARGO_P5, false), vereadores: de("Vereador", true) };
}

export interface BarraLeg { partido: string; proporcao: number; legenda: number; votos: number; ufs: string[] }

/**
 * As barras de um ano (deputado federal): os partidos com pelo menos `piso` dos votos do cargo, ordenados pela parte
 * dos próprios votos dada só à legenda (a maior primeiro), só os `n` primeiros se pedido, e a média geral (todos os
 * partidos somados, antes da divisão).
 */
export function barrasLegenda(linhas: LinhaPartidoLeg[], ano: number, piso = 0.01, n = Infinity): { itens: BarraLeg[]; media: number } | null {
  const doAno = linhas.filter((l) => l.ano === ano && l.cargo === CARGO_P5);
  const votos = doAno.reduce((t, l) => t + Number(l.votos_legenda) + Number(l.votos_nominais), 0);
  if (votos === 0) return null;
  const legenda = doAno.reduce((t, l) => t + Number(l.votos_legenda), 0);
  const itens = doAno
    .map((l) => ({
      partido: l.partido, legenda: Number(l.votos_legenda), votos: Number(l.votos_legenda) + Number(l.votos_nominais),
      proporcao: proporcaoLeg(Number(l.votos_legenda), Number(l.votos_nominais)), ufs: l.ufs_legenda_maior ? l.ufs_legenda_maior.split(",") : [],
    }))
    .filter((b) => b.votos >= piso * votos)
    .sort((a, b) => b.proporcao - a.proporcao || a.partido.localeCompare(b.partido))
    .slice(0, n);
  return { itens, media: legenda / votos };
}

/**
 * O caso do cartão: o partido com a maior proporção na penúltima eleição geral, entre os que tiveram pelo menos `piso`
 * dos votos, que caíram na última e que não estavam sinalizados (legenda acima dos nominais) naquele ano. A regra mora
 * aqui; o nome do partido nunca é escrito na página.
 */
export function destaqueLegenda(linhas: LinhaPartidoLeg[], piso = 0.01): {
  partido: string; ref: { ano: number; proporcao: number }; depois: { ano: number; proporcao: number };
  serie: { ano: number; proporcao: number }[];
} | null {
  const federal = linhas.filter((l) => l.cargo === CARGO_P5);
  const anos = [...new Set(federal.map((l) => l.ano))].sort((a, b) => a - b);
  if (anos.length < 2) return null;
  const anoRef = anos[anos.length - 2], anoDepois = anos[anos.length - 1];
  const ref = barrasLegenda(federal, anoRef, piso), depois = barrasLegenda(federal, anoDepois, 0);
  if (!ref || !depois) return null;
  const candidatos = ref.itens.filter((b) => {
    const d = depois.itens.find((x) => x.partido === b.partido);
    return b.ufs.length === 0 && d !== undefined && d.proporcao < b.proporcao;
  });
  const top = candidatos[0];   // as barras já vêm da maior proporção para a menor
  if (!top) return null;
  const serie = anos.flatMap((ano) => {
    const l = federal.find((x) => x.ano === ano && x.partido === top.partido);
    return l ? [{ ano, proporcao: proporcaoLeg(Number(l.votos_legenda), Number(l.votos_nominais)) }] : [];
  });
  return {
    partido: top.partido, ref: { ano: anoRef, proporcao: top.proporcao },
    depois: { ano: anoDepois, proporcao: depois.itens.find((x) => x.partido === top.partido)!.proporcao }, serie,
  };
}

/** As UFs que ficaram fora da conta, por ano: "Amapá" em 2026. Vazio quando a API não devolve exclusões. */
export function exclusoesPorAno(linhas: LinhaExclusaoLeg[], nomes: Record<string, string>): { ano: number; lista: string }[] {
  const anos = [...new Set(linhas.map((l) => l.ano))].sort((a, b) => a - b);
  return anos.map((ano) => ({
    ano, lista: new Intl.ListFormat("pt-BR").format([...new Set(linhas.filter((l) => l.ano === ano).map((l) => nomes[l.uf] ?? l.uf))].sort()),
  }));
}

/** Os sinalizados entre as barras, por UF: "PE (PDT)", "RR (PP e PCdoB)". Vazio sem nenhum. */
export function listaSinalizados(itens: BarraLeg[]): string {
  const porUf = new Map<string, string[]>();
  for (const b of itens) for (const uf of b.ufs) porUf.set(uf, [...(porUf.get(uf) ?? []), b.partido]);
  const fmt = new Intl.ListFormat("pt-BR");
  return fmt.format([...porUf.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([uf, ps]) => `${uf} (${fmt.format(ps)})`));
}

export interface FatiaLeg extends BarraLeg { fatia: number }

/**
 * As barras da seção num ano (deputado federal): os `n` partidos com a maior fatia do total de votos só na legenda
 * (todos os partidos somados no denominador), com a parte dos votos do próprio partido que foi só para a legenda, e
 * quanto os `n` somam juntos. Sem piso: um partido pequeno não chega a ter uma fatia grande.
 */
export function fatiasLegenda(linhas: LinhaPartidoLeg[], ano: number, n = 5): { itens: FatiaLeg[]; soma: number; totalLegenda: number } | null {
  const todos = barrasLegenda(linhas, ano, 0);
  const totalLegenda = todos?.itens.reduce((t, b) => t + b.legenda, 0) ?? 0;
  if (!todos || totalLegenda === 0) return null;
  const itens = todos.itens.map((b) => ({ ...b, fatia: b.legenda / totalLegenda }))
    .sort((a, b) => b.fatia - a.fatia || a.partido.localeCompare(b.partido)).slice(0, n);
  return { itens, soma: itens.reduce((t, b) => t + b.fatia, 0), totalLegenda };
}

/** A maior fatia entre os anos: a mesma escala nas pílulas de ano, para comparar um ano com o outro. */
export const maiorFatia = (anos: { itens: FatiaLeg[] }[]) => Math.max(0.0001, ...anos.flatMap((a) => a.itens.map((b) => b.fatia)));

// ---------- Índice das teclas: qual seção está na tela ----------

/**
 * A seção ativa no trilho de teclas: a última cujo topo já passou da `linha` (perto do alto da tela, onde as âncoras
 * levam). No fim da página, quando as últimas seções não chegam a subir até a linha, vale a última que aparece na tela.
 * Antes da primeira, nenhuma. Não depende da altura das seções nem da tela (uma seção baixa não deixa a seguinte acesa).
 */
export function secaoAtiva(tops: { id: string; top: number }[], { linha, altura, noFim }: { linha: number; altura: number; noFim: boolean }): string | null {
  if (noFim) {
    const visiveis = tops.filter((t) => t.top < altura);
    if (visiveis.length) return visiveis[visiveis.length - 1].id;
  }
  let atual: string | null = null;
  for (const t of tops) if (t.top <= linha) atual = t.id;
  return atual;
}

// ---------- Legislativo: renovação (legislativo, tabela cadeiras) ----------

export const ORDEM_RENOVACAO: Renovacao[] = ["reeleito", "ja_eleito", "estreante"];

/** As cadeiras da casa nos seis estados, contadas por renovação, e a lista na ordem dos blocos (para o hemiciclo). */
export function renovacaoDaCasa(linhas: LinhaCadeira[], ano: number, casa: Casa): { total: number; contagem: Record<Renovacao, number>; ordem: Renovacao[] } {
  const contagem: Record<Renovacao, number> = { reeleito: 0, ja_eleito: 0, estreante: 0 };
  for (const l of linhas) if (l.ano === ano && l.casa === casa && contagem[l.renovacao] !== undefined) contagem[l.renovacao] += 1;
  const ordem = ORDEM_RENOVACAO.flatMap((r) => Array<Renovacao>(contagem[r]).fill(r));
  return { total: ordem.length, contagem, ordem };
}

// ---------- P10: o que acontece depois de um mandato (q10_carreira) ----------

export type DestinoQ10 = "reeleito" | "perdeu_reeleicao" | "outro_eleito" | "outro_perdeu" | "limite" | "nao_disputou";
export interface LinhaDestinoQ10 { cargo: string; ano_mandato: number; ano_seguinte: number; destino: DestinoQ10; n: number }
export interface LinhaExclusaoQ10 { cargo: string; ano_mandato: number; ano_seguinte: number; uf: string; mandatos: number }
export interface LinhaVitoriasQ10 { ate: number; pessoas: number; uma_vez: number; eleicoes: number; de: number; ate_ano: number }
export interface LinhaExtremoQ10 { tipo: "sem_vitoria" | "recorde"; id_candidato: number; nome: string; uf: string; disputas: number; mandatos: number; estreia: number; ultimo_ano: number; cargos: string }
export interface LinhaExtremoAnoQ10 { id_candidato: number; ano: number; cargo: string; eleito: boolean }

/** Os cargos da seção, na ordem do controle, com o plural da manchete. */
export const CARGOS_P10: { cargo: string; plural: string }[] = [
  { cargo: "Vereador", plural: "vereadores" },
  { cargo: "Prefeito", plural: "prefeitos" },
  { cargo: "Deputado estadual", plural: "deputados estaduais" },
  { cargo: "Deputado federal", plural: "deputados federais" },
];

/** Os destinos agrupados para a grade de 100, na ordem em que as células se preenchem. */
export type GrupoDestino = "reeleito" | "outro_eleito" | "perdeu" | "limite" | "fora";
export const GRUPOS_DESTINO: { grupo: GrupoDestino; rotulo: string; destinos: DestinoQ10[] }[] = [
  { grupo: "reeleito", rotulo: "se reelegeram", destinos: ["reeleito"] },
  { grupo: "outro_eleito", rotulo: "se elegeram para outro cargo", destinos: ["outro_eleito"] },
  { grupo: "perdeu", rotulo: "disputaram e perderam", destinos: ["perdeu_reeleicao", "outro_perdeu"] },
  { grupo: "limite", rotulo: "estavam no 2º mandato seguido e não podiam tentar o 3º", destinos: ["limite"] },
  { grupo: "fora", rotulo: "não disputaram", destinos: ["nao_disputou"] },
];

export interface DestinoMandato {
  cargo: string; ano: number; seguinte: number; total: number;
  /** os grupos com alguém, na ordem de GRUPOS_DESTINO; de100 soma 100 (maiores restos) */
  grupos: { grupo: GrupoDestino; rotulo: string; n: number; de100: number }[];
  /** de quem tentou a reeleição (mesmo cargo, mesmo lugar), quantos venceram, eleição a eleição */
  tentaram: { ano: number; seguinte: number; taxa: number }[];
}

/**
 * O destino de quem se elegeu para o cargo na eleição mais recente que já tem a seguinte na base: de cada 100, quantos
 * se reelegeram, se elegeram para outro cargo, perderam ou não disputaram. E, em todas as eleições, a taxa de vitória
 * de quem tentou a reeleição (reeleitos ÷ reeleitos + derrotados na reeleição). null sem mandatos do cargo.
 */
export function destinoDoMandato(linhas: LinhaDestinoQ10[], cargo: string): DestinoMandato | null {
  const doCargo = linhas.filter((l) => l.cargo === cargo);
  const anos = [...new Set(doCargo.map((l) => l.ano_mandato))].sort((a, b) => a - b);
  const ano = anos.at(-1);
  if (ano === undefined) return null;
  const soma = (a: number, ds: DestinoQ10[]) => doCargo.filter((l) => l.ano_mandato === a && ds.includes(l.destino)).reduce((s, l) => s + Number(l.n), 0);
  const ns = GRUPOS_DESTINO.map((g) => soma(ano, g.destinos));
  const total = ns.reduce((s, n) => s + n, 0);
  if (total <= 0) return null;
  const de100 = maioresRestos(ns);
  const tentaram = anos.flatMap((a) => {
    const r = soma(a, ["reeleito"]), p = soma(a, ["perdeu_reeleicao"]);
    const seguinte = doCargo.find((l) => l.ano_mandato === a)!.ano_seguinte;
    return r + p > 0 ? [{ ano: a, seguinte, taxa: r / (r + p) }] : [];
  });
  return {
    cargo, ano, seguinte: doCargo.find((l) => l.ano_mandato === ano)!.ano_seguinte, total,
    grupos: GRUPOS_DESTINO.flatMap((g, i) => (ns[i] > 0 ? [{ grupo: g.grupo, rotulo: g.rotulo, n: ns[i], de100: de100[i] }] : [])),
    tentaram,
  };
}

/** A taxa de quem tentou a reeleição na eleição mais recente é a maior (ou a menor) da série? null com menos de 3 eleições. */
export function recordeReeleicao(tentaram: { taxa: number }[]): "maior" | "menor" | null {
  if (tentaram.length < 3) return null;
  const ult = tentaram.at(-1)!.taxa, antes = tentaram.slice(0, -1).map((t) => t.taxa);
  return ult > Math.max(...antes) ? "maior" : ult < Math.min(...antes) ? "menor" : null;
}

/** As UFs fora da conta no ciclo mostrado (sem resultado na eleição seguinte), em ordem de sigla. */
export const exclusoesDoCiclo = (linhas: LinhaExclusaoQ10[], cargo: string, ano: number) =>
  [...new Set(linhas.filter((l) => l.cargo === cargo && l.ano_mandato === ano).map((l) => l.uf))].sort();

/** Uma pessoa do cartão de extremos, com a linha do tempo de todas as eleições da base (null = não disputou). */
export interface CarreiraExtremo {
  id: number; nome: string; uf: string; disputas: number; mandatos: number; cargos: string[];
  anos: { ano: number; cargo: string | null; eleito: boolean | null }[];
}

/**
 * Os dois extremos da carreira (q10_carreira): quem mais disputou sem nunca se eleger e quem mais se elegeu, cada um com
 * uma linha do tempo de `de` a `ate`, de 2 em 2 anos. O nome vem como nome próprio.
 */
export function extremosCarreira(extremos: LinhaExtremoQ10[], anos: LinhaExtremoAnoQ10[], de: number, ate: number): { semVitoria: CarreiraExtremo[]; recorde: CarreiraExtremo[] } {
  const eleicoes = Array.from({ length: Math.floor((ate - de) / 2) + 1 }, (_, i) => de + i * 2);
  const montar = (x: LinhaExtremoQ10): CarreiraExtremo => {
    const dela = new Map(anos.filter((a) => a.id_candidato === x.id_candidato).map((a) => [a.ano, a]));
    return {
      id: x.id_candidato, nome: nomeProprio(x.nome), uf: x.uf, disputas: Number(x.disputas), mandatos: Number(x.mandatos),
      cargos: x.cargos ? x.cargos.split(", ") : [],
      anos: eleicoes.map((ano) => { const a = dela.get(ano); return { ano, cargo: a?.cargo ?? null, eleito: a ? !!a.eleito : null }; }),
    };
  };
  return { semVitoria: extremos.filter((x) => x.tipo === "sem_vitoria").map(montar), recorde: extremos.filter((x) => x.tipo === "recorde").map(montar) };
}

/** "vereador, deputado estadual e prefeito": os cargos em minúsculas, numa lista. */
export const listaCargos = (cargos: string[]) => new Intl.ListFormat("pt-BR").format(cargos.map((c) => c.toLocaleLowerCase("pt-BR")));

// ---------- P4: instrução (q4) ----------

/** Os quatro graus de instrução dos eleitos do ano (só os do cargo, se pedido; municipais ou deputados de `eleitos_estado`) ao lado dos da população de 18 anos ou mais. */
export function instrucaoComparada(eleitos: LinhaEleitosEstado[], populacao: LinhaPopulacaoInstrucao[], ano: number, cargo?: string): { eleitos: number[]; populacao: number[]; nEleitos: number } | null {
  const pe = perfilEleitos(eleitos, { ano, cargo }), pp = perfilPopulacao(populacao);
  if (!pe.total || !pp.total) return null;
  return { eleitos: partes(pe), populacao: partes(pp), nEleitos: pe.total };
}

/** "3,4": quantas vezes a parte dos eleitos é a da população, com uma casa. */
export const vezes = (a: number, b: number) => (b > 0 ? (a / b).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : null);

export interface ExemploCamara {
  cod_ibge: string; nome: string; uf: string; id_municipio: number | null;
  vereadores: number; comSuperior: number; adultos: number; parteCamara: number; partePopulacao: number;
}

/**
 * A câmara de vereadores eleita no ano ao lado da população adulta, cidade a cidade (parte com curso superior completo):
 * em quantas a câmara tem parte maior, em quantas nenhum vereador tem superior, e o exemplo, a cidade em que a câmara
 * mais se distancia (em vezes) da população, entre as com pelo menos `minAdultos` adultos. null sem cidades com os dois.
 */
export function camarasXPopulacao(eleitos: LinhaEleitosInstrucao[], populacao: LinhaPopulacaoInstrucao[], municipios: LinhaMunicipio[], ano: number, minAdultos = 5000): {
  ano: number; cidades: number; camaraMaior: number; semSuperior: number; exemplo: ExemploCamara | null;
} | null {
  const cam = new Map<string, { uf: string; n: number; sup: number }>();
  for (const l of eleitos) {
    if (l.ano !== ano || l.cargo !== "Vereador") continue;
    const c = cam.get(l.cod_ibge) ?? { uf: l.uf, n: 0, sup: 0 };
    c.n += Number(l.eleitos); if (l.nivel === 4) c.sup += Number(l.eleitos);
    cam.set(l.cod_ibge, c);
  }
  const pop = new Map<string, { n: number; sup: number }>();
  for (const l of populacao) {
    const p = pop.get(l.cod_ibge) ?? { n: 0, sup: 0 };
    p.n += Number(l.populacao); if (l.nivel === 4) p.sup += Number(l.populacao);
    pop.set(l.cod_ibge, p);
  }
  const cidades = [...cam.entries()].flatMap(([ibge, c]) => {
    const p = pop.get(ibge);
    return c.n > 0 && p && p.n > 0 ? [{ ibge, c, p, parteCamara: c.sup / c.n, partePopulacao: p.sup / p.n }] : [];
  });
  if (!cidades.length) return null;
  const candidatas = cidades.filter((x) => x.p.n >= minAdultos && x.partePopulacao > 0)
    .sort((a, b) => b.parteCamara / b.partePopulacao - a.parteCamara / a.partePopulacao || a.ibge.localeCompare(b.ibge));
  const ex = candidatas[0];
  const mun = ex ? municipios.find((m) => m.cod_ibge === ex.ibge) : undefined;
  return {
    ano, cidades: cidades.length,
    camaraMaior: cidades.filter((x) => x.parteCamara > x.partePopulacao).length,
    semSuperior: cidades.filter((x) => x.c.sup === 0).length,
    exemplo: ex ? {
      cod_ibge: ex.ibge, nome: nomeProprio(mun?.nome ?? ex.ibge), uf: ex.c.uf, id_municipio: mun?.id_municipio ?? null,
      vereadores: ex.c.n, comSuperior: ex.c.sup, adultos: ex.p.n, parteCamara: ex.parteCamara, partePopulacao: ex.partePopulacao,
    } : null,
  };
}

// ---------- P6: idade (vies: eleitorado e votados) ----------

/** Idade média e partes de jovens (16 a 29) e idosos (60 ou mais) do eleitorado dos seis estados, eleição a eleição. */
export function idadeDoEleitorado(eleitorado: LinhaEleitorado[]): { ano: number; media: number; jovens: number; idosos: number }[] {
  const dados = { eleitorado, populacao: [] };
  const anos = [...new Set(eleitorado.map((l) => l.ano))].sort((a, b) => a - b);
  return anos.flatMap((ano) => {
    const media = medirIdade("eleitorado", dados, ano, "media"), jovens = medirIdade("eleitorado", dados, ano, "jovens"), idosos = medirIdade("eleitorado", dados, ano, "idosos");
    return media === null || jovens === null || idosos === null ? [] : [{ ano, media, jovens, idosos }];
  });
}

/** Correlação, município a município, entre a idade média do eleitorado e a dos candidatos votados no cargo. */
export function idadeXVotados(eleitorado: LinhaEleitorado[], votados: LinhaVotados[], ano: number, cargo: string): { r: number; n: number } | null {
  const xs = idadePorMunicipio("eleitorado", { eleitorado, populacao: [] }, ano, "media");
  const ys = votadosPorMunicipio(votados, ano, cargo);
  const pares = parear(xs, ys, [...xs.keys()]);
  const r = correlacao(pares);
  return r === null ? null : { r, n: pares.length };
}

/** A correlação em palavras neutras, para as duas idades. */
export function lerRelacao(r: number): string {
  const f = Math.abs(r);
  if (f < 0.1) return "quase nenhuma relação";
  return `relação ${f < 0.3 ? "fraca" : f < 0.5 ? "moderada" : "forte"}`;
}

// ---------- P6 na página inicial: a idade do eleitorado e o viés dos municípios (q6_idade_vies) ----------

export interface LinhaEleitoradoQ6 { ano: number; eleitores: number; jovens: number; idosos: number }
export interface LinhaQuintoQ6 { ano: number; quinto: number; municipios: number; idosos_min: number; idosos_max: number; vies: number }
export interface LinhaEstadoQ6 { ano: number; uf: string; municipios: number; vies: number }

/** A parte de 16 a 29 anos e a de 60 anos ou mais no eleitorado dos seis estados, eleição a eleição. */
export function serieEleitoradoP6(linhas: LinhaEleitoradoQ6[]): { ano: number; jovens: number; idosos: number }[] {
  return linhas.filter((l) => l.eleitores > 0).sort((a, b) => a.ano - b.ano)
    .map((l) => ({ ano: l.ano, jovens: l.jovens / l.eleitores, idosos: l.idosos / l.eleitores }));
}

/** Uma linha de um dos dois gráficos de pontos: o viés médio e a posição dele na escala de −100 a +100 (0 a 1). */
export interface PontoViesP6 { chave: string; vies: number; posicao: number; municipios: number }
export interface QuintoP6 extends PontoViesP6 { quinto: number; de: number; ate: number }
export interface EstadoP6 extends PontoViesP6 { uf: string }
/** A distância entre o menor e o maior ponto de um gráfico: em pontos de viés e nas posições da escala. */
export interface AmplitudeP6 { menor: number; maior: number; pontos: number; de: number; ate: number }

const amplitudeDe = (vs: number[]): AmplitudeP6 => {
  const menor = Math.min(...vs), maior = Math.max(...vs);
  return { menor, maior, pontos: Math.round(maior - menor), de: posicaoNaEscala(menor), ate: posicaoNaEscala(maior) };
};

/**
 * Os dois gráficos de um ano, na MESMA escala (−100 a +100, `posicaoNaEscala`): o viés médio dos municípios por quinto
 * da parte de eleitores com 60 anos ou mais (do mais jovem ao mais velho) e por estado (do mais à esquerda ao mais à
 * direita), cada um com a distância entre o menor e o maior ponto. Nulo se faltar um dos dois no ano.
 */
export function idadeOuLugar(quintos: LinhaQuintoQ6[], estados: LinhaEstadoQ6[], ano: number): { ano: number; idade: QuintoP6[]; lugar: EstadoP6[]; amplitude: { idade: AmplitudeP6; lugar: AmplitudeP6 } } | null {
  const idade = quintos.filter((l) => l.ano === ano).sort((a, b) => a.quinto - b.quinto)
    .map((l) => ({ chave: `q${l.quinto}`, quinto: l.quinto, de: l.idosos_min, ate: l.idosos_max, vies: l.vies, posicao: posicaoNaEscala(l.vies), municipios: l.municipios }));
  const lugar = estados.filter((l) => l.ano === ano).sort((a, b) => a.vies - b.vies || a.uf.localeCompare(b.uf))
    .map((l) => ({ chave: l.uf, uf: l.uf, vies: l.vies, posicao: posicaoNaEscala(l.vies), municipios: l.municipios }));
  if (idade.length < 2 || lugar.length < 2) return null;
  return { ano, idade, lugar, amplitude: { idade: amplitudeDe(idade.map((p) => p.vies)), lugar: amplitudeDe(lugar.map((p) => p.vies)) } };
}

export interface LinhaCorrelacaoQ6 { ano: number; uf: string | null; municipios: number; r: number | null }

/**
 * A correlação entre o viés e a parte de 60+ para a /sobre: uma linha para os seis estados (uf vazia) e uma por UF, em
 * ordem alfabética, com uma coluna por ano; o número de municípios é o do ano mais recente.
 */
export function tabelaCorrelacaoP6(linhas: LinhaCorrelacaoQ6[]): { anos: number[]; linhas: { uf: string | null; municipios: number; r: (number | null)[] }[] } {
  const anos = [...new Set(linhas.map((l) => l.ano))].sort((a, b) => a - b);
  const ufs = [...new Set(linhas.map((l) => l.uf))].sort((a, b) => (a === null ? -1 : b === null ? 1 : a.localeCompare(b)));
  return {
    anos,
    linhas: ufs.map((uf) => {
      const da = linhas.filter((l) => l.uf === uf);
      const recente = da.reduce((m, l) => (l.ano > m.ano ? l : m), da[0]);
      return { uf, municipios: recente.municipios, r: anos.map((ano) => da.find((l) => l.ano === ano)?.r ?? null) };
    }),
  };
}

/** Os anos com os dois gráficos, do mais antigo ao mais novo (as pílulas da seção). */
export const anosIdadeOuLugar = (quintos: LinhaQuintoQ6[], estados: LinhaEstadoQ6[]) =>
  [...new Set(quintos.map((l) => l.ano))].sort((a, b) => a - b).filter((ano) => idadeOuLugar(quintos, estados, ano) !== null);

/**
 * Qual texto vale para o ano: "padrao" quando a distância entre os estados é pelo menos o dobro da distância entre os
 * quintos de idade (o lugar pesa mais), "parecido" quando não. A manchete e a frase sob os gráficos usam a mesma regra.
 */
export const leituraIdadeLugar = (a: { idade: AmplitudeP6; lugar: AmplitudeP6 }): "padrao" | "parecido" =>
  a.lugar.maior - a.lugar.menor >= 2 * (a.idade.maior - a.idade.menor) ? "padrao" : "parecido";

/** "4 pontos", "1 ponto". */
export const emPontos = (n: number) => `${n} ${Math.abs(n) === 1 ? "ponto" : "pontos"}`;

const DE_FAIXA: Record<Faixa, string> = { e: "da esquerda", ce: "da centro-esquerda", c: "do centro", cd: "da centro-direita", d: "da direita" };
const PARA_FAIXA: Record<Faixa, string> = { e: "para a esquerda", ce: "para a centro-esquerda", c: "para o centro", cd: "para a centro-direita", d: "para a direita" };
const DENTRO_FAIXA: Record<Faixa, string> = { e: "dentro da esquerda", ce: "dentro da centro-esquerda", c: "dentro do centro", cd: "dentro da centro-direita", d: "dentro da direita" };

/**
 * Para onde o voto foi entre dois anos, em palavras das faixas de viés: "da centro-direita para o centro" ou, na mesma
 * faixa, "mais para a esquerda, dentro do centro". `sentido` escolhe a frase de contexto.
 */
export function movimentoVies(antes: number, depois: number): { sentido: "esquerda" | "direita" | "parado"; movimento: string } {
  const fa = faixaVies(antes), fd = faixaVies(depois);
  const sentido = depois < antes - 0.5 ? "esquerda" : depois > antes + 0.5 ? "direita" : "parado";
  if (fa !== fd) return { sentido, movimento: `${DE_FAIXA[fa]} ${PARA_FAIXA[fd]}` };
  return { sentido, movimento: sentido === "parado" ? `quase igual, ${DENTRO_FAIXA[fd]}` : `mais para a ${sentido}, ${DENTRO_FAIXA[fd]}` };
}

// ---------- P7 na página inicial: para que lado pendem os votos (q7_vies) ----------

export interface LinhaPartidoQ7 { ano: number; cargo: string; partido: string; score: number | null; votos: number }

/** Os cargos da segunda faixa, na ordem das linhas da régua. */
export const CARGOS_P7 = ["Presidente", "Senador", "Governador", "Deputado federal"] as const;
export const CARGO_FAIXAS_P7 = "Deputado federal";
export const ORDEM_FAIXAS: Faixa[] = ["e", "ce", "c", "cd", "d"];

/** A faixa com artigo, para as frases: "a esquerda", "o centro". */
export const FAIXA_COM_ARTIGO: Record<Faixa, string> = { e: "a esquerda", ce: "a centro-esquerda", c: "o centro", cd: "a centro-direita", d: "a direita" };

/** A média das notas dos partidos, ponderada pelos votos (só os votos de partidos com nota), num ano e cargo. */
export function mediaVies(linhas: LinhaPartidoQ7[], ano: number, cargo: string): number | null {
  let soma = 0, votos = 0;
  for (const l of linhas) if (l.ano === ano && l.cargo === cargo && l.score !== null) { soma += l.score * l.votos; votos += l.votos; }
  return votos > 0 ? soma / votos : null;
}

/** Um ano de um cargo: a parte dos votos em cada faixa (sobre todos os votos, com e sem nota) e a média. */
export interface FaixasAno { ano: number; partes: Record<Faixa, number>; semNota: number; media: number }

/** As faixas do cargo eleição a eleição, do ano mais antigo ao mais novo. */
export function faixasDoCargo(linhas: LinhaPartidoQ7[], cargo: string): FaixasAno[] {
  const anos = [...new Set(linhas.filter((l) => l.cargo === cargo).map((l) => l.ano))].sort((a, b) => a - b);
  return anos.flatMap((ano) => {
    const doAno = linhas.filter((l) => l.ano === ano && l.cargo === cargo);
    const total = doAno.reduce((t, l) => t + l.votos, 0), media = mediaVies(linhas, ano, cargo);
    if (total === 0 || media === null) return [];
    const partes = Object.fromEntries(ORDEM_FAIXAS.map((f) => [f, 0])) as Record<Faixa, number>;
    let semNota = 0;
    for (const l of doAno) if (l.score === null) semNota += l.votos / total; else partes[faixaVies(l.score)] += l.votos / total;
    return [{ ano, partes, semNota, media }];
  });
}

/**
 * O que mudou entre a primeira e a última eleição: as faixas que perderam espaço (queda de pelo menos `limiar`, da maior
 * queda para a menor) e as que ganharam (da maior alta para a menor). Nulo se faltar um dos dois lados.
 */
export function trocaDeFaixas(serie: FaixasAno[], limiar = 0.03): { antes: FaixasAno; depois: FaixasAno; perderam: Faixa[]; ganharam: Faixa[] } | null {
  const antes = serie[0], depois = serie.at(-1);
  if (!antes || !depois || antes === depois) return null;
  const dif = (f: Faixa) => depois.partes[f] - antes.partes[f];
  const perderam = ORDEM_FAIXAS.filter((f) => dif(f) <= -limiar).sort((a, b) => dif(a) - dif(b));
  const ganharam = ORDEM_FAIXAS.filter((f) => dif(f) >= limiar).sort((a, b) => dif(b) - dif(a));
  return perderam.length && ganharam.length ? { antes, depois, perderam, ganharam } : null;
}

/** "a direita e o centro" */
export const listaFaixas = (fs: Faixa[]) => new Intl.ListFormat("pt-BR").format(fs.map((f) => FAIXA_COM_ARTIGO[f]));

/** Os cargos de um ano, na ordem de `CARGOS_P7`, com a média e a posição dela na escala de −100 a +100 (0 a 1). */
export function cargosNoAno(linhas: LinhaPartidoQ7[], ano: number): { cargo: string; vies: number; posicao: number }[] {
  return CARGOS_P7.flatMap((cargo) => {
    const vies = mediaVies(linhas, ano, cargo);
    return vies === null ? [] : [{ cargo, vies, posicao: posicaoNaEscala(vies) }];
  });
}

/** Os anos com presidente e deputado federal (a frase compara os dois), do mais antigo ao mais novo. */
export const anosCargosP7 = (linhas: LinhaPartidoQ7[]) =>
  [...new Set(linhas.map((l) => l.ano))].sort((a, b) => a - b)
    .filter((ano) => mediaVies(linhas, ano, "Presidente") !== null && mediaVies(linhas, ano, CARGO_FAIXAS_P7) !== null);

// ---------- P7: viés (vies, tabela vies) ----------

/** A linha do tempo do viés dos votos nos seis estados para os cargos proporcionais (deputado federal e vereador). */
export function viesProporcionais(linhas: LinhaVies[]): { cargo: string; chave: ChaveCargo; pontos: { ano: number; score: number }[] }[] {
  return (["dep-federal", "vereador"] as const).map((chave) => ({
    chave, cargo: chave === "dep-federal" ? "Deputado federal" : "Vereador",
    pontos: serieVies(linhas, chave).map(({ ano, score }) => ({ ano, score })),
  })).filter((s) => s.pontos.length > 0);
}

/** O score com sinal, como o Legislativo escreve: "+13,8", "−5,5". */
export function fmtScore(v: number): string {
  const n = Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return v > 0.05 ? `+${n}` : v < -0.05 ? `−${n}` : n;
}

/** O ano mais recente em que o cargo aparece nas linhas (cada pergunta mostra a eleição mais nova que tem). */
export function ultimoAnoDo(linhas: { ano: number; cargo: string }[], cargo: string): number | null {
  let maior: number | null = null;
  for (const l of linhas) if (l.cargo === cargo && (maior === null || l.ano > maior)) maior = l.ano;
  return maior;
}

/**
 * O último ano em que o cargo tem os estados todos (um cargo só com a linha nacional, sem estado ou "BR", como
 * presidente, conta como completo). É o recorte padrão das seções da página inicial: a manchete fala de uma eleição inteira.
 */
export function ultimoAnoCompleto(linhas: { ano: number; cargo?: string; uf?: string | null }[], ufs: string[], cargo?: string): number | null {
  const porAno = new Map<number, Set<string>>();
  for (const l of linhas) {
    if (cargo !== undefined && l.cargo !== cargo) continue;
    const s = porAno.get(l.ano) ?? new Set<string>();
    s.add(l.uf ?? "BR");
    porAno.set(l.ano, s);
  }
  let maior: number | null = null;
  // a linha nacional só basta quando o cargo não tem linhas por estado (presidente); um total ao lado dos estados não completa nada
  for (const [ano, s] of porAno) if (((s.size === 1 && s.has("BR")) || ufs.every((u) => s.has(u))) && (maior === null || ano > maior)) maior = ano;
  return maior;
}

/** Um pedaço da manchete; `destaque` é o trecho marcado (o número principal). */
export interface Trecho { texto: string; destaque: boolean }

/**
 * Preenche o modelo de manchete de metodologia.ts: {chave} vira o valor e **…** marca o destaque. Devolve null se faltar
 * algum valor: melhor não mostrar a frase do que mostrar uma frase com um buraco.
 */
export function preencher(modelo: string, valores: Record<string, string | number | null | undefined>): Trecho[] | null {
  let faltou = false;
  const cheio = modelo.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = valores[k];
    if (v === undefined || v === null || v === "") { faltou = true; return ""; }
    return String(v);
  });
  if (faltou) return null;
  return cheio.split("**").map((texto, i) => ({ texto, destaque: i % 2 === 1 })).filter((t) => t.texto !== "");
}

/** Os anos que aparecem nas linhas (só as do cargo, se ele for dado), do mais antigo ao mais novo. */
export function anosDe(linhas: { ano: number; cargo?: string }[], cargo?: string): number[] {
  return [...new Set(linhas.filter((l) => cargo === undefined || l.cargo === cargo).map((l) => l.ano))].sort((a, b) => a - b);
}

// ---------- os achados mais fortes de P1, P8 e do plenário ----------

/** O gasto por vaga do cargo em cada eleição com dados (seis estados), do mais antigo ao mais novo. */
export function custoNoTempo(linhas: LinhaCusto[], cargo: string): { ano: number; porVaga: number }[] {
  const anos = [...new Set(linhas.filter((l) => l.cargo === cargo && l.uf).map((l) => l.ano))].sort((a, b) => a - b);
  return anos.flatMap((ano) => { const c = custoPorVaga(linhas, ano, cargo); return c ? [{ ano, porVaga: c.porVaga }] : []; });
}

/**
 * Tabela `sucesso` da q8: em cada disputa, quem recebeu dinheiro público é dividido em quatro grupos de tamanho
 * aproximado, do que recebeu menos (1) ao que recebeu mais (4); 0 = não recebeu dinheiro público; −1 = sem prestação
 * de contas final (valor desconhecido).
 */
export interface LinhaSucessoQ8 { ano: number; cargo: string; uf: string | null; faixa: number; candidaturas: number; eleitos: number; publico_min?: number }
export interface FaixaSucesso { faixa: number; candidaturas: number; eleitos: number; taxa: number }

/** A taxa de eleição em cada faixa de dinheiro público, nos seis estados (somas dos estados; sem a faixa −1). */
export function sucessoPorFaixa(linhas: LinhaSucessoQ8[], ano: number, cargo: string): FaixaSucesso[] {
  const soma = new Map<number, { candidaturas: number; eleitos: number }>();
  for (const l of linhas) {
    if (l.ano !== ano || l.cargo !== cargo || !l.uf || l.faixa < 0) continue;
    const s = soma.get(l.faixa) ?? { candidaturas: 0, eleitos: 0 };
    s.candidaturas += Number(l.candidaturas); s.eleitos += Number(l.eleitos);
    soma.set(l.faixa, s);
  }
  return [...soma.entries()].sort((a, b) => a[0] - b[0]).filter(([, s]) => s.candidaturas > 0)
    .map(([faixa, s]) => ({ faixa, ...s, taxa: s.eleitos / s.candidaturas }));
}

/** A parte de estreantes entre as cadeiras da casa (seis estados) em cada ano. */
export function estreantesPorAno(linhas: LinhaCadeira[], casa: Casa): { ano: number; total: number; estreantes: number; parte: number }[] {
  const anos = [...new Set(linhas.filter((l) => l.casa === casa).map((l) => l.ano))].sort((a, b) => a - b);
  return anos.flatMap((ano) => {
    const r = renovacaoDaCasa(linhas, ano, casa);
    return r.total ? [{ ano, total: r.total, estreantes: r.contagem.estreante, parte: r.contagem.estreante / r.total }] : [];
  });
}

/** Se a série cai a cada passo (para escrever "cada vez menos" só quando for verdade). */
export const sempreCaindo = (serie: { parte: number }[]) => serie.length > 1 && serie.every((p, i) => i === 0 || p.parte < serie[i - 1].parte);

// ---------- P1 justa: o custo por porte da cidade e por eleitor ----------

/** Percentil q (0 a 1) pelo posto mais próximo; null sem valores. */
export function percentil(valores: number[], q: number): number | null {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.max(0, Math.ceil(q * v.length) - 1))];
}

export type CargoMunicipal = "Prefeito" | "Vereador";

/**
 * O custo de um cargo municipal em cidades do mesmo porte (faixas de eleitorado de PORTES, as do mapa). Em cada faixa,
 * o valor típico (mediana) das cidades: o gasto de todas as campanhas ao cargo por vaga e por eleitor apto, e a faixa
 * em que fica a maioria das cidades no gasto por eleitor (do 10º ao 90º percentil). Entram só cidades com gasto
 * declarado, eleitorado e vagas.
 */
export interface CustoPorte { chave: string; rotulo: string; cidades: number; porVaga: number; porEleitor: number; p10: number; p90: number }

export function custoPorPorte(linhas: Pick<LinhaResumo, "ano" | "eleitorado" | "prefeito_gasto" | "vereador_gasto" | "vereador_vagas">[], ano: number, cargo: CargoMunicipal): CustoPorte[] {
  const grupos = new Map<string, { vaga: number[]; eleitor: number[] }>();
  for (const l of linhas) {
    const eleitorado = Number(l.eleitorado ?? 0);
    const gasto = Number(cargo === "Prefeito" ? l.prefeito_gasto : l.vereador_gasto);
    const vagas = cargo === "Prefeito" ? 1 : Number(l.vereador_vagas);
    const porte = porteDe(eleitorado);
    if (l.ano !== ano || !porte || !(gasto > 0) || !(vagas > 0)) continue;
    const g = grupos.get(porte.chave) ?? { vaga: [], eleitor: [] };
    g.vaga.push(gasto / vagas); g.eleitor.push(gasto / eleitorado);
    grupos.set(porte.chave, g);
  }
  return PORTES.flatMap((p) => {
    const g = grupos.get(p.chave);
    if (!g) return [];
    return [{ chave: p.chave, rotulo: p.rotulo, cidades: g.vaga.length, porVaga: mediana(g.vaga)!, porEleitor: mediana(g.eleitor)!, p10: percentil(g.eleitor, 0.1)!, p90: percentil(g.eleitor, 0.9)! }];
  });
}

/** A menor e a maior faixa de porte, e quantas vezes a vaga da maior custa a da menor. */
export function contrastePortes(faixas: CustoPorte[]): { menor: CustoPorte; maior: CustoPorte; vezesVaga: number } | null {
  if (faixas.length < 2) return null;
  const menor = faixas[0], maior = faixas[faixas.length - 1];
  return menor.porVaga > 0 ? { menor, maior, vezesVaga: maior.porVaga / menor.porVaga } : null;
}

/**
 * Deputados: o gasto de todas as campanhas ao cargo em cada estado, por vaga e por eleitor apto (os aptos do 1º turno da
 * mesma eleição, do mapa.json). As vagas já crescem com a população do estado; o "por eleitor" tira o resto do tamanho.
 */
export function custoPorEstado(custo: LinhaCusto[], participacao: LinhaParticipacao[], municipios: LinhaMunicipio[], ano: number, cargo: string): { uf: string; porVaga: number; porEleitor: number }[] {
  const uf = new Map(municipios.map((m) => [m.id_municipio, m.uf]));
  const aptos = new Map<string, number>();
  for (const l of participacao) {
    const u = uf.get(l.id_municipio);
    if (l.ano === ano && u) aptos.set(u, (aptos.get(u) ?? 0) + Number(l.aptos));
  }
  return custo.filter((l) => l.ano === ano && l.cargo === cargo && l.uf && Number(l.vagas) > 0 && (aptos.get(l.uf) ?? 0) > 0)
    .map((l) => ({ uf: l.uf!, porVaga: Number(l.gasto_total) / Number(l.vagas), porEleitor: Number(l.gasto_total) / aptos.get(l.uf!)! }))
    .sort((a, b) => a.porEleitor - b.porEleitor);
}

/** Os estados do recorte que não aparecem numa lista (para dizer o que ficou de fora, em vez de sumir calado). */
export const faltando = (todos: string[], presentes: { uf: string }[]) => todos.filter((u) => !presentes.some((p) => p.uf === u));
