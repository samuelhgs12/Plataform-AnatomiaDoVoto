// Lógica da página "de onde vem o dinheiro das campanhas" (pergunta 8), sem dependência do React: fácil de testar.
// Os dados vêm de GET /api/analises/q8 (api/app/analises/q8.sql).
import { compararGrupos } from "./estatistica";
import type { CarreiraItem, Receitas } from "./types";
import { fatias, MINIMO_CADA_100, type Fatia } from "./dinheiro";
import { curto, inteiro, reais } from "./format";

export type Fonte = "fundo_eleitoral" | "fundo_partidario" | "doacoes_pessoas" | "recursos_proprios" | "outros_privados";

/**
 * As 5 fontes na ordem de exibição: primeiro as públicas, depois as privadas. As cores (classes f1–f5 em globals.css)
 * são uma ordem da paleta validada para daltonismo nos modos claro e escuro; azul = Fundo Eleitoral, laranja = doações.
 */
export const FONTES: { chave: Fonte; rotulo: string; publico: boolean; classe: string; explicacao: string }[] = [
  { chave: "fundo_eleitoral", rotulo: "Fundo Eleitoral", publico: true, classe: "f1",
    explicacao: "Dinheiro do orçamento federal, pago com impostos, que o TSE divide entre os partidos só para as campanhas. Existe desde 2018." },
  { chave: "fundo_partidario", rotulo: "Fundo Partidário", publico: true, classe: "f2",
    explicacao: "Dinheiro público que os partidos recebem todo ano para se manter. Parte dele vai para as campanhas." },
  { chave: "doacoes_pessoas", rotulo: "Doações de pessoas", publico: false, classe: "f3",
    explicacao: "Doações de eleitores, inclusive por vaquinha na internet. Empresas não podem doar desde 2015." },
  { chave: "recursos_proprios", rotulo: "Dinheiro do próprio candidato", publico: false, classe: "f4",
    explicacao: "O que o candidato tirou do próprio bolso para pagar a campanha." },
  { chave: "outros_privados", rotulo: "Outras fontes privadas", publico: false, classe: "f5",
    explicacao: "Dinheiro privado repassado pelo partido, venda de bens e eventos, rendimentos e origem não identificada." },
];

export interface LinhaFontes {
  ano: number; cargo: string; uf: string; partido: string; eleito: boolean; candidaturas: number; com_receita: number;
  fundo_eleitoral: number; fundo_partidario: number; doacoes_pessoas: number; recursos_proprios: number; outros_privados: number;
}
export type Faixa = "so_publico" | "mais_publico" | "mais_privado" | "so_privado" | "sem_receita";
export interface LinhaFaixa { ano: number; cargo: string; uf: string; eleito: boolean; faixa: Faixa; candidaturas: number }
export interface LinhaMediana {
  ano: number; cargo: string; uf: string | null; eleito: boolean; candidaturas: number;
  mediana_total: number; mediana_publico: number; mediana_pct_publico: number | null;
  /** Opcional: só vem depois que a API lê o q8.sql novo; sem ela, o privado típico fica "—" (nunca total − público). */
  mediana_privado?: number | null;
}
/** Taxa de eleição por faixa de dinheiro público (pergunta 8). faixa -1 = sem prestação final; 0 = nada; 1–4 = quartos de quem recebeu (no mesmo ano, cargo e UF). */
export interface LinhaSucesso { ano: number; cargo: string; uf: string; faixa: number; candidaturas: number; eleitos: number; publico_min: number; publico_max: number }

export const FAIXAS_PUBLICO = [
  { faixa: 0, rotulo: "Não recebeu dinheiro público", curto: "não receberam nada" },
  { faixa: 1, rotulo: "Recebeu pouco", detalhe: "cerca de 1/4, os que menos receberam", curto: "receberam pouco" },
  { faixa: 2, rotulo: "Recebeu abaixo do meio", detalhe: "25% a 50%", curto: "receberam abaixo do meio" },
  { faixa: 3, rotulo: "Recebeu acima do meio", detalhe: "50% a 75%", curto: "receberam acima do meio" },
  { faixa: 4, rotulo: "Recebeu muito", detalhe: "cerca de 1/4, os que mais receberam", curto: "mais receberam" },
];

export const NOME_UF: Record<string, string> = { AP: "Amapá", ES: "Espírito Santo", MG: "Minas Gerais", PE: "Pernambuco", RJ: "Rio de Janeiro", RR: "Roraima" };

/** Cargos na ordem de importância (do mais alto ao mais baixo), para listas e filtros. */
export const ORDEM_CARGOS = ["Presidente", "Governador", "Senador", "Deputado federal", "Deputado estadual", "Prefeito", "Vereador"];

export interface Filtros { ano?: number; cargo?: string; uf?: string }

export interface Soma {
  valores: Record<Fonte, number>; total: number; publico: number; privado: number; candidaturas: number; comReceita: number;
}

const vazio = (): Soma => ({
  valores: { fundo_eleitoral: 0, fundo_partidario: 0, doacoes_pessoas: 0, recursos_proprios: 0, outros_privados: 0 },
  total: 0, publico: 0, privado: 0, candidaturas: 0, comReceita: 0,
});

export function passa(l: { ano: number; cargo: string; uf: string | null }, f: Filtros): boolean {
  return (!f.ano || l.ano === f.ano) && (!f.cargo || l.cargo === f.cargo) && (!f.uf || l.uf === f.uf);
}

function acumular(s: Soma, l: LinhaFontes) {
  for (const { chave, publico } of FONTES) {
    const v = l[chave] ?? 0;
    s.valores[chave] += v;
    s.total += v;
    if (publico) s.publico += v; else s.privado += v;
  }
  s.candidaturas += l.candidaturas;
  s.comReceita += l.com_receita;
}

/** Soma as 5 fontes das linhas que passam nos filtros. */
export function somar(linhas: LinhaFontes[], f: Filtros): Soma {
  const s = vazio();
  for (const l of linhas) if (passa(l, f)) acumular(s, l);
  return s;
}

/** Uma soma por ano (para a evolução), aplicando cargo e UF. */
export function porAno(linhas: LinhaFontes[], f: Omit<Filtros, "ano">): { ano: number; soma: Soma }[] {
  const anos = [...new Set(linhas.map((l) => l.ano))].sort();
  return anos.map((ano) => ({ ano, soma: somar(linhas, { ...f, ano }) }));
}

/**
 * Uma soma por estado, do que mais dependeu de dinheiro público ao que menos. Ignora o UF da seleção
 * (a comparação é entre todos) e as campanhas nacionais (presidente, UF "BR").
 */
export function porUf(linhas: LinhaFontes[], f: Omit<Filtros, "uf">): { uf: string; soma: Soma }[] {
  const mapa = new Map<string, Soma>();
  for (const l of linhas) {
    if (l.uf === "BR" || !passa(l, f)) continue;
    let s = mapa.get(l.uf);
    if (!s) mapa.set(l.uf, (s = vazio()));
    acumular(s, l);
  }
  return [...mapa.entries()].map(([uf, soma]) => ({ uf, soma })).filter((u) => u.soma.total > 0)
    .sort((a, b) => b.soma.publico / b.soma.total - a.soma.publico / a.soma.total || a.uf.localeCompare(b.uf));
}

/** Uma soma por partido, do que mais recebeu ao que menos recebeu. */
export function porPartido(linhas: LinhaFontes[], f: Filtros): { partido: string; soma: Soma }[] {
  const mapa = new Map<string, Soma>();
  for (const l of linhas) {
    if (!passa(l, f)) continue;
    let s = mapa.get(l.partido);
    if (!s) mapa.set(l.partido, (s = vazio()));
    acumular(s, l);
  }
  return [...mapa.entries()].map(([partido, soma]) => ({ partido, soma })).filter((p) => p.soma.total > 0).sort((a, b) => b.soma.total - a.soma.total);
}

/** Faixa dos candidatos sem prestação de contas final (perguntas 2 e 8): o valor é desconhecido, não zero. */
export const SEM_PRESTACAO = -1;

/** Quantos candidatos do recorte não entregaram a prestação final e ficaram fora dos grupos. `cargos` limita a esses cargos. */
export function semPrestacao(linhas: { ano: number; cargo: string; uf: string | null; faixa: number; candidaturas: number }[], f: Filtros, cargos?: string[]): number {
  let n = 0;
  for (const l of linhas) if (l.faixa === SEM_PRESTACAO && passa(l, f) && (!cargos || cargos.includes(l.cargo))) n += l.candidaturas;
  return n;
}

/** Taxa de eleição em cada faixa de dinheiro público (sempre as 5 faixas, mesmo vazias; quem não prestou contas fica de fora). */
export function sucessoPorFaixa(linhas: LinhaSucesso[], f: Filtros) {
  const porFaixa = FAIXAS_PUBLICO.map((x) => ({ ...x, candidaturas: 0, eleitos: 0, min: Infinity, max: 0 }));
  for (const l of linhas) {
    if (!passa(l, f)) continue;
    const g = porFaixa[l.faixa];
    if (!g) continue;
    g.candidaturas += l.candidaturas;
    g.eleitos += l.eleitos;
    g.min = Math.min(g.min, l.publico_min);
    g.max = Math.max(g.max, l.publico_max);
  }
  return porFaixa.map((g) => ({ ...g, taxa: g.candidaturas ? g.eleitos / g.candidaturas : 0 }));
}

/**
 * A resposta simples da pergunta 8: três grupos e a parte de cada um que se elegeu.
 * "muito" = cerca de 1/4 de quem recebeu, os que mais receberam dinheiro público (comparando com a mesma disputa);
 * "pouco" = os outros 75% que receberam algo; "nada" = não receberam dinheiro público.
 */
export function sucessoTresGrupos(linhas: LinhaSucesso[], f: Filtros) {
  const fx = sucessoPorFaixa(linhas, f);
  const juntar = (chave: "nada" | "pouco" | "muito", faixas: number[]) => {
    const cand = faixas.reduce((a, i) => a + fx[i].candidaturas, 0), ele = faixas.reduce((a, i) => a + fx[i].eleitos, 0);
    return { chave, candidaturas: cand, eleitos: ele, taxa: cand ? ele / cand : 0 };
  };
  return { nada: juntar("nada", [0]), pouco: juntar("pouco", [1, 2, 3]), muito: juntar("muito", [4]) };
}

/**
 * Resposta curta da pergunta 8: compara quem recebeu muito com quem não recebeu nada (ou, se ninguém ficou sem, com
 * quem recebeu pouco). "Sim" se a taxa de eleição de "muito" passa 1,2 vez a dos outros; "Não" se fica 1,2 vez abaixo.
 */
export function respostaSucesso(g: ReturnType<typeof sucessoTresGrupos>) {
  // a mesma comparação na resposta curta, na frase e no gráfico: "muito" contra quem não recebeu nada (ou, se ninguém
  // ficou sem, contra quem recebeu pouco), com teste estatístico em vez de um limite fixo
  const base = g.nada.candidaturas > 0 ? g.nada : g.pouco;
  const { resposta: curta } = compararGrupos(g.muito, base);
  return { base, curta, vezes: base.taxa > 0 ? g.muito.taxa / base.taxa : null };
}

/** Quantas candidaturas em cada faixa de dependência do dinheiro público. `eleito` undefined = todas. */
export function contarFaixas(linhas: LinhaFaixa[], f: Filtros, eleito?: boolean): { porFaixa: Record<Faixa, number>; total: number } {
  const porFaixa: Record<Faixa, number> = { so_publico: 0, mais_publico: 0, mais_privado: 0, so_privado: 0, sem_receita: 0 };
  let total = 0;
  for (const l of linhas) {
    if (!passa(l, f) || (eleito !== undefined && l.eleito !== eleito)) continue;
    porFaixa[l.faixa] += l.candidaturas;
    total += l.candidaturas;
  }
  return { porFaixa, total };
}

/** Mediana de eleitos e não eleitos por cargo, num ano (uf ausente = todas as UFs, linha pré-calculada no pipeline). */
export function medianasPorCargo(linhas: LinhaMediana[], ano: number, uf?: string, cargo?: string) {
  const sel = linhas.filter((l) => l.ano === ano && (l.uf ?? undefined) === uf && (!cargo || l.cargo === cargo));
  const cargos = ordenarCargos([...new Set(sel.map((l) => l.cargo))]);
  return cargos.map((c) => ({
    cargo: c,
    eleito: sel.find((l) => l.cargo === c && l.eleito) ?? null,
    naoEleito: sel.find((l) => l.cargo === c && !l.eleito) ?? null,
  }));
}

export function ordenarCargos(cargos: string[]): string[] {
  const pos = (c: string) => (ORDEM_CARGOS.indexOf(c) + 1 || 99);
  return [...cargos].sort((a, b) => pos(a) - pos(b) || a.localeCompare(b));
}

/**
 * Divide 100 unidades proporcionalmente aos valores (maior resto), para o gráfico "de cada R$ 100".
 * A soma é sempre exatamente 100 (ou 0, se não houver valores).
 */
export function deCada100(valores: number[]): number[] {
  const total = valores.reduce((a, b) => a + b, 0);
  if (total <= 0) return valores.map(() => 0);
  const brutos = valores.map((v) => (v / total) * 100);
  const inteiros = brutos.map(Math.floor);
  let falta = 100 - inteiros.reduce((a, b) => a + b, 0);
  const ordem = brutos.map((b, i) => [b - Math.floor(b), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of ordem) {
    if (falta <= 0) break;
    inteiros[i] += 1;
    falta -= 1;
  }
  return inteiros;
}

export interface ResumoCampanha {
  id: number; ano: number; cargo: string; eleito: boolean;
  /** null: as receitas não puderam ser carregadas. */
  total: number | null; publica: number; privada: number; publicoDe100: number;
}

/** Uma linha por campanha (na ordem recebida) para comparar quanto cada uma recebeu e quanto disso foi dinheiro público. */
export function resumoCampanhas(campanhas: { c: CarreiraItem; r: Receitas | null }[]): ResumoCampanha[] {
  return campanhas.map(({ c, r }) => ({
    id: c.id_candidatura, ano: c.ano, cargo: c.cargo, eleito: c.eleito,
    total: r ? r.total : null, publica: r?.publica ?? 0, privada: r?.privada ?? 0,
    publicoDe100: r && r.total > 0 ? deCada100([r.publica, r.privada])[0] : 0,
  }));
}

// ---------------------------------------------------------------------------------------------------------------------
// Pergunta 8 na camada Dinheiro do mapa: eleitos × não eleitos, sempre nos dois lados (público e privado).
// ---------------------------------------------------------------------------------------------------------------------

/** As somas das 5 fontes de eleitos e de não eleitos no recorte (sem uf, os seis estados). */
export function fontesPorResultado(linhas: LinhaFontes[], f: Filtros): { eleitos: Soma; naoEleitos: Soma } {
  return { eleitos: somar(linhas.filter((l) => l.eleito), f), naoEleitos: somar(linhas.filter((l) => !l.eleito), f) };
}

const classeDe = (c: Fonte) => FONTES.find((x) => x.chave === c)!.classe;
/** Os 4 grupos da barra, na ordem fixa: fundos públicos (os dois fundos juntos), doações, recursos próprios e outros. */
export const GRUPOS_P8: { chave: string; rotulo: string; fontes: Fonte[]; cor: string }[] = [
  { chave: "publico", rotulo: "Fundos públicos", fontes: ["fundo_eleitoral", "fundo_partidario"], cor: classeDe("fundo_eleitoral") },
  { chave: "doacoes", rotulo: "Doações", fontes: ["doacoes_pessoas"], cor: classeDe("doacoes_pessoas") },
  { chave: "proprios", rotulo: "Recursos próprios", fontes: ["recursos_proprios"], cor: classeDe("recursos_proprios") },
  { chave: "outros", rotulo: "Outros", fontes: ["outros_privados"], cor: classeDe("outros_privados") },
];

/** As fatias da barra de um grupo (eleitos ou não eleitos), nos 4 grupos de GRUPOS_P8, na ordem fixa. */
export function gruposP8(s: Soma): Fatia[] {
  return fatias(GRUPOS_P8.map((g) => ({ chave: g.chave, rotulo: g.rotulo, cor: g.cor, valor: g.fontes.reduce((a, c) => a + s.valores[c], 0) })), { fixo: true });
}

/** A parte pública do que um grupo recebeu (0 a 1); null sem dinheiro. */
export const partePublica = (s: Soma): number | null => (s.total > 0 ? s.publico / s.total : null);

/** O candidato típico (medianas): total, público e privado. */
export interface TipicoP8 { total: number; publico: number; privado: number | null }

/**
 * O eleito típico e o não eleito típico do recorte (tabela medianas; sem uf, a linha de uf nula, como em
 * medianasPorCargo). O privado vem só da coluna mediana_privado: medianas não se subtraem (sem a coluna, null).
 */
export function tipicosP8(linhas: LinhaMediana[], f: Filtros): { eleito: TipicoP8 | null; naoEleito: TipicoP8 | null } {
  const de = (eleito: boolean): TipicoP8 | null => {
    const l = linhas.find((x) => x.ano === f.ano && x.cargo === f.cargo && (x.uf ?? undefined) === f.uf && x.eleito === eleito);
    return l ? { total: l.mediana_total, publico: l.mediana_publico, privado: l.mediana_privado ?? null } : null;
  };
  return { eleito: de(true), naoEleito: de(false) };
}

/** Quantas vezes mais o eleito típico recebeu (arredondado); null quando o não eleito típico não recebeu nada. */
export const vezesMais = (eleito: number, naoEleito: number): number | null => (naoEleito <= 0 ? null : Math.round(eleito / naoEleito));

/**
 * A parte de cada grupo em que a maioria do dinheiro foi pública (só público ou mais público que privado), sobre o
 * total do grupo, inclusive quem não recebeu nada. null quando o grupo não tem ninguém.
 */
export function maioriaPublica(linhas: LinhaFaixa[], f: Filtros): { eleitos: number | null; naoEleitos: number | null } {
  const de = (eleito: boolean) => {
    const { porFaixa, total } = contarFaixas(linhas, f, eleito);
    return total > 0 ? (porFaixa.so_publico + porFaixa.mais_publico) / total : null;
  };
  return { eleitos: de(true), naoEleitos: de(false) };
}

/** A parte pública de eleitos e de não eleitos em dois anos (a eleição anterior do mesmo tipo e a atual). */
export function partePublicaNosAnos(linhas: LinhaFontes[], f: { cargo?: string; uf?: string }, [antes, depois]: [number, number]) {
  const [a, d] = [fontesPorResultado(linhas, { ...f, ano: antes }), fontesPorResultado(linhas, { ...f, ano: depois })];
  return {
    eleitos: { antes: partePublica(a.eleitos), depois: partePublica(d.eleitos) },
    naoEleitos: { antes: partePublica(a.naoEleitos), depois: partePublica(d.naoEleitos) },
  };
}

/**
 * A comparação dos dois típicos, com sujeito: "O eleito típico recebeu 38× mais" + os dois valores e de onde veio uma
 * parte maior, em reais de cada R$ 100 (diferença de 3 p.p. ou mais; abaixo disso, "a mistura é parecida"). As barras ao
 * lado são somas de todos, e a soma dos não eleitos pode ser maior: por isso o número diz que fala do típico. Quando o
 * não eleito típico não recebeu nada, o número é o total do eleito típico.
 */
export function fraseP8(t: { eleito: TipicoP8 | null; naoEleito: TipicoP8 | null }, partes: { eleitos: number | null; naoEleitos: number | null }): { numero: string; frase: string } | null {
  if (!t.eleito || !t.naoEleito) return null;
  const vezes = vezesMais(t.eleito.total, t.naoEleito.total);
  if (vezes === null) return { numero: `O eleito típico recebeu ${reais(t.eleito.total)}`, frase: "O não eleito típico não recebeu nada." };
  const [pe, pn] = [partes.eleitos, partes.naoEleitos];
  const de100 = (p: number) => Math.round(p * 100);
  const mistura = pe === null || pn === null || Math.abs(pe - pn) < 0.03 ? "A mistura de público e privado é parecida nos dois grupos."
    : pe > pn ? `Uma parte maior do dinheiro dos eleitos veio de fundos públicos: R$ ${de100(pe)} de cada R$ 100, contra R$ ${de100(pn)}.`
    : `Uma parte maior do dinheiro dos eleitos veio de fontes privadas: R$ ${100 - de100(pe)} de cada R$ 100, contra R$ ${100 - de100(pn)}.`;
  return { numero: `O eleito típico recebeu ${vezes}× mais`, frase: `${reais(t.eleito.total)} contra ${reais(t.naoEleito.total)}. ${mistura}` };
}

/** O topo da régua das colunas: o múltiplo de 0,1 logo acima da maior taxa (no mínimo 0,1). */
export const topoDaRegua = (taxas: number[]): number => Math.max(0.1, Math.ceil(Math.max(0, ...taxas) * 10 - 1e-9) / 10);

/**
 * A variação em pontos percentuais, escrita: "▲ 18 p.p." (sobe), "▼ 3 p.p." (desce) ou "= 0 p.p."; null sem um dos lados.
 * A conta usa os dois percentuais já arredondados, os mesmos da tela: "76% → 84%" diz ▲ 8, e não ▲ 9 (75,6 → 84,4).
 */
export function setaPP(antes: number | null, depois: number | null): { texto: string; classe: "sobe" | "desce" | "" } | null {
  if (antes === null || depois === null) return null;
  const pp = Math.round(depois * 100) - Math.round(antes * 100);
  return pp === 0 ? { texto: "= 0 p.p.", classe: "" } : { texto: `${pp > 0 ? "▲" : "▼"} ${Math.abs(pp)} p.p.`, classe: pp > 0 ? "sobe" : "desce" };
}

// ---- eleitos com a campanha bancada sobretudo por dinheiro privado (tabela privados da q8) ----

/** Por ano, cargo e UF: os eleitos que entregaram a prestação final e, deles, os que tiveram mais da metade do dinheiro de fontes privadas. */
export interface LinhaPrivados { ano: number; cargo: string; uf: string | null; eleitos: number; eleitos_privado: number }

/**
 * Os eleitos bancados sobretudo por dinheiro privado em duas eleições do mesmo tipo, no recorte (um estado ou todos, somados):
 * "39 → 8" entre os deputados federais dos seis estados, de 2018 para 2022. null sem eleitos em uma das duas.
 */
export function privadosNosAnos(linhas: LinhaPrivados[], f: { cargo: string; uf?: string }, [antes, depois]: [number, number]): { antes: { n: number; de: number }; depois: { n: number; de: number } } | null {
  const conta = (ano: number) => linhas.filter((l) => l.ano === ano && passa(l, { cargo: f.cargo, uf: f.uf }))
    .reduce((s, l) => ({ n: s.n + Number(l.eleitos_privado), de: s.de + Number(l.eleitos) }), { n: 0, de: 0 });
  const a = conta(antes), d = conta(depois);
  return a.de > 0 && d.de > 0 ? { antes: a, depois: d } : null;
}

// ---- candidatos × eleitos por grupo de dinheiro público: o gráfico com ligação (página inicial e mapa) ----

/** Um grupo nas duas barras: onde começa e quanto ocupa (0 a 1) entre os candidatos e entre os eleitos. */
export interface GrupoLigacao { faixa: number; candidatos: number; eleitos: number; inicioC: number; larguraC: number; inicioE: number; larguraE: number }
export interface LigacaoP8 {
  grupos: GrupoLigacao[]; candidatos: number; eleitos: number; candidatosTopo: number; eleitosTopo: number;
  /** "143 dos 150 eleitos estavam entre os 25% que mais receberam" */ frase: string;
  /** "7 dos outros grupos · nenhum de quem não recebeu" */ nota: string;
}

/**
 * As duas barras do gráfico (candidatos em cima, eleitos embaixo), divididas pelas faixas 0 (não recebeu) a 4 (os 25% que
 * mais receberam), na mesma ordem, e a ligação de cada faixa entre elas. Sem a faixa −1 (sem prestação: valor
 * desconhecido). null sem candidatos ou sem eleitos no recorte.
 */
export function ligacaoP8(faixas: { faixa: number; candidaturas: number; eleitos: number }[]): LigacaoP8 | null {
  const fx = [0, 1, 2, 3, 4].map((f) => faixas.find((x) => x.faixa === f) ?? { faixa: f, candidaturas: 0, eleitos: 0 });
  const C = fx.reduce((s, g) => s + g.candidaturas, 0), E = fx.reduce((s, g) => s + g.eleitos, 0);
  if (C <= 0 || E <= 0) return null;
  let ac = 0, ae = 0;
  const grupos = fx.map((g) => {
    const r = { faixa: g.faixa, candidatos: g.candidaturas, eleitos: g.eleitos, inicioC: ac / C, larguraC: g.candidaturas / C, inicioE: ae / E, larguraE: g.eleitos / E };
    ac += g.candidaturas; ae += g.eleitos;
    return r;
  });
  const topo = fx[4], sem = fx[0].eleitos, outros = E - topo.eleitos - sem;
  return {
    grupos, candidatos: C, eleitos: E, candidatosTopo: topo.candidaturas, eleitosTopo: topo.eleitos,
    frase: `${inteiro(topo.eleitos)} dos ${inteiro(E)} eleitos estavam entre os 25% que mais receberam`,
    nota: `${inteiro(outros)} dos outros grupos · ${sem ? `${inteiro(sem)} de quem não recebeu` : "nenhum de quem não recebeu"}`,
  };
}

/**
 * A partir de quanto um candidato entrava nos 25% que mais receberam (o menor valor da faixa 4), no recorte: com um estado,
 * "a partir de R$ 631 mil"; com vários, o menor e o maior dos estados ("a partir de R$ 200 mil a 631 mil, conforme o
 * estado"), porque cada um é comparado só com os concorrentes do próprio estado. null sem a faixa 4.
 */
export function entradaDoTopo(linhas: { ano: number; cargo: string; uf: string | null; faixa: number; publico_min?: number }[], f: Filtros): string | null {
  const v = linhas.filter((l) => l.uf && l.faixa === 4 && passa(l, f)).map((l) => Number(l.publico_min)).filter((x) => Number.isFinite(x) && x > 0);
  if (!v.length) return null;
  const [a, b] = [curto(Math.min(...v)), curto(Math.max(...v))];
  return a === b ? `a partir de R$ ${a}` : `a partir de R$ ${a} a ${b}, conforme o estado`;
}

/**
 * As colunas de "quem recebeu mais dinheiro público se elegeu mais?" (sucessoPorFaixa): as faixas 0 a 4, sem quem não
 * prestou contas, com a taxa de eleição e "X eleitos de Y". A faixa 4 (os que mais receberam) fica na cor de destaque;
 * a 0 (nada), em fx5; as outras, em fx2. `max`: o topo da régua (topoDaRegua).
 */
export function colunasSucessoP8(linhas: LinhaSucesso[], f: Filtros) {
  const fx = sucessoPorFaixa(linhas, f);
  const colunas = fx.map((g) => ({
    chave: String(g.faixa), rotulo: g.rotulo, linhas: [`${inteiro(g.eleitos)} ${g.eleitos === 1 ? "eleito" : "eleitos"} de ${inteiro(g.candidaturas)}`],
    parte: g.candidaturas ? g.taxa : null, vazia: "ninguém neste grupo", classe: g.faixa === 4 ? undefined : g.faixa === 0 ? "fx5" : "fx2",
  }));
  return { colunas, max: topoDaRegua(fx.filter((g) => g.candidaturas).map((g) => g.taxa)) };
}

// Pergunta 8 numa cidade (prefeito e vereador): tabela "cidades" do q8, uma linha por ano, cargo, município e resultado.
// ---------------------------------------------------------------------------------------------------------------------

/** Eleitos ou não eleitos de um município (tabela cidades do q8). As somas por fonte não têm repasses; medianas e maioria pública contam o que cada um recebeu. */
export interface LinhaCidadeP8 {
  ano: number; cargo: string; uf: string; cod_ibge: string; eleito: boolean; candidaturas: number; maioria_publica: number;
  mediana_total: number; mediana_publico: number; mediana_privado: number | null;
  fundos_publicos: number; doacoes: number; proprios: number; outros: number;
}

/** "2 de 3": a contagem de um grupo com menos de MINIMO_CADA_100 pessoas (no lugar de "de cada 100"). */
export interface ContagemP8 { n: number; de: number }

/** A linha da cidade como uma Soma, para reaproveitar gruposP8 e partePublica (os dois fundos já vêm juntos). */
function somaDaCidade(l: LinhaCidadeP8 | undefined): Soma {
  const s = vazio();
  if (!l) return s;
  s.valores.fundo_eleitoral = l.fundos_publicos;
  s.valores.doacoes_pessoas = l.doacoes;
  s.valores.recursos_proprios = l.proprios;
  s.valores.outros_privados = l.outros;
  s.publico = l.fundos_publicos;
  s.privado = l.doacoes + l.proprios + l.outros;
  s.total = s.publico + s.privado;
  s.candidaturas = l.candidaturas;
  return s;
}

/**
 * A P8 de uma cidade: os mesmos dados que a do estado (somas das barras, típicos, maioria pública e a parte pública
 * na eleição anterior, ano − 4), só com as linhas do município. As medianas vêm das colunas (nunca de somas).
 * Grupo com menos de MINIMO_CADA_100 pessoas: devolve também a contagem ("2 de 3"). null se a cidade não tem linha no ano.
 */
export function p8DaCidade(linhas: LinhaCidadeP8[], f: { ano: number; cargo: string; cod_ibge: string }) {
  const da = (ano: number, eleito: boolean) => linhas.find((l) => l.ano === ano && l.cargo === f.cargo && String(l.cod_ibge) === f.cod_ibge && l.eleito === eleito);
  const [le, ln] = [da(f.ano, true), da(f.ano, false)];
  if (!le && !ln) return null;
  const tipico = (l: LinhaCidadeP8 | undefined): TipicoP8 | null => (l ? { total: l.mediana_total, publico: l.mediana_publico, privado: l.mediana_privado ?? null } : null);
  const maioria = (l: LinhaCidadeP8 | undefined) => (l && l.candidaturas > 0 ? l.maioria_publica / l.candidaturas : null);
  const contagem = (l: LinhaCidadeP8 | undefined): ContagemP8 | null => (l && l.candidaturas < MINIMO_CADA_100 ? { n: l.maioria_publica, de: l.candidaturas } : null);
  const somas = { eleitos: somaDaCidade(le), naoEleitos: somaDaCidade(ln) };
  const antes = f.ano - 4;
  const [ae, an] = [da(antes, true), da(antes, false)];
  return {
    somas,
    tipicos: { eleito: tipico(le), naoEleito: tipico(ln) },
    partes: { eleitos: partePublica(somas.eleitos), naoEleitos: partePublica(somas.naoEleitos) },
    maioria: { eleitos: maioria(le), naoEleitos: maioria(ln) },
    contagens: { eleitos: contagem(le), naoEleitos: contagem(ln) },
    anos: ae || an ? {
      antes,
      eleitos: { antes: partePublica(somaDaCidade(ae)), depois: partePublica(somas.eleitos) },
      naoEleitos: { antes: partePublica(somaDaCidade(an)), depois: partePublica(somas.naoEleitos) },
    } : null,
  };
}

// "E quem recebeu mais dinheiro público se elegeu mais?" numa cidade: tabelas cidades_sucesso (vereador) e
// cidades_prefeito do q8. A faixa compara cada candidato só com os concorrentes da cidade (como na tabela sucesso).
// ---------------------------------------------------------------------------------------------------------------------

/** Vereadores de uma cidade numa faixa de dinheiro público recebido (−1 = sem prestação final; 0 = nada; 1 a 4 = quartos). */
export interface LinhaCidadeSucesso { ano: number; cargo: string; uf: string; cod_ibge: string; faixa: number; candidaturas: number; eleitos: number }
/** A disputa de prefeito de uma cidade: quem mais recebeu dinheiro público venceu? */
export interface LinhaCidadePrefeito {
  ano: number; uf: string; cod_ibge: string; candidaturas: number; todos_prestaram: boolean; maior_publico: number; n_topo: number; topo_venceu: boolean;
}

/** As linhas da cidade no formato da tabela sucesso (sem mínimo e máximo de valor), para usar sucessoPorFaixa e colunasSucessoP8. */
const comoSucesso = (linhas: LinhaCidadeSucesso[], f: { ano: number; cargo: string; cod_ibge: string }): LinhaSucesso[] =>
  linhas.filter((l) => l.ano === f.ano && l.cargo === f.cargo && String(l.cod_ibge) === f.cod_ibge)
    .map((l) => ({ ano: l.ano, cargo: l.cargo, uf: l.uf, faixa: l.faixa, candidaturas: l.candidaturas, eleitos: l.eleitos, publico_min: 0, publico_max: 0 }));

/**
 * As faixas 0 a 4 de uma cidade, no formato de sucessoPorFaixa, e `pequena`: alguma faixa com candidatos tem menos de
 * MINIMO_CADA_100 pessoas (aí a tela mostra contagens, não porcentagens). null sem linha da cidade.
 */
export function sucessoDaCidade(linhas: LinhaCidadeSucesso[], f: { ano: number; cargo: string; cod_ibge: string }) {
  const da = comoSucesso(linhas, f);
  if (!da.length) return null;
  const faixas = sucessoPorFaixa(da, { ano: f.ano, cargo: f.cargo }).map((g) => ({ ...g, min: 0, max: 0 }));
  return { faixas, pequena: faixas.some((g) => g.candidaturas > 0 && g.candidaturas < MINIMO_CADA_100) };
}

/** As colunas do recolhido para uma cidade (as mesmas do estado, colunasSucessoP8). */
export const colunasSucessoCidade = (linhas: LinhaCidadeSucesso[], f: { ano: number; cargo: string; cod_ibge: string }) =>
  colunasSucessoP8(comoSucesso(linhas, f), { ano: f.ano, cargo: f.cargo });

/** "Recebeu muito: 3 eleitos de 9": uma linha por faixa com candidatos, para a cidade pequena. */
export const contagensSucesso = (faixas: { rotulo: string; candidaturas: number; eleitos: number }[]): string[] =>
  faixas.filter((g) => g.candidaturas > 0).map((g) => `${g.rotulo}: ${inteiro(g.eleitos)} ${g.eleitos === 1 ? "eleito" : "eleitos"} de ${inteiro(g.candidaturas)}`);

export type ResultadoPrefeito = { resultado: "venceu" | "nao_venceu" } | { resultado: "nao_comparavel"; motivo: string };

/**
 * Prefeito numa cidade: quem mais recebeu dinheiro público venceu? Só comparável com 2+ candidatos, todos com
 * prestação final, maior valor acima de 0 e sem empate no topo (a regra de maisRecebeuPublico). null sem linha.
 */
export function prefeitoDaCidade(linhas: LinhaCidadePrefeito[], f: { ano: number; cod_ibge: string }): ResultadoPrefeito | null {
  const l = linhas.find((x) => x.ano === f.ano && String(x.cod_ibge) === f.cod_ibge);
  if (!l) return null;
  const motivo = l.candidaturas < 2 ? "um só candidato" : !l.todos_prestaram ? "prestação de contas incompleta"
    : l.maior_publico <= 0 ? "ninguém recebeu dinheiro público" : l.n_topo > 1 ? "empate no topo" : null;
  return motivo ? { resultado: "nao_comparavel", motivo } : { resultado: l.topo_venceu ? "venceu" : "nao_venceu" };
}

/** A frase do recolhido para o prefeito da cidade. */
export const frasePrefeitoDaCidade = (r: ResultadoPrefeito): string =>
  r.resultado === "venceu" ? "O candidato que mais recebeu dinheiro público venceu."
    : r.resultado === "nao_venceu" ? "O candidato que mais recebeu dinheiro público não venceu."
    : `Não dá para comparar: ${"motivo" in r ? r.motivo : ""}.`;
