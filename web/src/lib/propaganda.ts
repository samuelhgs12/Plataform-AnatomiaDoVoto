// Pergunta 9: onde a campanha investe em propaganda. Os dados vêm da API, uma candidatura por vez
// (GET /api/candidaturas/<id>/propaganda), e aparecem no perfil do candidato.
// Valores em centavos inteiros: somas e percentuais exatos. Valor = valor CONTRATADO, não o pago.

import { deCada100 } from "./financiamento";
import { inteiro, reais } from "./format";
import { textoDetalhes, type TermoNuvem } from "./nuvem";
import type { CarreiraItem } from "./types";

/** Totais da candidatura: despesas consideradas (todas as categorias, sem transferências) e a parte de propaganda. */
export interface Totais { lancamentos: number; total_centavos: number; propaganda_centavos: number }
export interface Categoria { origem: string; grupo: string; lancamentos: number; centavos: number }
/**
 * Resposta de GET /api/candidaturas/<id>/propaganda. `termos` (nuvem de palavras) falta numa API anterior a ela, e pode
 * vir incompleto de outra versão: por isso Partial, completado por `normalizarTermo` (src/lib/nuvem.ts).
 */
export interface Propaganda extends Totais { id_candidatura: number; categorias: Categoria[]; termos?: Partial<TermoNuvem>[] }

export interface ResumoPropaganda {
  id: number; ano: number; cargo: string; eleito: boolean;
  /** null = sem resposta da API ou sem despesa registrada (não é gasto zero). */ propagandaCentavos: number | null;
  /** Propaganda ÷ despesas consideradas; null quando não há despesa com valor. */ parteDoTotal: number | null;
}

/** Uma linha por campanha (na ordem recebida) para comparar quanto cada uma contratou em propaganda. */
export function resumoPropaganda(campanhas: { c: CarreiraItem; p: Propaganda | null }[]): ResumoPropaganda[] {
  return campanhas.map(({ c, p }) => ({
    id: c.id_candidatura, ano: c.ano, cargo: c.cargo, eleito: c.eleito,
    propagandaCentavos: p && p.lancamentos > 0 ? p.propaganda_centavos : null,
    parteDoTotal: p && p.total_centavos > 0 ? p.propaganda_centavos / p.total_centavos : null,
  }));
}

/** Os três grupos de propaganda da classificação do projeto (categoria_despesa.grupo_classificacao). */
export const GRUPOS: Record<string, { rotulo: string; descricao: string; classe: string }> = {
  propaganda_fisica: { rotulo: "Propaganda física", descricao: "impressos, adesivos, jornais e carros de som", classe: "pp-fis" },
  propaganda_audiovisual: { rotulo: "Propaganda audiovisual", descricao: "rádio, TV, vídeo e jingles", classe: "pp-av" },
  propaganda_digital: { rotulo: "Propaganda digital", descricao: "impulsionamento e páginas na internet", classe: "pp-dig" },
};
const GRUPO_DESCONHECIDO = { rotulo: "Outra propaganda", descricao: "categoria sem grupo conhecido", classe: "pp-outra" };
export const grupo = (g: string) => GRUPOS[g] ?? { ...GRUPO_DESCONHECIDO, rotulo: g };
/** Classe de cor de uma palavra da nuvem: a do tipo de propaganda, ou neutra se ela não diz qual peça foi comprada. */
export const classeTermo = (t: { grupo: string; generico: boolean }) => (t.generico ? GRUPO_DESCONHECIDO.classe : grupo(t.grupo).classe);

/** Nome curto de cada categoria original do TSE (DS_ORIGEM_DESPESA). Categoria nova: aparece com o nome original. */
const ROTULO_ORIGEM: Record<string, string> = {
  "Publicidade por materiais impressos": "Materiais impressos",
  "Publicidade por adesivos": "Adesivos",
  "Publicidade por carros de som": "Carros de som",
  "Publicidade por jornais e revistas": "Jornais e revistas",
  "Produção de programas de rádio, televisão ou vídeo": "Programas de rádio, TV ou vídeo",
  "Produção de jingles, vinhetas e slogans": "Jingles, vinhetas e slogans",
  "Despesa com Impulsionamento de Conteúdos": "Impulsionamento de conteúdo",
  "Criação e inclusão de páginas na internet": "Páginas na internet",
};
export const rotuloOrigem = (origem: string) => ROTULO_ORIGEM[origem] ?? origem;

export interface CategoriaAnalisada extends Categoria {
  rotulo: string;
  /** Parte da propaganda (0 a 1, exata). */ parteDaPropaganda: number;
  /** Parte das despesas consideradas (0 a 1, exata). */ parteDoTotal: number;
  /** "R$ n de cada R$ 100" de propaganda (maior resto: as categorias somam exatamente 100). */ de100: number;
}
export interface GrupoAnalisado { grupo: string; centavos: number; lancamentos: number; de100: number; categorias: CategoriaAnalisada[] }
export type Analise =
  | { estado: "sem_dados" }
  | { estado: "sem_propaganda"; totalCentavos: number; lancamentos: number }
  | {
      estado: "com_propaganda"; totalCentavos: number; propagandaCentavos: number; lancamentos: number;
      /** Propaganda ÷ despesas consideradas (todas as categorias, sem transferências). */ parteDoTotal: number;
      categorias: CategoriaAnalisada[]; grupos: GrupoAnalisado[];
      /** A(s) categoria(s) de maior valor: mais de uma = empate exato. */ predominantes: CategoriaAnalisada[];
    };

/**
 * A resposta para uma candidatura. "sem_dados": nenhuma despesa considerada na prestação de contas (não é gasto zero:
 * a prestação pode faltar, ser só parcial ou vir sem movimentação). "sem_propaganda": há despesas, nenhuma de propaganda.
 * Categorias ordenadas do maior para o menor valor (o nome desempata, para a ordem não depender do arquivo).
 */
export function analisar(c: Totais, categorias: Categoria[]): Analise {
  if (c.lancamentos <= 0) return { estado: "sem_dados" };
  const prop = categorias.filter((k) => k.centavos > 0);
  const propagandaCentavos = prop.reduce((a, k) => a + k.centavos, 0);
  if (propagandaCentavos <= 0) return { estado: "sem_propaganda", totalCentavos: c.total_centavos, lancamentos: c.lancamentos };
  const ordenadas = [...prop].sort((a, b) => b.centavos - a.centavos || rotuloOrigem(a.origem).localeCompare(rotuloOrigem(b.origem), "pt-BR"));
  const de100 = deCada100(ordenadas.map((k) => k.centavos));
  const analisadas: CategoriaAnalisada[] = ordenadas.map((k, i) => ({
    ...k, rotulo: rotuloOrigem(k.origem), de100: de100[i],
    parteDaPropaganda: k.centavos / propagandaCentavos, parteDoTotal: c.total_centavos > 0 ? k.centavos / c.total_centavos : 0,
  }));
  const porGrupo = new Map<string, CategoriaAnalisada[]>();
  for (const k of analisadas) porGrupo.set(k.grupo, [...(porGrupo.get(k.grupo) ?? []), k]);
  const grupos = [...porGrupo].map(([g, ks]) => ({ grupo: g, categorias: ks, centavos: ks.reduce((a, k) => a + k.centavos, 0), lancamentos: ks.reduce((a, k) => a + k.lancamentos, 0) }))
    .sort((a, b) => b.centavos - a.centavos || a.grupo.localeCompare(b.grupo));
  const g100 = deCada100(grupos.map((g) => g.centavos));
  return {
    estado: "com_propaganda", totalCentavos: c.total_centavos, propagandaCentavos, lancamentos: c.lancamentos,
    parteDoTotal: c.total_centavos > 0 ? propagandaCentavos / c.total_centavos : 0,
    categorias: analisadas, grupos: grupos.map((g, i) => ({ ...g, de100: g100[i] })),
    predominantes: analisadas.filter((k) => k.centavos === analisadas[0].centavos),
  };
}

export interface TipoComposto { grupo: string; centavos: number; lancamentos: number; categorias: number; de100: number; parte: number }

/**
 * Composição da propaganda pelos três tipos (física, audiovisual, digital), sempre nessa ordem e com os três presentes
 * (um tipo sem despesa aparece com zero: a composição fica completa); um grupo fora dos três, se a classificação mudar,
 * vem depois. `parte` é a fração exata da propaganda; `de100` soma exatamente 100 entre os tipos com valor.
 */
export function composicaoPorTipo(a: Extract<Analise, { estado: "com_propaganda" }>): TipoComposto[] {
  const porGrupo = new Map(a.grupos.map((g) => [g.grupo, g]));
  const ordem = [...Object.keys(GRUPOS), ...a.grupos.map((g) => g.grupo).filter((g) => !(g in GRUPOS))];
  return ordem.map((g) => {
    const x = porGrupo.get(g);
    return {
      grupo: g, centavos: x?.centavos ?? 0, lancamentos: x?.lancamentos ?? 0, categorias: x?.categorias.length ?? 0,
      de100: x?.de100 ?? 0, parte: x ? x.centavos / a.propagandaCentavos : 0,
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Resposta da seção: manchete pelas PEÇAS (o que foi comprado, pela descrição), dois números (total de propaganda e
// parte nos gastos), uma barra por tipo com as suas peças (totais oficiais das categorias do TSE) e a típica daquele
// tipo, e as tabelas recolhidas. As peças vêm de `termos` da API (api/app/nuvem.py), já normalizados.
// ---------------------------------------------------------------------------------------------------------------------

/** Tamanho do grupo da comparação com a típica (campanhas do mesmo cargo, ano e UF, a própria incluída). */
export const LIMIAR_GRUPO_PEQUENO = 30;        // abaixo disso, a frase diz de quantas campanhas sai a típica
export const LIMIAR_GRUPO_MINIMO = 3;          // abaixo disso, não há comparação (nem marca, nem frase)

/** Condições da seção (frações de 0 a 1 do total de propaganda, salvo MIN_PECAS_NUVEM). */
export const MIN_PECAS_NUVEM = 4;              // nuvem só com 4 ou mais peças específicas
export const LIMIAR_GENERICO_FRASE = 0.30;     // acima disso, a linha pequena diz quanto não diz a peça
export const LIMIAR_PADRAO_QUASE_TOTAL = 0.95; // típica e esta campanha com isso no mesmo tipo: "Como a maioria…"

/** Cada tipo em linguagem comum: na frase ("Nada em…", comparação) e no rótulo curto (chave da barra, tabelas). */
export const TIPO_COMUM: Record<string, { frase: string; em: string; legenda: string }> = {
  propaganda_fisica: { frase: "material impresso e de rua", em: "em material impresso e de rua", legenda: "Impresso e de rua" },
  propaganda_audiovisual: { frase: "rádio, TV e vídeo", em: "em rádio, TV e vídeo", legenda: "Rádio, TV e vídeo" },
  propaganda_digital: { frase: "internet", em: "na internet", legenda: "Internet" },
};
export const tipoComum = (g: string) => TIPO_COMUM[g] ?? { frase: g, em: `em ${g}`, legenda: g };

/** Nome do estado com a preposição certa, para as frases de comparação ("em Minas Gerais", "no Rio de Janeiro"). */
export const UF_COM_PREPOSICAO: Record<string, string> = {
  AC: "no Acre", AL: "em Alagoas", AP: "no Amapá", AM: "no Amazonas", BA: "na Bahia", CE: "no Ceará", DF: "no Distrito Federal",
  ES: "no Espírito Santo", GO: "em Goiás", MA: "no Maranhão", MT: "em Mato Grosso", MS: "em Mato Grosso do Sul", MG: "em Minas Gerais",
  PA: "no Pará", PB: "na Paraíba", PR: "no Paraná", PE: "em Pernambuco", PI: "no Piauí", RJ: "no Rio de Janeiro",
  RN: "no Rio Grande do Norte", RS: "no Rio Grande do Sul", RO: "em Rondônia", RR: "em Roraima", SC: "em Santa Catarina",
  SP: "em São Paulo", SE: "em Sergipe", TO: "no Tocantins",
};
/** " em Minas Gerais"; presidente (BR) ou sem UF: vazio. */
export const noEstado = (uf: string | null) => (!uf || uf === "BR" ? "" : ` ${UF_COM_PREPOSICAO[uf] ?? `em ${uf}`}`);

/** Forma por extenso de cada peça do dicionário (api/app/nuvem.py, PECA): plural, para a manchete e as tabelas. */
export const PECA_MANCHETE: Record<string, string> = {
  santinho: "santinhos", adesivo: "adesivos", "bóton": "bótons", bandeira: "bandeiras", panfleto: "panfletos",
  cartaz: "cartazes", carta: "cartas", jornal: "jornais", faixa: "faixas", impressos: "material impresso",
  camiseta: "camisetas", pirulito: "brindes", som: "carros de som", jingle: "jingles", "rádio/TV": "programas de rádio/TV",
  "vídeo": "vídeos", foto: "fotografia", Facebook: "anúncios no Facebook", Google: "anúncios no Google",
  redes: "redes sociais", site: "site", SMS: "mensagens de texto", "anúncios": "anúncios na internet",
  marketing: "marketing e criação",
};
export const pecaManchete = (p: string) => PECA_MANCHETE[p] ?? p;

const juntar = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`);
const r$ = (centavos: number) => reais(centavos / 100);
const ORDEM_TIPOS = Object.keys(GRUPOS);
/** Maior para o menor; empate pelo nome (a ordem não depende da resposta da API). */
const porValor = <T extends { centavos: number }>(nome: (x: T) => string) => (a: T, b: T) =>
  b.centavos - a.centavos || nome(a).localeCompare(nome(b), "pt-BR");
/** Percentual inteiro: "32%"; um valor que existe mas arredonda para zero: "menos de 1%". */
const pctInteiro = (p: number) => (p > 0 && Math.round(p * 100) < 1 ? "menos de 1%" : `${Math.round(p * 100)}%`);

/** Tipos com valor, do maior para o menor; empate: física, audiovisual, digital. */
export const tiposPorValor = (tipos: TipoComposto[]) => tipos.filter((t) => t.centavos > 0)
  .sort((a, b) => b.centavos - a.centavos || ORDEM_TIPOS.indexOf(a.grupo) - ORDEM_TIPOS.indexOf(b.grupo));

/** Tipo de maior valor oficial; empate: física, audiovisual, digital. */
export const tipoDominante = (tipos: TipoComposto[]): string | null => tiposPorValor(tipos)[0]?.grupo ?? null;

/** Valor das peças genéricas ("impressos", "marketing": não dizem qual peça foi comprada). */
export const centavosGenericos = (termos: TermoNuvem[]) => termos.filter((t) => t.generico).reduce((s, t) => s + Math.max(t.centavos, 0), 0);

/** Parcela da propaganda no total de despesas consideradas, inteira: "11%"; abaixo de 1%, "menos de 1%". null sem total. */
export function parteDosGastos(propagandaCentavos: number, totalCentavos: number): string | null {
  if (totalCentavos <= 0 || propagandaCentavos <= 0) return null;
  return pctInteiro(propagandaCentavos / totalCentavos);
}

/** Os dois números do topo: o total de propaganda ("R$ 444 mil") e a parte nos gastos ("11%", null sem total), na cor do tipo dominante. */
export interface NumerosDestaque { total: string; parte: string | null; grupo: string | null }
export const numerosDestaque = (tipos: TipoComposto[], propagandaCentavos: number, totalCentavos: number): NumerosDestaque =>
  ({ total: r$(propagandaCentavos), parte: parteDosGastos(propagandaCentavos, totalCentavos), grupo: tipoDominante(tipos) });

/** Nuvem só com MIN_PECAS_NUVEM ou mais peças específicas. */
export const mostrarNuvem = (termos: TermoNuvem[]) => termos.filter((t) => !t.generico && t.centavos > 0).length >= MIN_PECAS_NUVEM;

/** Linha da tabela "referencia" de GET /api/analises/q9: mediana da parcela de um tipo, por cargo + ano + UF. */
export interface LinhaReferencia { ano: number; id_cargo: number; cargo: string; uf: string; grupo: string; mediana: number; campanhas: number }
/**
 * Linha da tabela "parcelas" da q9: as parcelas (0 a 1) de cada tipo numa campanha de grupo pequeno (menos de
 * LIMIAR_GRUPO_PEQUENO campanhas), com o nome do tipo como coluna.
 */
export interface LinhaParcelas {
  id_candidatura: number; ano: number; id_cargo: number; cargo: string; uf: string;
  propaganda_fisica: number; propaganda_audiovisual: number; propaganda_digital: number;
}
type CampanhaRef = { id_cargo: number; cargo: string; ano: number; uf: string | null; id_candidatura?: number };

/** Mediana como a median() do DuckDB usada na q9: com número par de valores, a média dos dois do meio. null sem valores. */
export function mediana(xs: number[]): number | null {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2;
}

const doGrupo = (c: CampanhaRef) => (x: { ano: number; id_cargo: number; uf: string }) =>
  x.id_cargo === c.id_cargo && x.ano === c.ano && x.uf === (c.uf ?? "BR");
const parcelaDe = (x: LinhaParcelas, grupo: string) => {
  const v = (x as unknown as Record<string, unknown>)[grupo];
  return typeof v === "number" ? v : Number.NaN;
};

/** O grupo da campanha (cargo + ano + UF) tem menos de LIMIAR_GRUPO_PEQUENO campanhas? Só então o perfil busca "parcelas". */
export function grupoPequeno(refs: LinhaReferencia[] | null, c: CampanhaRef): boolean {
  const r = refs?.find(doGrupo(c));
  return !!r && r.campanhas < LIMIAR_GRUPO_PEQUENO;
}

/** A típica da comparação: a mediana do tipo, de quantas campanhas ela sai e se a própria campanha ficou de fora. */
export interface Tipica { mediana: number; campanhas: number; semAPropria: boolean }

/**
 * Típica do tipo `grupo` para a campanha `c`. Grupo pequeno (menos de LIMIAR_GRUPO_PEQUENO campanhas) com a campanha em
 * `parcelas`: a mediana das OUTRAS campanhas do grupo (campanhas = o grupo menos 1). Senão, a mediana da referencia com o
 * grupo inteiro: nos grupos de 30 ou mais a própria campanha fica na conta, porque tirar uma quase não muda a mediana; e
 * uma campanha ausente de "parcelas" (algum filtro da q9) também fica com a referencia. null sem referência ou com menos
 * de LIMIAR_GRUPO_MINIMO campanhas na conta.
 */
export function tipica(refs: LinhaReferencia[] | null, c: CampanhaRef, grupo: string | null, parcelas: LinhaParcelas[] | null = null): Tipica | null {
  if (!refs || !grupo) return null;
  const r = refs.find((x) => doGrupo(c)(x) && x.grupo === grupo);
  if (!r || !Number.isFinite(r.mediana)) return null;
  let t: Tipica = { mediana: r.mediana, campanhas: r.campanhas, semAPropria: false };
  if (r.campanhas < LIMIAR_GRUPO_PEQUENO && parcelas && c.id_candidatura !== undefined) {
    const grupoTodo = parcelas.filter(doGrupo(c));
    if (grupoTodo.some((x) => x.id_candidatura === c.id_candidatura)) {
      const m = mediana(grupoTodo.filter((x) => x.id_candidatura !== c.id_candidatura).map((x) => parcelaDe(x, grupo)));
      if (m !== null) t = { mediana: m, campanhas: r.campanhas - 1, semAPropria: true };
    }
  }
  return t.campanhas >= LIMIAR_GRUPO_MINIMO ? t : null;
}

/** A típica de cada um dos três tipos para a campanha (null = sem comparação naquele tipo). */
export type TipicasPorTipo = Partial<Record<string, Tipica | null>>;
export const tipicasPorTipo = (refs: LinhaReferencia[] | null, c: CampanhaRef, parcelas: LinhaParcelas[] | null = null): TipicasPorTipo =>
  Object.fromEntries(ORDEM_TIPOS.map((g) => [g, tipica(refs, c, g, parcelas)]));

const quemCompara = (c: CampanhaRef) => `candidatos a ${c.cargo.toLowerCase()}${noEstado(c.uf ?? "BR")} em ${c.ano}`;
const quaseTotal = (mediana: number, esta: number) => mediana >= LIMIAR_PADRAO_QUASE_TOTAL && esta >= LIMIAR_PADRAO_QUASE_TOTAL;

/** Percentual das tabelas, com uma casa: "21,6%"; abaixo de 0,1%, "< 0,1%". */
export function parteTabela(p: number): string {
  if (p > 0 && p < 0.001) return "< 0,1%";
  return `${(p * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

/** Linha das tabelas recolhidas: peça (ou categoria) num tipo. */
export interface LinhaTabela { chave: string; nome: string; detalhe: string | null; generico: boolean; despesas: number; centavos: number; parte: number }
/**
 * Grupo das tabelas: um tipo, com a linha de cabeçalho e as suas linhas. O cabeçalho traz os totais oficiais do tipo
 * (despesas e valor das categorias do TSE), os mesmos nas duas tabelas: na de peças, as despesas das linhas podem somar
 * mais que isso, porque uma despesa que cita duas peças ("santinhos e adesivos") conta nas duas.
 */
export interface GrupoTabela { grupo: string; rotulo: string; despesas: number; centavos: number; parte: number; linhas: LinhaTabela[] }

const grupoTabela = (t: TipoComposto, total: number, linhas: LinhaTabela[]): GrupoTabela => ({
  grupo: t.grupo, rotulo: tipoComum(t.grupo).legenda, despesas: t.lancamentos, centavos: t.centavos,
  parte: total > 0 ? t.centavos / total : 0, linhas: linhas.sort(porValor((x) => x.nome)),
});

/**
 * Tabela "Ver o valor de cada peça": grupos por tipo (do maior para o menor), uma linha por peça (todas, sem agrupar),
 * do maior para o menor. Nome por extenso; detalhe = os formatos com percentual ou o que a peça inclui. Uma peça em dois
 * tipos aparece nos dois grupos, com o valor e as despesas de cada um.
 */
export function tabelaPecas(tipos: TipoComposto[], termos: TermoNuvem[], propagandaCentavos: number): GrupoTabela[] {
  const parte = (c: number) => (propagandaCentavos > 0 ? c / propagandaCentavos : 0);
  return tiposPorValor(tipos).map((t) => {
    const linhas: LinhaTabela[] = termos.flatMap((p) => p.por_tipo.filter((x) => x.grupo === t.grupo && x.centavos > 0).map((x) => ({
      chave: `${t.grupo}:${p.termo}`, nome: pecaManchete(p.termo), detalhe: textoDetalhes(p, 6) || p.explicacao,
      generico: p.generico, despesas: x.despesas, centavos: x.centavos, parte: parte(x.centavos),
    })));
    const resto = t.centavos - linhas.reduce((s, x) => s + x.centavos, 0);
    if (resto > 0) linhas.push({ chave: `${t.grupo}:sem detalhe`, nome: "sem detalhe", detalhe: null, generico: true, despesas: 0, centavos: resto, parte: parte(resto) });
    return grupoTabela(t, propagandaCentavos, linhas);
  });
}

/** Nota abaixo da tabela de peças, quando as despesas das peças de algum tipo somam mais que as do tipo. */
export const NOTA_DESPESA_DUPLA = "Uma despesa que cita mais de uma peça é contada em cada uma.";

/**
 * Em algum tipo, as despesas das peças somam mais que o total de despesas do tipo (uma despesa que cita "santinhos e
 * adesivos" conta nas duas peças)? Então a tabela de peças precisa da NOTA_DESPESA_DUPLA.
 */
export const temDespesaDupla = (grupos: GrupoTabela[]) =>
  grupos.some((g) => g.linhas.reduce((s, l) => s + l.despesas, 0) > g.despesas);

/**
 * Tabela "Ver como o TSE classificou cada despesa": o mesmo formato, uma linha por categoria do TSE (nome curto; detalhe =
 * a classificação original).
 */
export function tabelaCategorias(a: Extract<Analise, { estado: "com_propaganda" }>, tipos: TipoComposto[]): GrupoTabela[] {
  return tiposPorValor(tipos).map((t) => grupoTabela(t, a.propagandaCentavos, a.categorias.filter((k) => k.grupo === t.grupo).map((k) => ({
    chave: k.origem, nome: k.rotulo, detalhe: k.origem, generico: false, despesas: k.lancamentos, centavos: k.centavos, parte: k.parteDaPropaganda,
  }))));
}

/** Linha final das duas tabelas e a frase logo abaixo delas. */
export interface TotalTabela { despesas: number; centavos: number; parte: string | null; frase: string | null }

/**
 * Linha "Propaganda": despesas e valor de propaganda e, na última coluna, "10,7% do total" (de todas as despesas); abaixo da
 * tabela, "Total de despesas da campanha: R$ 4.165.774,01, em 276 lançamentos.". Sem total de despesas, parte e frase null.
 */
export function totalTabela(a: Extract<Analise, { estado: "com_propaganda" }>): TotalTabela {
  const despesas = a.categorias.reduce((s, k) => s + k.lancamentos, 0);
  const comTotal = a.totalCentavos > 0;
  return {
    despesas, centavos: a.propagandaCentavos,
    parte: comTotal ? `${parteTabela(a.propagandaCentavos / a.totalCentavos)} do total` : null,
    frase: comTotal ? `Total de despesas da campanha: ${reaisCentavos(a.totalCentavos)}, em ${inteiro(a.lancamentos)} ${a.lancamentos === 1 ? "lançamento" : "lançamentos"}.` : null,
  };
}

/** "Materiais impressos"; empate:"Adesivos e carros de som", "Adesivos, carros de som e jingles" (maiúscula só na 1ª). */
export function nomearPredominantes(ks: { rotulo: string }[]): string {
  const n = ks.map((k, i) => (i === 0 ? k.rotulo : k.rotulo.charAt(0).toLowerCase() + k.rotulo.slice(1)));
  return n.length <= 1 ? (n[0] ?? "") : `${n.slice(0, -1).join(", ")} e ${n.at(-1)}`;
}

/** Centavos em reais com centavos ("R$ 1.234,56"), para a tabela: o gráfico usa o formato curto de format.ts. */
export const reaisCentavos = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Parte em %, com uma casa; um valor que existe mas arredonda para zero vira "menos de 0,1%". */
export function parteTexto(p: number): string {
  if (p > 0 && p < 0.0005) return "menos de 0,1%";
  return `${(p * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

// ---------------------------------------------------------------------------------------------------------------------
// O bloco no padrão do resto da plataforma (página inicial e bloco de dinheiro do perfil): a lista de campanhas com a barra
// dividida pelos três tipos, uma manchete em frase com o destaque, os dois números em cor neutra, a comparação com a
// campanha típica tipo a tipo (esta campanha e a típica, lado a lado) e uma linha sobre as peças. A nuvem continua.
// ---------------------------------------------------------------------------------------------------------------------

/** A ordem dos tipos no bloco: a mesma da página inicial (impresso e de rua, internet, rádio, TV e vídeo). */
export const ORDEM_BLOCO = ["propaganda_fisica", "propaganda_digital", "propaganda_audiovisual"];

/** Os pedaços da barra de uma campanha na lista: o valor de cada tipo, em centavos, na ordem do bloco (vazio sem dados). */
export function pedacosPropaganda(p: Propaganda | null): { grupo: string; rotulo: string; centavos: number; classe: string }[] {
  if (!p) return [];
  return ORDEM_BLOCO.map((g) => ({
    grupo: g, rotulo: tipoComum(g).legenda, classe: grupo(g).classe,
    centavos: p.categorias.filter((k) => k.grupo === g).reduce((s, k) => s + Math.max(k.centavos, 0), 0),
  }));
}

/** O tipo depois de "foram": "para a internet", "para material impresso e de rua". */
const PARA_TIPO: Record<string, string> = {
  propaganda_fisica: "para material impresso e de rua", propaganda_digital: "para a internet", propaganda_audiovisual: "para rádio, TV e vídeo",
};
/** Abaixo disso (fração do tipo), as peças não entram na manchete: dizem pouco do tipo. */
const PECAS_COBREM = 0.5;

/** Uma manchete em três pedaços: o começo, o trecho destacado e o resto. */
export interface MancheteCampanha { antes: string; destaque: string; depois: string }

/**
 * A manchete da campanha, em frase: "Na campanha de 2026 a presidente, **R$ 62 de cada R$ 100 da propaganda foram para a
 * internet**, sobretudo anúncios. A campanha típica pôs R$ 38 na internet." O destaque é o tipo que levou mais; com tudo
 * num tipo, "toda a propaganda foi material impresso e de rua". As peças entram quando as específicas do tipo (até duas)
 * cobrem metade dele e o genérico não passa de LIMIAR_GENERICO_FRASE. A típica fecha a frase; com o padrão quase total
 * (os dois com LIMIAR_PADRAO_QUASE_TOTAL ou mais no tipo), "Como a maioria dos candidatos a … em … em …". null sem tipo.
 */
export function mancheteCampanha(c: CampanhaRef, tipos: TipoComposto[], termos: TermoNuvem[], tipicas: TipicasPorTipo = {}): MancheteCampanha | null {
  const lider = tiposPorValor(tipos)[0];
  if (!lider) return null;
  const antes = `Na campanha de ${c.ano} a ${c.cargo.toLowerCase()}, `;
  const destaque = lider.de100 >= 100 ? `toda a propaganda foi ${tipoComum(lider.grupo).frase}`
    : `R$ ${lider.de100} de cada R$ 100 da propaganda foram ${PARA_TIPO[lider.grupo] ?? tipoComum(lider.grupo).em}`;
  let depois = "";
  const doTipo = termos.filter((t) => t.grupo === lider.grupo && t.centavos > 0);
  const totalTipo = doTipo.reduce((s, t) => s + t.centavos, 0);
  const genericoTipo = doTipo.filter((t) => t.generico).reduce((s, t) => s + t.centavos, 0);
  if (totalTipo > 0 && genericoTipo / totalTipo <= LIMIAR_GENERICO_FRASE) {
    const esp = doTipo.filter((t) => !t.generico).sort(porValor((t) => t.termo));
    const escolhidas: TermoNuvem[] = [];
    let acc = 0;
    for (const t of esp.slice(0, 2)) { if (acc >= PECAS_COBREM * totalTipo) break; escolhidas.push(t); acc += t.centavos; }
    // "anúncios na internet" depois de "para a internet" repetiria a palavra
    const nome = (t: TermoNuvem) => (lider.grupo === "propaganda_digital" ? pecaManchete(t.termo).replace(/ na internet$/, "") : pecaManchete(t.termo));
    if (escolhidas.length && acc >= PECAS_COBREM * totalTipo) depois += `, sobretudo ${juntar(escolhidas.map(nome))}`;
  }
  depois += ".";
  const t = tipicas[lider.grupo];
  if (t) {
    depois += quaseTotal(t.mediana, lider.parte) ? ` Como a maioria dos ${quemCompara(c)}.`
      : ` A campanha típica pôs R$ ${Math.round(t.mediana * 100)} ${tipoComum(lider.grupo).em}.`;
  }
  return { antes, destaque, depois };
}

/** Uma linha da comparação: esta campanha e a típica, em reais de cada R$ 100 da propaganda (típica null = sem comparação). */
export interface LinhaComparacao { grupo: string; rotulo: string; classe: string; esta: number; tipica: number | null }

/** As três linhas da comparação, sempre na ordem do bloco e com os três tipos (um tipo sem gasto aparece com zero). */
export function comparacaoPorTipo(tipos: TipoComposto[], tipicas: TipicasPorTipo = {}): LinhaComparacao[] {
  return ORDEM_BLOCO.map((g) => {
    const t = tipicas[g];
    return { grupo: g, rotulo: tipoComum(g).legenda, classe: grupo(g).classe, esta: tipos.find((x) => x.grupo === g)?.de100 ?? 0, tipica: t ? Math.round(t.mediana * 100) : null };
  });
}

/**
 * O título da comparação, como o do bloco de dinheiro: "Comparada às outras 10 campanhas a presidente em 2026" (grupo
 * pequeno sem a própria), "Comparada às 12 campanhas a …" (grupo pequeno com ela) ou "Comparada às campanhas a vereador em
 * Minas Gerais em 2024". Sem típica em nenhum tipo: "Divisão da propaganda".
 */
export function tituloComparacao(tipicas: TipicasPorTipo, c: CampanhaRef): string {
  const t = ORDEM_BLOCO.map((g) => tipicas[g]).find((x) => x);
  if (!t) return "Divisão da propaganda";
  const quem = t.semAPropria ? `às outras ${inteiro(t.campanhas)} campanhas` : t.campanhas < LIMIAR_GRUPO_PEQUENO ? `às ${inteiro(t.campanhas)} campanhas` : "às campanhas";
  return `Comparada ${quem} a ${c.cargo.toLowerCase()}${noEstado(c.uf ?? "BR")} em ${c.ano}`;
}

/** O texto da comparação para leitores de tela: "Impresso e de rua: esta R$ 38, típica R$ 34. …" */
export const descricaoComparacao = (linhas: LinhaComparacao[]) =>
  `De cada R$ 100 da propaganda. ${linhas.map((l) => `${l.rotulo}: esta R$ ${l.esta}${l.tipica === null ? "" : `, típica R$ ${l.tipica}`}`).join(". ")}.`;

/**
 * A linha das peças, abaixo da comparação. Com o genérico acima de LIMIAR_GENERICO_FRASE: "R$ 77 de cada R$ 100 foram
 * declarados sem dizer a peça (como material impresso).". Senão, as três maiores peças específicas: "Maiores peças:
 * anúncios na internet, R$ 62; adesivos, R$ 23; e bandeiras, R$ 9 de cada R$ 100.". null sem peças.
 */
export function linhaPecas(termos: TermoNuvem[], propagandaCentavos: number): string | null {
  if (propagandaCentavos <= 0 || !termos.length) return null;
  const generico = centavosGenericos(termos);
  if (generico / propagandaCentavos > LIMIAR_GENERICO_FRASE) {
    const [g] = deCada100([generico, Math.max(propagandaCentavos - generico, 0)]);
    const qual = termos.filter((t) => t.generico).sort(porValor((t) => t.termo))[0];
    return `R$ ${g} de cada R$ 100 foram declarados sem dizer a peça${qual ? ` (como ${pecaManchete(qual.termo)})` : ""}.`;
  }
  const esp = termos.filter((t) => !t.generico && t.centavos > 0).sort(porValor((t) => t.termo)).slice(0, 3);
  if (!esp.length) return null;
  const itens = esp.map((t) => `${pecaManchete(t.termo)}, R$ ${Math.round((t.centavos / propagandaCentavos) * 100)}`);
  const lista = itens.length === 1 ? itens[0] : `${itens.slice(0, -1).join("; ")}; e ${itens[itens.length - 1]}`;
  return `Maiores peças: ${lista} de cada R$ 100.`;
}
