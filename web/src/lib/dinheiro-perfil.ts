// Pergunta 8 no perfil do candidato ("Dinheiro da campanha e resultado"): o topo, os cartões público × privado e a régua de
// comparação, sem React. Dados: GET /api/candidaturas/<id>/receitas (o que a campanha recebeu, inclusive de outros
// candidatos), a tabela "medianas" da análise q8 (cargos proporcionais) e GET /api/candidaturas/<id>/disputa (cargos de
// uma vaga).

import { nomeProprio } from "./abstencao";
import type { Fonte, LinhaMediana } from "./financiamento";
import { inteiro, reais } from "./format";
import { maioresRestos } from "./inicio";
import { LARGURA_LETRA } from "./nuvem";
import { noEstado } from "./propaganda";
import type { CarreiraItem, Receitas } from "./types";

/** Um candidato da mesma disputa (GET /api/candidaturas/<id>/disputa). pct_publica nulo = não declarou receitas. */
export interface CandidatoDisputa { id_candidatura: number; nome_urna: string | null; eleito: boolean; pct_publica: number | null }

/** Cargos em que a comparação é com a campanha típica de eleitos e não eleitos (mediana). */
export const CARGOS_PROPORCIONAIS = ["Vereador", "Deputado estadual", "Deputado federal", "Deputado distrital"];
/** Cargos de uma vaga por disputa: a comparação é com cada adversário. */
export const CARGOS_UMA_VAGA = ["Presidente", "Governador", "Senador", "Prefeito"];
export const ehProporcional = (cargo: string) => CARGOS_PROPORCIONAIS.includes(cargo);
export const ehUmaVaga = (cargo: string) => CARGOS_UMA_VAGA.includes(cargo);

/** As fontes de cada cartão, na ordem, com o nome desta seção. */
export const GRUPOS_FONTES: { chave: "publico" | "privado"; titulo: string; classe: string; fontes: { chave: Fonte; rotulo: string }[] }[] = [
  { chave: "publico", titulo: "Público", classe: "pub", fontes: [{ chave: "fundo_eleitoral", rotulo: "Fundo Eleitoral" }, { chave: "fundo_partidario", rotulo: "Fundo Partidário" }] },
  { chave: "privado", titulo: "Privado", classe: "priv", fontes: [
    { chave: "doacoes_pessoas", rotulo: "Doações de pessoas" }, { chave: "recursos_proprios", rotulo: "Recursos próprios" },
    { chave: "outros_privados", rotulo: "Outras fontes privadas" }] },
];

/** Valor curto dos cartões: "R$ 1,6 mi", "R$ 12 mi", "R$ 63 mil", "R$ 6,3 mil", "R$ 950". */
export function valorCurto(v: number): string {
  const n = (x: number, casas: number) => x.toLocaleString("pt-BR", { maximumFractionDigits: casas });
  if (v >= 999_500) { const mi = v / 1e6; return `R$ ${n(mi < 10 ? Math.round(mi * 10) / 10 : Math.round(mi), 1)} mi`; }
  if (v >= 9_995) return `R$ ${n(Math.round(v / 1e3), 0)} mil`;
  if (v >= 1_000) return `R$ ${n(Math.round(v / 100) / 10, 1)} mil`;
  return `R$ ${n(Math.round(v), 0)}`;
}
/** Percentual com uma casa: "80,7%"; um valor que existe mas arredonda para zero, "menos de 0,1%". */
export function pctUmaCasa(p: number): string {
  if (p > 0 && p < 0.0005) return "menos de 0,1%";
  return `${(p * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}
/** Percentual inteiro: "81%"; um valor que existe mas arredonda para zero, "menos de 1%". */
export const pctInteiro = (p: number) => (p > 0 && p < 0.005 ? "menos de 1%" : `${Math.round(p * 100)}%`);

/** Uma fonte num cartão: o texto "R$ 63 mil (3,1%)" e a barrinha (parte no TOTAL da campanha, para comparar os cartões). */
export interface FonteCartao { chave: Fonte; rotulo: string; valor: number; parte: number; texto: string }
export interface Cartao { chave: "publico" | "privado"; titulo: string; classe: string; total: number; parte: number; texto: string; fontes: FonteCartao[]; vazio: boolean }
export interface BlocoDinheiro {
  /** Parte pública (0 a 1). */ parte: number;
  topo: { pct: string; total: string; rotulo: string; eleito: boolean };
  cartoes: Cartao[];
  /** Texto para leitor de tela dos cartões. */ descricao: string;
  /** As cinco fontes com o valor exato, para a tabela recolhida. */ tabela: { grupo: string; fontes: { rotulo: string; valor: number; parte: number }[]; total: number; parte: number }[];
}

/**
 * O bloco de uma campanha com receita (null sem nenhuma receita declarada: não quer dizer gasto zero). Os percentuais das
 * fontes e dos grupos são do total da campanha; fontes com R$ 0 ficam de fora; um grupo inteiro zero fica vazio.
 */
export function blocoDinheiro(c: CarreiraItem, r: Receitas): BlocoDinheiro | null {
  const total = GRUPOS_FONTES.flatMap((g) => g.fontes).reduce((s, f) => s + Math.max(r[f.chave] ?? 0, 0), 0);
  if (total <= 0) return null;
  const cartoes: Cartao[] = GRUPOS_FONTES.map((g) => {
    const todas = g.fontes.map((f) => {
      const valor = Math.max(r[f.chave] ?? 0, 0);
      return { chave: f.chave, rotulo: f.rotulo, valor, parte: valor / total, texto: `${valorCurto(valor)} (${pctUmaCasa(valor / total)})` };
    });
    const soma = todas.reduce((s, f) => s + f.valor, 0);
    return { chave: g.chave, titulo: g.titulo, classe: g.classe, total: soma, parte: soma / total,
      texto: soma > 0 ? `${valorCurto(soma)} (${pctUmaCasa(soma / total)})` : "R$ 0 (0%)", fontes: todas.filter((f) => f.valor > 0), vazio: soma <= 0 };
  });
  const parte = cartoes[0].parte;
  const onde = [c.cargo, ...(c.uf && c.uf !== "BR" ? [c.uf] : []), String(c.ano)].join(", ");
  return {
    parte,
    topo: { pct: pctInteiro(parte), total: reais(total), rotulo: `recebidos · ${onde}`, eleito: c.eleito },
    cartoes,
    descricao: "Dinheiro recebido pela campanha. " + cartoes.map((k) => k.vazio ? `${k.titulo}: R$ 0 (0%), nenhum recurso desta origem.`
      : `${k.titulo}: ${k.texto}; ${k.fontes.map((f) => `${f.rotulo} ${f.texto}`).join(", ")}.`).join(" "),
    tabela: cartoes.map((k) => ({ grupo: k.titulo, total: k.total, parte: k.parte,
      fontes: GRUPOS_FONTES.find((g) => g.chave === k.chave)!.fontes.map((f) => ({ rotulo: f.rotulo, valor: Math.max(r[f.chave] ?? 0, 0), parte: Math.max(r[f.chave] ?? 0, 0) / total })) })),
  };
}

/**
 * Uma marca na régua: posição (0 = todo privado, 1 = todo público), círculo cheio ou vazado, altura do empilhamento na
 * largura de referência larga e na estreita (só adversários) e rótulo (só os típicos).
 */
export interface MarcaRegua {
  pos: number; cheio: boolean; nivel: number; nivelEstreito: number; rotulo: string | null; titulo: string;
  /** Eleito e não eleito típicos com o mesmo percentual inteiro: um marcador só (anel com um ponto cheio dentro). */ ambos?: boolean;
}
export interface Regua {
  /** "tipicos": eleito e não eleito típicos (cargos proporcionais); "adversarios": cargos de uma vaga; "sem": sem referência. */
  caso: "tipicos" | "adversarios" | "sem";
  rotulo: string;
  esta: { pos: number; pct: string; rotulo: string };
  marcas: MarcaRegua[];
  frases: string[];
  descricao: string;
}

/**
 * Larguras de referência da régua (px), para converter o diâmetro do círculo em fração da régua: sem JS, a página não sabe
 * a largura real, então as alturas são calculadas para a régua larga (acima de 1000px, ao lado dos cartões) e para a
 * estreita (celular), e o CSS escolhe uma das duas.
 */
export const LARGURA_REF = 560;
export const LARGURA_REF_ESTREITA = 340;
/** Diâmetro do círculo de um adversário (px) e quantas alturas há acima da linha. */
export const DIAMETRO_ADVERSARIO = 16;
export const ALTURAS = 3;

/**
 * Altura de cada posição (na ordem recebida), sem nunca mudar a posição horizontal: do menor percentual para o maior, cada
 * círculo fica na primeira altura em que o último círculo dela está a pelo menos um diâmetro (DIAMETRO_ADVERSARIO na
 * `larguraRef`); sem nenhuma livre (mais de ALTURAS círculos juntos), na altura cujo último círculo está mais longe.
 */
export function empilhar(posicoes: number[], larguraRef = LARGURA_REF): number[] {
  const distancia = DIAMETRO_ADVERSARIO / larguraRef;
  const ordem = posicoes.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const ultimo: number[] = Array(ALTURAS).fill(-Infinity);
  const nivel: number[] = Array(posicoes.length).fill(0);
  for (const [p, i] of ordem) {
    let n = ultimo.findIndex((u) => p - u >= distancia - 1e-12);
    if (n < 0) n = ultimo.indexOf(Math.min(...ultimo));
    nivel[i] = n;
    ultimo[n] = p;
  }
  return nivel;
}

/** Perto das pontas (menos de LIMITE_BORDA da régua), o rótulo deixa de ficar centrado no traço. */
export const LIMITE_BORDA = 0.15;

/**
 * Deslocamento horizontal de um rótulo centrado num ponto (translateX, em % da largura do próprio rótulo): -50 = centrado;
 * abaixo de LIMITE_BORDA, 0 (começa no ponto); acima de 1 - LIMITE_BORDA, de -70 (termina um pouco depois do ponto) até
 * -100 em 100% (termina no ponto), para nunca sair da área do gráfico.
 */
export function deslocamentoRotulo(pos: number): number {
  if (pos > 1 - LIMITE_BORDA) return -Math.round((70 + (30 * (pos - (1 - LIMITE_BORDA))) / LIMITE_BORDA) * 10) / 10;
  if (pos < LIMITE_BORDA) return 0;
  return -50;
}

/** Posição e alinhamento do rótulo de esta campanha (duas linhas, logo acima do traço). */
export function alinhamentoEsta(pos: number): { left: string; transform: string; textAlign: "left" | "center" | "right" } {
  const d = deslocamentoRotulo(pos);
  return { left: `${pos * 100}%`, transform: `translateX(${d}%)`, textAlign: d === -50 ? "center" : d === 0 ? "left" : "right" };
}

/** Largura estimada de um rótulo dos círculos típicos (13px), sem medir no navegador. */
const larguraRotulo = (texto: string) => texto.length * 13 * LARGURA_LETRA;
const FOLGA_ROTULOS = 8;   // px entre dois rótulos vizinhos
/** Raio do círculo típico (px): os rótulos das pontas começam ou terminam na borda dele. */
export const RAIO_TIPICO = 9;

/** Rótulo de um círculo típico: posição, deslocamento e linha (0 = a de cima, 1 = a de baixo). */
export interface RotuloTipico { left: string; transform: string; linha: number }

/**
 * Os rótulos dos círculos típicos, na `larguraRef`. Com o círculo abaixo de LIMITE_BORDA, o rótulo começa na borda esquerda
 * do círculo; acima de 1 - LIMITE_BORDA, termina na borda direita; entre os dois, fica centrado. Assim nenhum sai da área (a
 * área tem margem de um raio). Se os dois rótulos se sobrepõem (pela largura estimada), o do menor valor fica na primeira
 * linha e o do maior na segunda. Marca sem rótulo: null.
 */
export function rotulosTipicos(marcas: MarcaRegua[], larguraRef = LARGURA_REF): (RotuloTipico | null)[] {
  const css = (pos: number) => `${Math.round(pos * 1e6) / 1e4}%`;
  const caixa = (m: MarcaRegua) => {
    const x = m.pos * larguraRef, w = larguraRotulo(m.rotulo!);
    if (m.pos < LIMITE_BORDA) return { left: `calc(${css(m.pos)} - ${RAIO_TIPICO}px)`, transform: "translateX(0%)", de: x - RAIO_TIPICO, ate: x - RAIO_TIPICO + w };
    if (m.pos > 1 - LIMITE_BORDA) return { left: `calc(${css(m.pos)} + ${RAIO_TIPICO}px)`, transform: "translateX(-100%)", de: x + RAIO_TIPICO - w, ate: x + RAIO_TIPICO };
    return { left: css(m.pos), transform: "translateX(-50%)", de: x - w / 2, ate: x + w / 2 };
  };
  const saida: (RotuloTipico | null)[] = marcas.map((m) => {
    if (m.rotulo === null) return null;
    const { left, transform } = caixa(m);
    return { left, transform, linha: 0 };
  });
  const com = marcas.map((m, i) => [m, i] as const).filter(([m]) => m.rotulo !== null).sort((a, b) => a[0].pos - b[0].pos || a[1] - b[1]);
  if (com.length === 2) {
    const [a, b] = [caixa(com[0][0]), caixa(com[1][0])];
    if (a.de < b.ate + FOLGA_ROTULOS && b.de < a.ate + FOLGA_ROTULOS) saida[com[1][1]]!.linha = 1;
  }
  return saida;
}

/**
 * A segunda frase do caso dos típicos, comparando os percentuais INTEIROS mostrados na tela (a frase nunca contradiz os
 * números): igual às duas; típicos iguais e esta diferente; abaixo das duas; acima das duas; entre elas, mais perto de qual
 * (mesma distância: nenhuma).
 */
export function fraseTipicos(parte: number, ne: number, el: number): string | null {
  const [p, n, e] = [parte, ne, el].map((v) => Math.round(v * 100));
  if (n === e) return p === n ? "Esta ficou igual às duas."
    : `As duas tiveram a mesma parte de dinheiro público; esta usou ${p > n ? "mais" : "menos"}.`;
  if (p < Math.min(n, e)) return "Esta usou menos dinheiro público que as duas.";
  if (p > Math.max(n, e)) return "Esta usou mais dinheiro público que as duas.";
  const [dE, dN] = [Math.abs(p - e), Math.abs(p - n)];
  return dE === dN ? null : dE < dN ? "Esta ficou mais perto dos eleitos." : "Esta ficou mais perto dos não eleitos.";
}

const cargoMin = (c: CarreiraItem) => c.cargo.toLowerCase();
/** " em Belo Horizonte" (prefeito), " em Minas Gerais" (governador, senador), "" (presidente). */
function lugarDaDisputa(c: CarreiraItem): string {
  if (c.cargo === "Prefeito" && c.municipio) {
    const m = nomeProprio(c.municipio);
    return m === "Rio de Janeiro" ? " no Rio de Janeiro" : ` em ${m}`;
  }
  return noEstado(c.uf);
}

/**
 * A régua da campanha `c` (parte pública `parte`). Cargos proporcionais: o não eleito típico (círculo vazado) e o eleito
 * típico (cheio), medianas da q8 do mesmo cargo, ano e UF. Cargos de uma vaga: um círculo vazado por adversário da mesma
 * disputa com receita. Sem referência: só esta campanha, com o rótulo "Parte de dinheiro público".
 */
export function reguaComparacao(c: CarreiraItem, parte: number, medianas: LinhaMediana[] | null, disputa: CandidatoDisputa[] | null): Regua {
  const pct = pctInteiro(parte);
  const eleita = c.eleito ? "eleita" : "não eleita";
  const sem = (frases: string[] = []): Regua => ({
    caso: "sem", rotulo: "Parte de dinheiro público", marcas: [], frases,
    esta: { pos: parte, pct, rotulo: "esta campanha" },
    descricao: `Parte de dinheiro público desta campanha: ${pct}.`,
  });

  if (ehProporcional(c.cargo)) {
    const uf = c.uf && c.uf !== "BR" ? c.uf : null;
    const doGrupo = (medianas ?? []).filter((l) => l.ano === c.ano && l.cargo === c.cargo && (l.uf ?? null) === uf);
    const tip = (eleito: boolean) => {
      const v = doGrupo.find((l) => l.eleito === eleito)?.mediana_pct_publico;
      return v === null || v === undefined || !Number.isFinite(v) ? null : Math.min(Math.max(v, 0), 1);
    };
    const [ne, el] = [tip(false), tip(true)];
    if (ne === null && el === null) return sem();
    const iguais = ne !== null && el !== null && Math.round(ne * 100) === Math.round(el * 100);
    const marcas: MarcaRegua[] = iguais
      ? [{ pos: (ne! + el!) / 2, cheio: true, ambos: true, nivel: 0, nivelEstreito: 0, rotulo: `○● eleito e não eleito ${pctInteiro(el)}`,
          titulo: `Eleito e não eleito típicos: ${pctInteiro(el)}` }]
      : [
          ...(ne === null ? [] : [{ pos: ne, cheio: false, nivel: 0, nivelEstreito: 0, rotulo: `○ não eleito ${pctInteiro(ne)}`, titulo: `Não eleito típico: ${pctInteiro(ne)}` }]),
          ...(el === null ? [] : [{ pos: el, cheio: true, nivel: 0, nivelEstreito: 0, rotulo: `● eleito ${pctInteiro(el)}`, titulo: `Eleito típico: ${pctInteiro(el)}` }]),
        ];
    const frases = [ne !== null && el !== null ? "Os círculos são a campanha típica de quem se elegeu e de quem não se elegeu."
      : `O círculo é a campanha típica de quem ${el !== null ? "se elegeu" : "não se elegeu"}.`];
    const segunda = ne !== null && el !== null ? fraseTipicos(parte, ne, el) : null;
    if (segunda) frases.push(segunda);
    const quem = `entre os candidatos a ${cargoMin(c)}${noEstado(uf)} em ${c.ano}`;
    const partes = iguais ? [`ao eleito e ao não eleito típicos, ambos com ${pctInteiro(el!)}`]
      : [...(ne === null ? [] : [`ao não eleito típico, ${pctInteiro(ne)}`]), ...(el === null ? [] : [`ao eleito típico, ${pctInteiro(el)}`])];
    return {
      caso: "tipicos", rotulo: `Comparada aos outros candidatos a ${cargoMin(c)}${noEstado(uf)}`,
      esta: { pos: parte, pct, rotulo: "esta campanha" }, marcas, frases,
      descricao: `Parte de dinheiro público desta campanha, ${pct}, comparada ${partes.join(", e ")}, ${quem}.`,
    };
  }

  if (ehUmaVaga(c.cargo)) {
    const outros = (disputa ?? []).filter((x) => x.id_candidatura !== c.id_candidatura);
    const comReceita = outros.filter((x): x is CandidatoDisputa & { pct_publica: number } => x.pct_publica !== null && Number.isFinite(x.pct_publica));
    const semReceita = outros.length - comReceita.length;
    const fraseSem = semReceita > 0 ? [semReceita === 1 ? "1 adversário não declarou receitas." : `${semReceita} adversários não declararam receitas.`] : [];
    if (!comReceita.length) return sem(fraseSem);
    const pos = comReceita.map((x) => Math.min(Math.max(x.pct_publica, 0), 1));
    const [niveis, estreitos] = [empilhar(pos), empilhar(pos, LARGURA_REF_ESTREITA)];
    const marcas = comReceita.map((x, i) => ({ pos: pos[i], cheio: false, nivel: niveis[i], nivelEstreito: estreitos[i], rotulo: null,
      titulo: `${x.nome_urna ?? "Candidato"}${x.eleito ? " (eleito)" : ""}: ${pctInteiro(pos[i])}` }));
    const frases = ["Cada círculo é um adversário."];
    // o eleito da disputa (esta campanha ou um adversário) contra os adversários DELE que declararam receitas
    const todos = [{ id: c.id_candidatura, eleito: c.eleito, pct: parte }, ...comReceita.map((x) => ({ id: x.id_candidatura, eleito: x.eleito, pct: x.pct_publica }))];
    const eleitos = todos.filter((x) => x.eleito);
    if (eleitos.length === 1) {
      const rivais = todos.filter((x) => x.id !== eleitos[0].id);
      const acima = rivais.filter((x) => x.pct > eleitos[0].pct).length, abaixo = rivais.filter((x) => x.pct < eleitos[0].pct).length;
      if (acima * 2 > rivais.length) frases.push("O eleito usou menos dinheiro público que a maioria dos adversários.");
      else if (abaixo * 2 > rivais.length) frases.push("O eleito usou mais dinheiro público que a maioria dos adversários.");
    }
    frases.push(...fraseSem);
    const n = outros.length;
    const quem = `${n === 1 ? "ao outro candidato" : `aos outros ${n} candidatos`} a ${cargoMin(c)}${lugarDaDisputa(c)} em ${c.ano}`;
    const lista = [...comReceita].sort((a, b) => b.pct_publica - a.pct_publica)
      .map((x) => `${x.nome_urna ? nomeProprio(x.nome_urna) : "Candidato"}${x.eleito ? " (eleito)" : ""}, ${pctInteiro(x.pct_publica)}`);
    return {
      caso: "adversarios", rotulo: `Comparada ${quem}`, esta: { pos: parte, pct, rotulo: `esta campanha · ${eleita}` }, marcas, frases,
      descricao: `Parte de dinheiro público desta campanha, ${pct}, ${eleita}, comparada ${quem}: ${lista.join("; ")}.${semReceita > 0 ? ` ${fraseSem[0]}` : ""}`,
    };
  }
  return sem();
}

// ---------------------------------------------------------------------------------------------------------------------
// A pergunta 8 pela QUANTIA de dinheiro público, como na página inicial e no mapa: onde a campanha ficou entre os
// concorrentes da mesma disputa. Cargos proporcionais: o grupo dela (tabela sucesso da q8 no estado; cidades_sucesso na
// cidade, para vereador), achado pelo valor que recebeu. Cargos de uma vaga: o valor de cada candidato da disputa.
// ---------------------------------------------------------------------------------------------------------------------

/** Uma linha das tabelas sucesso (estado) ou cidades_sucesso (cidade) da q8: um grupo de dinheiro público numa disputa. */
export interface LinhaGrupoPublico { ano: number; cargo: string; uf: string | null; faixa: number; candidaturas: number; eleitos: number; publico_min?: number; publico_max?: number; cod_ibge?: string }

/** O nome de um grupo no meio da frase ("entre os 25% que mais receberam"), nas faixas 1 a 4. */
const GRUPO_NA_FRASE: Record<number, string> = {
  1: "entre os 25% que menos receberam", 2: "abaixo do meio entre quem recebeu", 3: "acima do meio entre quem recebeu", 4: "entre os 25% que mais receberam",
};

/**
 * O grupo de uma campanha pelo dinheiro público que ela recebeu: 0 se não recebeu nada; senão, o maior grupo cujo menor
 * valor não passa do dela (os limites vêm da própria q8, com a mesma medida). null sem os limites (uma API anterior às
 * colunas publico_min e publico_max na tabela da cidade).
 */
export function grupoDaCampanha(publico: number, linhas: LinhaGrupoPublico[]): number | null {
  if (!(publico > 0)) return 0;
  const comLimite = linhas.filter((l) => l.faixa >= 1 && l.faixa <= 4 && Number.isFinite(Number(l.publico_min)) && Number(l.publico_max) > 0);
  if (!comLimite.length) return null;
  const abaixo = comLimite.filter((l) => Number(l.publico_min) <= publico + 0.005).sort((a, b) => b.faixa - a.faixa);
  return abaixo.length ? abaixo[0].faixa : Math.min(...comLimite.map((l) => l.faixa));
}

/** As faixas da disputa (somadas, sem a −1 de quem não prestou contas), no formato de ligacaoP8. */
export const faixasDaDisputa = (linhas: LinhaGrupoPublico[]) =>
  [0, 1, 2, 3, 4].map((faixa) => linhas.filter((l) => l.faixa === faixa)
    .reduce((s, l) => ({ ...s, candidaturas: s.candidaturas + Number(l.candidaturas), eleitos: s.eleitos + Number(l.eleitos) }), { faixa, candidaturas: 0, eleitos: 0 }));

/** A manchete em três pedaços: o começo, o trecho destacado e o resto. */
export interface FraseP8Perfil { antes: string; destaque: string; depois: string }

/**
 * A manchete de um cargo proporcional: o grupo da campanha na disputa e quantos eleitos saíram dele. `lugar`: "em Minas
 * Gerais", "em Sete Lagoas". Quem não recebeu: "como N dos M candidatos"; um eleito sozinho no grupo dele: "Foi o único
 * desse grupo a se eleger"; os outros: "Desse grupo saíram X dos Y eleitos".
 */
export function fraseGrupo(c: CarreiraItem, publico: number, faixa: number, faixas: { faixa: number; candidaturas: number; eleitos: number }[], lugar: string): FraseP8Perfil {
  const antes = `Na campanha de ${c.ano} a ${c.cargo.toLowerCase()}, `;
  const g = faixas.find((f) => f.faixa === faixa) ?? { candidaturas: 0, eleitos: 0 };
  const C = faixas.reduce((s, f) => s + f.candidaturas, 0), E = faixas.reduce((s, f) => s + f.eleitos, 0);
  const eleitos = (n: number) => `${inteiro(n)} ${n === 1 ? "eleito" : "eleitos"}`;
  if (faixa === 0) {
    return {
      antes, destaque: "não recebeu dinheiro público",
      depois: `, como ${inteiro(g.candidaturas)} dos ${inteiro(C)} candidatos ${lugar}. ${g.eleitos ? `Lá, ${inteiro(g.eleitos)} dos ${eleitos(E)} também não ${g.eleitos === 1 ? "recebeu" : "receberam"}.` : `Nenhum dos ${eleitos(E)} estava nesse grupo.`}`,
    };
  }
  const depois = c.eleito && g.eleitos === 1 ? " Foi o único desse grupo a se eleger."
    : ` Desse grupo ${g.eleitos === 1 ? "saiu 1" : `saíram ${inteiro(g.eleitos)}`} dos ${eleitos(E)}.`;
  return { antes: `${antes}recebeu ${reais(publico)} de dinheiro público, `, destaque: `${GRUPO_NA_FRASE[faixa]} ${lugar}`, depois: `.${depois}` };
}

/** Um candidato de uma disputa de uma vaga, com o dinheiro público que recebeu (GET /api/candidaturas/<id>/receitas). */
export interface AdversarioP8 { id_candidatura: number; nome: string; eleito: boolean; publico: number }
export interface LinhaAdversario extends AdversarioP8 { parte: number; esta: boolean; texto: string }

/** Os candidatos da disputa do maior ao menor dinheiro público, com a largura da barra (0 a 1 do maior). */
export function adversariosPorValor(lista: AdversarioP8[], esta: number): LinhaAdversario[] {
  const ordem = [...lista].sort((a, b) => b.publico - a.publico || a.nome.localeCompare(b.nome, "pt-BR"));
  const maior = ordem[0]?.publico ?? 0;
  return ordem.map((a) => ({ ...a, parte: maior > 0 ? a.publico / maior : 0, esta: a.id_candidatura === esta, texto: a.publico > 0 ? valorCurto(a.publico) : "nada" }));
}

/**
 * A manchete de um cargo de uma vaga: a posição da campanha pelo dinheiro público entre os N candidatos. O primeiro:
 * "o maior valor … : R$ 129 milhões, contra R$ 67 milhões do segundo". Sem dinheiro público: "como K dos N candidatos".
 */
export function fraseAdversarios(c: CarreiraItem, linhas: LinhaAdversario[]): FraseP8Perfil | null {
  const i = linhas.findIndex((l) => l.esta);
  if (i < 0) return null;
  const n = linhas.length, a = linhas[i], antes = `Na campanha de ${c.ano} a ${c.cargo.toLowerCase()}, `;
  if (!(a.publico > 0)) {
    const sem = linhas.filter((l) => !(l.publico > 0)).length;
    return { antes, destaque: "não recebeu dinheiro público", depois: sem > 1 ? `, como ${sem} dos ${n} candidatos.` : `, o único dos ${n} candidatos.` };
  }
  const empatados = linhas.filter((l) => l.publico === a.publico).length;
  const posicao = linhas.findIndex((l) => l.publico === a.publico) + 1;
  if (posicao === 1 && empatados === 1) {
    const segundo = linhas[1];
    return { antes: `${antes}recebeu `, destaque: `o maior valor de dinheiro público entre os ${n} candidatos`,
      depois: segundo ? `: ${reais(a.publico)}, contra ${reais(segundo.publico)} do segundo.` : `: ${reais(a.publico)}.` };
  }
  return { antes: `${antes}recebeu ${reais(a.publico)} de dinheiro público, `, destaque: `o ${posicao}º maior valor entre os ${n} candidatos`, depois: "." };
}

/** De onde veio o dinheiro, numa barra só: as cinco fontes na ordem (públicas primeiro), em reais de cada R$ 100. */
export function origemDoDinheiro(r: Receitas): { chave: Fonte; rotulo: string; de100: number; parte: number; publico: boolean }[] {
  const fontes = GRUPOS_FONTES.flatMap((g) => g.fontes.map((f) => ({ ...f, publico: g.chave === "publico" })));
  const valores = fontes.map((f) => Math.max(r[f.chave] ?? 0, 0));
  const total = valores.reduce((s, v) => s + v, 0);
  if (total <= 0) return [];
  const de100 = maioresRestos(valores);
  return fontes.map((f, i) => ({ chave: f.chave, rotulo: f.rotulo, de100: de100[i], parte: valores[i] / total, publico: f.publico })).filter((f) => f.parte > 0);
}

/** O município da candidatura (nome e UF da carreira) na lista de municípios, para achar o código do IBGE. */
export function municipioDaCampanha(c: CarreiraItem, municipios: { cod_ibge: string; nome: string; uf: string }[]): { cod_ibge: string; nome: string } | null {
  if (!c.municipio || !c.uf) return null;
  const chave = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().trim();
  const m = municipios.find((x) => x.uf === c.uf && chave(x.nome) === chave(c.municipio!));
  return m ? { cod_ibge: m.cod_ibge, nome: nomeProprio(m.nome) } : null;
}
