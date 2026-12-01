import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Nome, Simbolo } from "@/components/Logotipo";
import { Icone } from "@/components/Icone";
import { BotaoBusca } from "@/components/inicio/BotaoBusca";
import { IndiceTeclas } from "@/components/inicio/IndiceTeclas";
import { Abas } from "@/components/inicio/Abas";
import {
  BarrasPares, type ColunaEscada, DoisPaineis, GradeDestino, LinhasCarreira, Escada, BarrasExemplo, BarrasProporcao, LinhasPorte, LegendaFormas, LinhaTempo,
  BarrasFaixas, BarrasPropaganda, InclinacaoPropaganda, PontosVies, TendenciaEstreantes,
} from "@/components/inicio/Graficos";
import { apiGetOpcional, lerAnalise } from "@/lib/api";
import { LIMIAR_GRUPO_PEQUENO } from "@/lib/propaganda";
import { comoObjetos, lerEstatico } from "@/lib/data";
import type { LinhaMunicipio, LinhaParticipacao } from "@/lib/abstencao";
import { ESTADOS_MAPA, MAPA_ALTURA, MAPA_LARGURA } from "@/lib/brasil-uf";
import { CAIXA_UF } from "@/lib/brasil-municipios";
import { CandidatosEleitos } from "@/components/CandidatosEleitos";
import { entradaDoTopo, ligacaoP8 } from "@/lib/financiamento";
import { NOME_UF } from "@/lib/financiamento";
import { caminhoPecas, hrefMapaDinheiro } from "@/lib/dinheiro";
import { ESCOPO, ANOS_ELEICAO, METODOLOGIA, type IdMetodologia } from "@/lib/metodologia";
import { ANOS_LEGISLATIVO, FAIXAS_VIES, semResultado, UFS_PROJETO, type LinhaCadeira, type LinhaSemResultado } from "@/lib/legislativo";
import type { LinhaEleitosEstado, LinhaEleitosInstrucao, LinhaPopulacaoInstrucao } from "@/lib/instrucao";
import { brl, brlCentavos, compacto, inteiro, pct, reais } from "@/lib/format";
import type { LinhaResumo } from "@/lib/territorio";
import {
  cartaoEleitores, contrastePorte, destaqueLegenda, exclusoesPorAno, listaSinalizados, fatiasLegenda, maiorFatia, serieLegendaP5, CARGO_P5, deCada100, eixoAbstencao, paresCrescimento, quaseIgual, seriesPorPorte, degrauDe, escadaPatrimonio, faltando, fmtScore, instrucaoComparada,
  faixasDoCargo, trocaDeFaixas, listaFaixas, cargosNoAno, anosCargosP7, CARGO_FAIXAS_P7, FAIXA_COM_ARTIGO, type LinhaPartidoQ7,
  serieEleitoradoP6, idadeOuLugar, anosIdadeOuLugar, leituraIdadeLugar, emPontos, movimentoVies, type LinhaEleitoradoQ6, type LinhaQuintoQ6, type LinhaEstadoQ6,
  ORDEM_SECOES, preencher, quintosDoAno, contrastePortes, custoPorEstado, custoPorPorte,
  ANO_IMPULSIONAMENTO, CARGO_CONTRASTE_P9, inclinacaoPropaganda, lerPecas, mancheteP9, propagandaDoCargo, ROTULO_PROPAGANDA, segmentosBarra, serieDoCargo,
  textosSerieP9, tipicaDoCargo, TIPOS_PROPAGANDA, type LinhaTipicaPropaganda, type TipoPropaganda,
  estreantesPorAno, resumoAbstencao, sempreCaindo, serieAbstencaoSeis, sucessoPorFaixa, TECLAS, ultimoAnoCompleto,
  vitoriasPorPosicao,
  type CustoPorte, type IdSecao, type LinhaCusto, type LinhaDecil, type LinhaPosicao,
  destinoDoMandato, recordeReeleicao, exclusoesDoCiclo, extremosCarreira, listaCargos, camarasXPopulacao, vezes, CARGOS_P10,
  type GrupoDestino, type LinhaDestinoQ10, type LinhaExclusaoQ10, type LinhaVitoriasQ10, type LinhaExtremoQ10, type LinhaExtremoAnoQ10,
  type LinhaEleitoresAdultos, type LinhaExclusaoLeg, type LinhaPartidoLeg, type LinhaSerieLeg, type LinhaExemploEleitores, type LinhaPorte, type LinhaPropaganda, type LinhaSucessoQ8, type Trecho,
} from "@/lib/inicio";
import "./inicio.css";

export const dynamic = "force-dynamic";

const ROTULO_SECAO: Record<IdSecao, string> = {
  ...Object.fromEntries(TECLAS.map((t) => [t.id, t.curto])) as Record<Exclude<IdSecao, "plenario">, string>,
  plenario: "Plenário",
};
const TECLA: Record<IdSecao, string> = { ...Object.fromEntries(TECLAS.map((t) => [t.id, t.tecla])) as Record<Exclude<IdSecao, "plenario">, string>, plenario: "L" };
/** A metodologia de cada seção: de lá vêm a manchete, a frase de contexto e o "Como calculamos" da /sobre. */
const METODO: Record<IdSecao, IdMetodologia> = {
  p1: "p1", p2: "p2", p3: "p3", p4: "p4", p5: "p5", p6: "p6", p7: "p7", p8: "p8", p9: "p9", p10: "p10", plenario: "legislativo",
};

const css = (o: Record<string, string | number>) => o as CSSProperties;
const pct1 = (v: number) => pct(v, 1);
const pct0 = (v: number) => pct(v, 0);
const lista = (xs: string[]) => new Intl.ListFormat("pt-BR").format(xs);
const porEleitor = (v: number) => (v < 10 ? brlCentavos(v) : brl(v));   // R$ 4,65 ou R$ 33
const nomes = (ufs: string[]) => lista(ufs.map((u) => NOME_UF[u] ?? u));

/** A manchete de um recorte, com os mesmos números que o gráfico recebe (o modelo mora em metodologia.ts). */
const manchete = (id: IdSecao, chave: string, valores: Record<string, string | number | null | undefined>) =>
  preencher(METODOLOGIA[METODO[id]].manchete?.[chave] ?? "", valores);

/** Um texto preenchido de metodologia.ts, com o **destaque** em negrito. */
function Trechos({ t }: { t: Trecho[] | null }) {
  return <>{t?.map((x, i) => (x.destaque ? <strong key={i}>{x.texto}</strong> : <span key={i}>{x.texto}</span>))}</>;
}

/** Um recorte de uma seção: a manchete, o gráfico e o link para a análise no mesmo recorte. */
interface Recorte {
  rotulo: string;
  manchete: Trecho[] | null;
  grafico: ReactNode;
  acao: { rotulo: string; href: string };
  /** só quando a seção ficaria enganosa sem a ressalva (um estado sem dado no ano, por exemplo) */
  ressalva?: string;
  /** um bloco depois do link, que não é o gráfico (o cartão de caso curioso da P3, a segunda faixa da P5) */
  extra?: ReactNode;
  /** a frase de contexto preenchida com números (no lugar do texto fixo de metodologia.ts) */
  contexto?: ReactNode;
  /** uma nota curta sob o contexto (ex.: um estado fora da conta) */
  nota?: ReactNode;
}

/**
 * Uma seção-vitrine: a pergunta, a manchete com o número em destaque e o selo da fonte, o gráfico, no máximo uma frase de
 * contexto e o link para a análise completa. Com mais de um recorte, um único controle (cargo ou ano) troca os quatro juntos.
 */
function Secao({ id, titulo, fonte, variante = "secao--esq", recortes, controle, acao }: {
  id: IdSecao; titulo: string; fonte: string; variante?: string; recortes: (Recorte | null | false | undefined)[];
  /** o controle único da seção; sem ele (ou com um recorte só), a seção não tem controle */
  controle?: { legenda: string; variante?: "pilulas" | "regua"; inicial?: number };
  /** o link quando a API não respondeu */
  acao: { rotulo: string; href: string };
}) {
  const validos = recortes.filter((r): r is Recorte => !!r && !!r.manchete);
  const contexto = METODOLOGIA[METODO[id]].contexto;
  const vitrine = (r: Recorte) => (
    <>
      <p className="ini-resposta vt-manchete" data-revelar="">
        {r.manchete?.map((t, i) => (t.destaque ? <strong key={i}>{t.texto}</strong> : <span key={i}>{t.texto}</span>))}
        {" "}<span className="etiqueta-fonte">{fonte}</span>
      </p>
      <div className="vt-grafico" data-revelar="">{r.grafico}</div>
      <div className="vt-pe" data-revelar="">
        {(r.contexto ?? contexto) && <p className="vt-contexto">{r.contexto ?? contexto}</p>}
        {r.nota && <p className="vt-nota">{r.nota}</p>}
        {r.ressalva && (
          <details className="vt-calculo">
            <summary>Como calculamos</summary>
            <p>{r.ressalva} <Link href="/sobre">Ver a metodologia</Link></p>
          </details>
        )}
        <Link className="secao-acao" href={r.acao.href}>{r.acao.rotulo}<Icone nome="seta" /></Link>
      </div>
      {r.extra && <div className="vt-extra" data-revelar="">{r.extra}</div>}
    </>
  );
  return (
    <section id={id} className={`secao ${variante}`} aria-labelledby={`h-${id}`}>
      <h2 id={`h-${id}`} data-revelar=""><span className="tecla-cap" aria-hidden="true">{TECLA[id]}</span>{titulo}</h2>
      {validos.length === 0 ? (
        <div className="vt-pe">
          <p className="secao-aviso">A API de dados não respondeu agora, então esta resposta não pôde ser calculada. A tela completa abre normalmente quando ela voltar.</p>
          <Link className="secao-acao" href={acao.href}>{acao.rotulo}<Icone nome="seta" /></Link>
        </div>
      ) : validos.length === 1 || !controle ? (
        vitrine(validos[0])
      ) : (
        <Abas
          grade nome={`r-${id}`} legenda={controle.legenda} variante={controle.variante ?? "pilulas"}
          inicial={Math.min(controle.inicial ?? 0, validos.length - 1)}
          itens={validos.map((r) => ({ rotulo: r.rotulo, conteudo: vitrine(r) }))}
        />
      )}
    </section>
  );
}

export default async function Inicio() {
  const [dados, q1, q2, q8, q9, q5, leg, q10, q4, q6, q7, mun, q3] = await Promise.all([
    lerEstatico("mapa"),
    lerAnalise("q1", ["custo"]),
    lerAnalise("q2", ["pat_decis", "pat_posicoes"]),
    lerAnalise("q8", ["sucesso"]),
    lerAnalise("q9", ["geral", "referencia"]),
    lerAnalise("q5_legenda", ["serie", "partidos", "exclusoes"]),
    lerAnalise("legislativo", ["cadeiras", "sem_resultado"]),
    lerAnalise("q10_carreira", ["destino", "exclusoes", "vitorias", "extremos", "extremos_anos"]),
    lerAnalise("q4", ["eleitos", "eleitos_estado", "populacao"]),
    lerAnalise("q6_idade_vies", ["eleitorado", "quintos", "estados"]),
    lerAnalise("q7_vies", ["partidos"]),
    lerAnalise("municipios", ["resumo"]),   // P1: o custo de prefeito e vereador por porte da cidade
    lerAnalise("q3_abstencao_porte", ["porte", "eleitores", "exemplo"]),
  ]);

  // ---------- abertura e P3: abstenção (mapa.json) ----------
  const municipios = comoObjetos<LinhaMunicipio>(dados?.municipios);
  const participacao = comoObjetos<LinhaParticipacao>(dados?.participacao);
  const serieAbst = serieAbstencaoSeis(participacao);
  const abst = resumoAbstencao(serieAbst);
  const relevo = abst ? quintosDoAno(participacao, municipios, abst.ultimo.ano) : [];

  // ---------- P3: a abstenção pelo porte da cidade, 2018 a 2026, sem controle, e o cartão do descompasso ----------
  const seriesP3 = seriesPorPorte(comoObjetos<LinhaPorte>(q3?.porte));
  const contrasteP3 = contrastePorte(seriesP3);
  const eixoP3 = eixoAbstencao(seriesP3.flatMap((s) => s.pontos.map((p) => p.valor)));
  const anosP3 = seriesP3.flatMap((s) => s.pontos.map((p) => p.ano));
  const ultimoP3 = anosP3.length ? Math.max(...anosP3) : null;
  const cartaoP3 = cartaoEleitores(comoObjetos<LinhaEleitoresAdultos>(q3?.eleitores), comoObjetos<LinhaExemploEleitores>(q3?.exemplo)[0]);
  const textoCartao = (chave: string, valores: Record<string, string | number | null | undefined>) =>
    preencher(METODOLOGIA.p3.cartao?.[chave] ?? "", valores);
  const recP3: Recorte | null = contrasteP3 && eixoP3 ? {
    rotulo: "Porte",
    manchete: manchete("p3", contrasteP3.repete ? "padrao" : "sem-padrao", {
      pm: deCada100(contrasteP3.pequena.municipal.valor), pg: deCada100(contrasteP3.pequena.geral.valor),
      gm: deCada100(contrasteP3.grande.municipal.valor), gg: deCada100(contrasteP3.grande.geral.valor),
      anoM: contrasteP3.pequena.municipal.ano, anoG: contrasteP3.pequena.geral.ano, desde: contrasteP3.desde,
    }),
    grafico: (
      <figure className="grafico">
        <LinhasPorte
            series={seriesP3} eixo={eixoP3} formato={pct1}
            descricao={`Abstenção no 1º turno por porte da cidade (eleitores aptos em 2022), média simples das cidades de cada porte, nos seis estados. ${seriesP3.map((s) => `${s.rotulo}, ${s.municipios} cidades: ${s.pontos.map((p) => `${p.ano} (${p.municipal ? "municipal" : "geral"}) ${pct1(p.valor)}`).join(", ")}`).join(". ")}.`}
        />
      </figure>
    ),
    extra: cartaoP3 && (
          <aside className="caso" aria-labelledby="h-caso-p3">
            <h3 id="h-caso-p3"><Trechos t={textoCartao("titulo", { n: cartaoP3.deCada100, ano: cartaoP3.ano })} /></h3>
            {cartaoP3.gerais.length > 0 && (
              <p>
                <Trechos t={textoCartao("crescimento", { pares: paresCrescimento(cartaoP3.gerais) })} />
                {cartaoP3.municipal && <>{" "}<Trechos t={textoCartao(quaseIgual(cartaoP3.municipal.perderam, cartaoP3.municipal.cresceram) ? "municipal-some" : "municipal-cai", {
                  ano: cartaoP3.municipal.ano, perderam: deCada100(cartaoP3.municipal.perderam), cresceram: deCada100(cartaoP3.municipal.cresceram),
                })} /></>}
              </p>
            )}
            {cartaoP3.exemplo && (
              <>
                <p><Trechos t={textoCartao("exemplo", { ...cartaoP3.exemplo, vezes: cartaoP3.exemplo.razao.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) })} /></p>
                <BarrasExemplo
                  itens={[
                    { chave: "eleitores", valor: cartaoP3.exemplo.aptos, texto: <><b>{inteiro(cartaoP3.exemplo.aptos)}</b> eleitores em {cartaoP3.exemplo.ano}</> },
                    { chave: "adultos", valor: cartaoP3.exemplo.adultos, texto: <><b>{inteiro(cartaoP3.exemplo.adultos)}</b> adultos (18 anos ou mais) no Censo 2022</> },
                  ]}
                  descricao={`${cartaoP3.exemplo.nome} (${cartaoP3.exemplo.uf}): ${inteiro(cartaoP3.exemplo.aptos)} eleitores em ${cartaoP3.exemplo.ano} e ${inteiro(cartaoP3.exemplo.adultos)} adultos no Censo 2022.`}
                />
              </>
            )}
            <p className="caso-ressalva">{METODOLOGIA.p3.cartao?.ressalva}</p>
          </aside>
    ),
    acao: { rotulo: "Ver cada município no mapa", href: ultimoP3 ? `/mapa?ano=${ultimoP3}` : "/mapa" },
  } : null;

  // ---------- P1: custo da cadeira (um controle: o cargo; cada um no último ano com os seis estados) ----------
  const custo = comoObjetos<LinhaCusto>(q1?.custo);
  const resumoMun = comoObjetos<LinhaResumo>(mun?.resumo);
  const anoMun = ultimoAnoCompleto(resumoMun, UFS_PROJETO);
  const anoDep = ultimoAnoCompleto(custo, UFS_PROJETO, "Deputado federal");
  const portes = (cargo: "Prefeito" | "Vereador") => (anoMun !== null ? custoPorPorte(resumoMun, anoMun, cargo) : []);
  const estadosDep = anoDep !== null ? custoPorEstado(custo, participacao, municipios, anoDep, "Deputado federal") : [];
  const graficoPortes = (cargo: string, ano: number, faixas: CustoPorte[]) => (
    <figure className="grafico">
      <DoisPaineis
        titulos={["Gasto por vaga", "Gasto por eleitor"]}
        linhas={faixas.map((f) => ({
          chave: f.chave, rotulo: f.rotulo.replace(" eleitores", ""), sub: `${inteiro(f.cidades)} cidades`,
          a: f.porVaga, aTexto: reais(f.porVaga), b: f.porEleitor, bTexto: porEleitor(f.porEleitor), faixa: [f.p10, f.p90],
        }))}
        descricao={`${cargo}, ${ano}, cidades agrupadas pelo eleitorado. ${faixas.map((f) => `${f.rotulo}: ${reais(f.porVaga)} por vaga e ${porEleitor(f.porEleitor)} por eleitor`).join("; ")}.`}
      />
      <p className="dp-nota"><span className="dp-n-marca">cidade típica do grupo</span><span className="dp-n-faixa">onde fica a maioria das cidades</span></p>
    </figure>
  );
  const recPref = (() => {
    const f = portes("Prefeito"), c = contrastePortes(f);
    if (anoMun === null || !c) return null;
    return {
      rotulo: `Prefeito ${anoMun}`,
      manchete: manchete("p1", "prefeito", { ano: anoMun, maior: c.maior.rotulo, menor: c.menor.rotulo, vezes: Math.round(c.vezesVaga), vagaMaior: reais(c.maior.porVaga), vagaMenor: reais(c.menor.porVaga) }),
      grafico: graficoPortes("Prefeito", anoMun, f),
      acao: { rotulo: "Ver o custo no mapa", href: hrefMapaDinheiro({ ano: anoMun, cargo: "Prefeito" }) },
    };
  })();
  const recVer = (() => {
    const f = portes("Vereador"), c = contrastePortes(f);
    if (anoMun === null || !c) return null;
    return {
      rotulo: `Vereador ${anoMun}`,
      manchete: manchete("p1", "vereador", { ano: anoMun, maior: c.maior.rotulo, menor: c.menor.rotulo, eleitorMaior: porEleitor(c.maior.porEleitor), eleitorMenor: porEleitor(c.menor.porEleitor) }),
      grafico: graficoPortes("Vereador", anoMun, f),
      acao: { rotulo: "Ver o custo no mapa", href: hrefMapaDinheiro({ ano: anoMun, cargo: "Vereador" }) },
    };
  })();
  const recDep = (() => {
    if (anoDep === null || estadosDep.length < 2) return null;
    const min = estadosDep.reduce((m, e) => (e.porEleitor < m.porEleitor ? e : m)), max = estadosDep.reduce((m, e) => (e.porEleitor > m.porEleitor ? e : m));
    return {
      rotulo: `Deputado federal ${anoDep}`,
      manchete: manchete("p1", "deputado", { ano: anoDep, eleitorMin: porEleitor(min.porEleitor), ufMin: NOME_UF[min.uf] ?? min.uf, eleitorMax: porEleitor(max.porEleitor), ufMax: NOME_UF[max.uf] ?? max.uf }),
      grafico: (
        <figure className="grafico">
          <DoisPaineis
            titulos={["Gasto por vaga", "Gasto por eleitor"]}
            linhas={estadosDep.map((e) => ({ chave: e.uf, rotulo: NOME_UF[e.uf] ?? e.uf, a: e.porVaga, aTexto: reais(e.porVaga), b: e.porEleitor, bTexto: porEleitor(e.porEleitor) }))}
            descricao={`Deputado federal, ${anoDep}, por estado: ${estadosDep.map((e) => `${NOME_UF[e.uf] ?? e.uf}, ${reais(e.porVaga)} por vaga e ${porEleitor(e.porEleitor)} por eleitor`).join("; ")}.`}
          />
        </figure>
      ),
      acao: { rotulo: "Ver o custo no mapa", href: hrefMapaDinheiro({ ano: anoDep, cargo: "Deputado federal" }) },
    };
  })();

  // ---------- P2: patrimônio (um controle: o cargo; cada um no último ano com os seis estados) ----------
  // cargos com muitas vagas: dez grupos de patrimônio dentro de cada disputa; prefeito (um eleito): a posição na disputa
  const decis = comoObjetos<LinhaDecil>(q2?.pat_decis);
  const posicoes = comoObjetos<LinhaPosicao>(q2?.pat_posicoes);
  const recsPat = (["Deputado federal", "Deputado estadual", "Vereador", "Prefeito"] as const).map((cargo) => {
    const m = cargo === "Prefeito";
    const ano = ultimoAnoCompleto(m ? posicoes : decis, UFS_PROJETO, cargo);
    if (ano === null) return null;
    const todos = m ? vitoriasPorPosicao(posicoes, ano, cargo) : escadaPatrimonio(decis, ano, cargo);
    const sem = m ? vitoriasPorPosicao(posicoes, ano, cargo, true) : escadaPatrimonio(decis, ano, cargo, true);
    if (todos.degraus.length !== (m ? 4 : 10)) return null;
    const ordem = m ? [4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const rotulo = (n: number) => (m ? ({ 4: "4º ou abaixo", 3: "3º", 2: "2º", 1: "o mais rico" } as Record<number, string>)[n] : `${n}º`);
    const recorteTxt = m ? "só disputas sem prefeito tentando a reeleição" : "sem quem já tinha o cargo";
    const colunas: ColunaEscada[] = [
      ...ordem.flatMap((n) => {
        const d = degrauDe(todos.degraus, n);
        return d ? [{ chave: String(n), rotulo: rotulo(n), taxa: d.taxa, recorte: degrauDe(sem.degraus, n)?.taxa ?? null, ponta: n === ordem[0] ? "base" as const : n === ordem[ordem.length - 1] ? "topo" as const : undefined }] : [];
      }),
      ...(todos.semBens ? [{ chave: "0", rotulo: "sem bens", taxa: todos.semBens.taxa, recorte: sem.semBens?.taxa ?? null, aParte: true }] : []),
    ];
    const topo = degrauDe(todos.degraus, m ? 1 : 10), base = degrauDe(todos.degraus, m ? 4 : 1);
    return {
      rotulo: cargo,
      manchete: manchete("p2", m ? "prefeito" : "decimos", { cargo: cargo.toLowerCase(), ano, topo: topo && deCada100(topo.taxa), base: base && deCada100(base.taxa) }),
      grafico: (
        <figure className="grafico">
          <figcaption className="pat-titulo">{m ? `Vitórias em cada 100 candidatos a prefeito em ${ano}, pela posição no patrimônio entre os rivais` : `Eleitos em cada 100 candidatos a ${cargo.toLowerCase()} em ${ano}, por grupo de patrimônio`}</figcaption>
          <Escada colunas={colunas} eixo={["declarou menos bens", "declarou mais bens"]} marca={recorteTxt}
            descricao={`${cargo}, ${ano}: ${m ? "vitórias" : "eleitos"} em cada 100 candidatos. ${colunas.map((k) => `${k.rotulo}: ${deCada100(k.taxa)}${k.recorte != null ? ` (${recorteTxt}: ${deCada100(k.recorte)})` : ""}`).join("; ")}.`} />
        </figure>
      ),
      acao: { rotulo: "Ver o patrimônio no mapa", href: hrefMapaDinheiro({ ano, cargo, pintar: "voto" }) },
    };
  });

  // ---------- P8: dinheiro público (um controle: a eleição; começa na mais nova com os seis estados) ----------
  const sucesso = comoObjetos<LinhaSucessoQ8>(q8?.sucesso);
  const depFed = sucesso.filter((l) => l.cargo === "Deputado federal");
  const anosSuc = [...new Set(depFed.map((l) => l.ano))].sort((a, b) => a - b)
    .filter((ano) => sucessoPorFaixa(sucesso, ano, "Deputado federal").some((f) => f.faixa === 4));
  const anoSucCompleto = ultimoAnoCompleto(depFed, UFS_PROJETO);
  const recsPublico = anosSuc.map((ano) => {
    const faixas = sucessoPorFaixa(sucesso, ano, "Deputado federal");
    const lig = ligacaoP8(faixas);
    if (!lig) return null;
    const sem = faltando(UFS_PROJETO, depFed.filter((l) => l.ano === ano).map((l) => ({ uf: l.uf ?? "" })));
    return {
      rotulo: String(ano),
      // os 25% que mais receberam (entre quem recebeu) como parte de todos os candidatos, e quantos dos eleitos vieram deles
      manchete: manchete("p8", "padrao", { ano, parte: Math.round((lig.candidatosTopo / lig.candidatos) * 100), topo: lig.eleitosTopo, eleitos: lig.eleitos }),
      grafico: (
        <CandidatosEleitos
          l={lig} entrada={entradaDoTopo(sucesso, { ano, cargo: "Deputado federal" })}
          regua={METODOLOGIA.p8.cartao?.regua}
          descricao={`Deputado federal, ${ano}, ${sem.length ? `${UFS_PROJETO.length - sem.length} estados` : "seis estados"}: dos ${inteiro(lig.candidatos)} candidatos, ${inteiro(lig.candidatosTopo)} estavam entre os 25% que mais receberam dinheiro público; dos ${inteiro(lig.eleitos)} eleitos, ${inteiro(lig.eleitosTopo)}. ${lig.nota}.`}
        />
      ),
      acao: { rotulo: "Ver o dinheiro público no mapa", href: hrefMapaDinheiro({ ano, cargo: "Deputado federal", pintar: "publico" }) },
      ressalva: sem.length ? `Sem prestação de contas de ${ano} na base: ${nomes(sem)}. A conta usa os outros ${UFS_PROJETO.length - sem.length} estados.` : undefined,
    };
  });

  // ---------- P9: propaganda (sem controle: os quatro cargos lado a lado, cada um no último ano com os seis estados) ----------
  // A manchete compara os cargos pelas peças (/api/dinheiro/pecas, as mesmas do mapa); sem elas, pelos tipos. A segunda
  // faixa segue o cargo de contraste (presidente) eleição a eleição, com a campanha típica (tabela referencia) ao lado.
  const geral = comoObjetos<LinhaPropaganda>(q9?.geral);
  const propCargos = (["Vereador", "Prefeito", "Deputado federal", CARGO_CONTRASTE_P9] as const).flatMap((cargo) => {
    const ano = ultimoAnoCompleto(geral, UFS_PROJETO, cargo);
    const p = ano !== null ? propagandaDoCargo(geral, ano, cargo) : null;
    return p ? [p] : [];
  });
  const pecasP9 = await Promise.all(propCargos.map((p) => apiGetOpcional<unknown>(caminhoPecas({ ano: p.ano, cargo: p.cargo }, "todos")).then(lerPecas)));
  const mancheteProp = mancheteP9(propCargos.map((prop, i) => ({ prop, pecas: pecasP9[i] })));
  const serieProp = serieDoCargo(geral, CARGO_CONTRASTE_P9);
  const inclinacaoProp = inclinacaoPropaganda(serieProp);
  const textosSerie = textosSerieP9(serieProp, tipicaDoCargo(comoObjetos<LinhaTipicaPropaganda>(q9?.referencia), CARGO_CONTRASTE_P9));
  const textoP9 = (chave: string, valores: Record<string, string | number | null | undefined> = {}) => preencher(METODOLOGIA.p9.cartao?.[chave] ?? "", valores);
  const nomeTipo = (t: TipoPropaganda) => ROTULO_PROPAGANDA[t].charAt(0).toLowerCase() + ROTULO_PROPAGANDA[t].slice(1);
  const recProp: Recorte | null = mancheteProp && propCargos.length > 0 ? {
    rotulo: "Cargos",
    manchete: manchete("p9", mancheteProp.chave, mancheteProp.valores),
    grafico: (
      <figure className="grafico">
        <BarrasPropaganda
          cabeca="De cada R$ 100 gastos com propaganda" colunaParte="Propaganda no gasto total"
          linhas={propCargos.map((p) => ({
            chave: p.cargo, cargo: p.cargo, ano: p.ano, segmentos: segmentosBarra(p.de100), parte: pct(p.parteDoGasto, 0),
            nota: p.campanhas !== null && p.campanhas < LIMIAR_GRUPO_PEQUENO ? `${p.campanhas} campanhas` : undefined,
          }))}
          descricao={`De cada R$ 100 gastos com propaganda: ${propCargos.map((p) => `${p.cargo} ${p.ano}, ${TIPOS_PROPAGANDA.map((t) => `R$ ${p.de100[t]} ${nomeTipo(t)}`).join(", ")}; a propaganda foi ${pct(p.parteDoGasto, 0)} do gasto total`).join(". ")}.`}
        />
      </figure>
    ),
    acao: { rotulo: "Ver a propaganda no mapa", href: "/mapa?ver=dinheiro&pintar=propaganda#mapa" },
    extra: inclinacaoProp && textosSerie ? (
      <div className="faixa faixa--inteira">
        <section aria-labelledby="h-serie-p9" className="cargos-ano p9-serie">
          <figure className="grafico">
            <figcaption><Trechos t={textoP9("cabeca", { cargo: CARGO_CONTRASTE_P9 })} /></figcaption>
            <InclinacaoPropaganda
              dados={inclinacaoProp}
              cruzamento={inclinacaoProp.cruzamento && (textoP9("cruzamento", { de: inclinacaoProp.cruzamento.de, ate: inclinacaoProp.cruzamento.ate })?.map((t) => t.texto).join("") ?? null)}
              descricao={`${CARGO_CONTRASTE_P9}, de cada R$ 100 gastos com propaganda, por eleição: ${TIPOS_PROPAGANDA.map((t) => `${nomeTipo(t)}, ${serieProp.map((s) => `R$ ${s.de100[t]} em ${s.ano}`).join(", ")}`).join("; ")}.`}
            />
          </figure>
          <div className="cargos-texto">
            <h3 id="h-serie-p9"><Trechos t={textoP9(textosSerie.chave, textosSerie.valores)} /></h3>
            {textosSerie.tipica && <p className="vt-contexto"><Trechos t={textoP9("tipica", textosSerie.tipica)} /></p>}
            {textosSerie.impulsionamento && <p className="vt-nota"><Trechos t={textoP9("impulsionamento", { ano: ANO_IMPULSIONAMENTO })} /></p>}
          </div>
        </section>
      </div>
    ) : undefined,
  } : null;

  // ---------- P5: quem vota só no partido (q5_legenda): deputado federal em tudo; a linha do tempo junta o vereador ----------
  const serieP5 = serieLegendaP5(comoObjetos<LinhaSerieLeg>(q5?.serie));
  const partidosP5 = comoObjetos<LinhaPartidoLeg>(q5?.partidos);
  const anosP5 = [...new Set(partidosP5.filter((l) => l.cargo === CARGO_P5).map((l) => l.ano))].sort((a, b) => a - b);
  const ultimoP5 = anosP5.at(-1);
  const barrasP5 = anosP5.flatMap((ano) => { const b = fatiasLegenda(partidosP5, ano, 5); return b ? [{ ano, ...b }] : []; });
  const escalaP5 = maiorFatia(barrasP5);
  const destaqueP5 = destaqueLegenda(partidosP5);
  const exclusoesP5 = exclusoesPorAno(comoObjetos<LinhaExclusaoLeg>(q5?.exclusoes), NOME_UF);
  const dep0 = serieP5.deputados[0], depN = serieP5.deputados.at(-1);
  const textoP5 = (chave: string, valores: Record<string, string | number | null | undefined> = {}) => preencher(METODOLOGIA.p5.cartao?.[chave] ?? "", valores);
  const recP5: Recorte | null = dep0 && depN && ultimoP5 !== undefined ? {
    rotulo: "Legenda",
    manchete: manchete("p5", "padrao", { depois: deCada100(depN.valor), ano: depN.ano, antes: deCada100(dep0.valor), anoAntes: dep0.ano }),
    nota: exclusoesP5.length > 0 ? <>{exclusoesP5.map((e) => <Trechos key={e.ano} t={textoP5("exclusao", { lista: e.lista, ano: e.ano })} />)}</> : undefined,
    grafico: (
      <figure className="grafico grafico--compacto">
        <LinhaTempo
          rotulosFim todosValores largura={640} altura={250} formato={pct1} piso={0}
          teto={Math.ceil(Math.max(...[...serieP5.deputados, ...serieP5.vereadores].map((p) => p.valor)) * 1.35 * 100) / 100}
          series={[
            { chave: "leg-dep", rotulo: "Dep. federal", pontos: serieP5.deputados, rotuloAbaixo: true },
            { chave: "leg-ver", rotulo: "Vereador", pontos: serieP5.vereadores },
          ].filter((s) => s.pontos.length > 0)}
          descricao={`Parte dos votos dada só à legenda, nos seis estados: deputado federal ${serieP5.deputados.map((p) => `${p.ano}, ${pct1(p.valor)}`).join("; ")}; vereador ${serieP5.vereadores.map((p) => `${p.ano}, ${pct1(p.valor)}`).join("; ")}.`}
        />
        <figcaption><LegendaFormas /></figcaption>
      </figure>
    ),
    extra: (
      <div className="faixa">
        <section aria-labelledby="h-barras-p5">
          <h3 id="h-barras-p5"><Trechos t={textoP5("barras")} /></h3>
          {barrasP5.length > 0 && (
            <Abas
              nome="anos-p5" legenda="Eleição" inicial={barrasP5.length - 1}
              itens={barrasP5.map((b) => {
                const sinalizados = listaSinalizados(b.itens);
                return {
                  rotulo: String(b.ano),
                  conteudo: (
                    <>
                      <BarrasProporcao
                        escala={escalaP5}
                        itens={b.itens.map((x) => ({ partido: x.partido, proporcao: x.fatia, valor: pct1(x.fatia), volume: `${compacto(x.legenda)} votos · ${pct1(x.proporcao)} do partido`, sinal: x.ufs.length > 0 }))}
                        descricao={`Fatia de cada partido no total de votos de legenda, deputado federal ${b.ano}, os cinco maiores (juntos, ${pct1(b.soma)}): ${b.itens.map((x) => `${x.partido}, ${pct1(x.fatia)} do total, ${inteiro(x.legenda)} votos de legenda, ${pct1(x.proporcao)} dos votos do partido${x.ufs.length ? ", sinalizado" : ""}`).join("; ")}.`}
                      />
                      <p className="bl-nota">
                        <Trechos t={textoP5("soma", { soma: deCada100(b.soma) })} />
                        {sinalizados && <>{" * "}<Trechos t={textoP5("sinalizados", { lista: sinalizados })} /></>}
                      </p>
                    </>
                  ),
                };
              })}
            />
          )}
        </section>
        {destaqueP5 && (
          <aside className="caso" aria-labelledby="h-caso-p5">
            <h3 id="h-caso-p5"><Trechos t={textoP5("destaque", { partido: destaqueP5.partido, anoRef: destaqueP5.ref.ano, p: deCada100(destaqueP5.ref.proporcao), anoDepois: destaqueP5.depois.ano, q: deCada100(destaqueP5.depois.proporcao) })} /></h3>
            <figure className="grafico">
              <LinhaTempo
                todosValores largura={300} altura={150} formato={pct1} piso={0}
                teto={Math.ceil(Math.max(...destaqueP5.serie.map((p) => p.proporcao)) * 1.4 * 100) / 100}
                series={[{ chave: "leg-destaque", rotulo: destaqueP5.partido, pontos: destaqueP5.serie.map((p) => ({ ano: p.ano, valor: p.proporcao })) }]}
                descricao={`Parte dos votos do ${destaqueP5.partido} dada só à legenda, deputado federal: ${destaqueP5.serie.map((p) => `${p.ano}, ${pct1(p.proporcao)}`).join("; ")}.`}
              />
            </figure>
          </aside>
        )}
      </div>
    ),
    acao: { rotulo: "Ver o voto de legenda no mapa", href: "/mapa?ver=legenda#mapa" },
  } : null;

  // ---------- Plenário: os estreantes ao longo das eleições ----------
  const cadeiras = comoObjetos<LinhaCadeira>(leg?.cadeiras);
  const semRes = comoObjetos<LinhaSemResultado>(leg?.sem_resultado);
  const estCamara = estreantesPorAno(cadeiras, "camara"), estAssembleia = estreantesPorAno(cadeiras, "assembleia");
  const est0 = estCamara[0], estN = estCamara[estCamara.length - 1];
  const faltamPlen = estN && ANOS_LEGISLATIVO.includes(estN.ano) ? semResultado(semRes, estN.ano, { casa: "camara" }) : [];

  // ---------- P10: o que acontece depois de um mandato (q10_carreira), por cargo, e o cartão dos extremos ----------
  const destinosQ10 = comoObjetos<LinhaDestinoQ10>(q10?.destino);
  const exclQ10 = comoObjetos<LinhaExclusaoQ10>(q10?.exclusoes);
  const vitQ10 = comoObjetos<LinhaVitoriasQ10>(q10?.vitorias)[0];
  const extQ10 = vitQ10 ? extremosCarreira(comoObjetos<LinhaExtremoQ10>(q10?.extremos), comoObjetos<LinhaExtremoAnoQ10>(q10?.extremos_anos), vitQ10.de, vitQ10.ate_ano) : null;
  const textoP10 = (chave: string, valores: Record<string, string | number | null | undefined> = {}) => preencher(METODOLOGIA.p10.cartao?.[chave] ?? "", valores);
  const semVit = extQ10?.semVitoria ?? [], recorde = extQ10?.recorde[0];
  const cartaoP10 = vitQ10 && vitQ10.pessoas > 0 && (
    <aside className="caso" aria-labelledby="h-caso-p10">
      <h3 id="h-caso-p10"><Trechos t={textoP10("vitorias", { ate: vitQ10.ate, umaVez: deCada100(vitQ10.uma_vez / vitQ10.pessoas), fim: vitQ10.ate_ano })} /></h3>
      {semVit.length > 0 && (
        <>
          <h4><Trechos t={textoP10(semVit.length === 1 ? "sem-vitoria-um" : semVit[0].disputas < vitQ10.eleicoes ? "sem-vitoria-parcial" : "sem-vitoria", {
            n: semVit.length, disputas: semVit[0].disputas, eleicoes: vitQ10.eleicoes, de: vitQ10.de, ate: vitQ10.ate_ano,
          })} /></h4>
          <LinhasCarreira pessoas={semVit} legenda={false} />
        </>
      )}
      {recorde && (
        <>
          <h4><Trechos t={textoP10("recorde", { nome: recorde.nome, uf: recorde.uf, mandatos: recorde.mandatos, disputas: recorde.disputas, cargos: listaCargos(recorde.cargos) })} /></h4>
          <LinhasCarreira pessoas={extQ10!.recorde} />
        </>
      )}
      <p className="caso-ressalva">{METODOLOGIA.p10.cartao?.ressalva}</p>
    </aside>
  );
  const recsP10: (Recorte | null)[] = CARGOS_P10.map(({ cargo, plural }) => {
    const d = destinoDoMandato(destinosQ10, cargo);
    if (!d) return null;
    const g = (k: GrupoDestino) => d.grupos.find((x) => x.grupo === k)?.de100 ?? 0;
    const ult = d.tentaram.at(-1);
    const rec = recordeReeleicao(d.tentaram);
    const menor = d.tentaram.slice(0, -1).reduce<(typeof d.tentaram)[number] | null>((m, x) => (!m || x.taxa < m.taxa ? x : m), null);
    const fora = exclusoesDoCiclo(exclQ10, cargo, d.ano);
    return {
      rotulo: cargo,
      manchete: manchete("p10", g("limite") > 0 ? "limite" : "padrao", {
        quem: plural, ano: d.ano, seguinte: d.seguinte, reeleitos: g("reeleito"), perderam: g("perdeu"), fora: g("fora"), limite: g("limite"),
      }),
      grafico: (
        <figure className="grafico">
          <GradeDestino grupos={d.grupos}
            descricao={`De cada 100 ${plural} eleitos em ${d.ano}, na eleição de ${d.seguinte}: ${d.grupos.map((x) => `${x.de100} ${x.rotulo}`).join("; ")}.`} />
        </figure>
      ),
      contexto: ult ? <Trechos t={textoP10(rec === "maior" ? "tentaram-maior" : rec === "menor" ? "tentaram-menor" : "tentaram", {
        quem: plural, seguinte: ult.seguinte, taxa: deCada100(ult.taxa), desde: d.tentaram[0].seguinte, menor: menor && deCada100(menor.taxa), anoMenor: menor?.seguinte,
      })} /> : undefined,
      nota: fora.length ? `Sem ${nomes(fora)}: a base não tem os eleitos de ${d.seguinte} lá.` : undefined,
      acao: { rotulo: "Ver a carreira de um candidato", href: "/candidatos" },
      extra: cartaoP10,
    };
  });

  // ---------- P4: instrução, por cargo, e o cartão das câmaras ----------
  const eleitosInst = comoObjetos<LinhaEleitosInstrucao>(q4?.eleitos);
  const popInst = comoObjetos<LinhaPopulacaoInstrucao>(q4?.populacao);
  const eleitosEstado = comoObjetos<LinhaEleitosEstado>(q4?.eleitos_estado);
  const anoInst = eleitosInst.length ? Math.max(...eleitosInst.map((l) => l.ano)) : null;
  const anoGeral = eleitosEstado.length ? Math.max(...eleitosEstado.map((l) => l.ano)) : null;
  const camaras = anoInst !== null ? camarasXPopulacao(eleitosInst, popInst, municipios, anoInst) : null;
  const textoP4 = (chave: string, valores: Record<string, string | number | null | undefined> = {}) => preencher(METODOLOGIA.p4.cartao?.[chave] ?? "", valores);
  const exCam = camaras?.exemplo;
  const cartaoP4 = camaras && (
    <aside className="caso" aria-labelledby="h-caso-p4">
      <h3 id="h-caso-p4"><Trechos t={textoP4("titulo", { n: deCada100(camaras.camaraMaior / camaras.cidades), ano: camaras.ano })} /></h3>
      {exCam && (
        <>
          <p><Trechos t={textoP4("exemplo", { nome: exCam.nome, uf: exCam.uf, sup: exCam.comSuperior, ver: exCam.vereadores, adultos: inteiro(exCam.adultos), pop: deCada100(exCam.partePopulacao) })} /></p>
          <BarrasExemplo
            itens={[
              { chave: "camara", valor: exCam.parteCamara, texto: <><b>{deCada100(exCam.parteCamara)} de cada 100</b> vereadores eleitos em {camaras.ano}</> },
              { chave: "adultos", valor: exCam.partePopulacao, texto: <><b>{deCada100(exCam.partePopulacao)} de cada 100</b> adultos (18 anos ou mais) no Censo 2022</> },
            ]}
            descricao={`${exCam.nome} (${exCam.uf}): curso superior completo entre ${deCada100(exCam.parteCamara)} de cada 100 vereadores eleitos em ${camaras.ano} e entre ${deCada100(exCam.partePopulacao)} de cada 100 adultos no Censo 2022.`}
          />
        </>
      )}
      <p><Trechos t={textoP4("outro", { semSuperior: inteiro(camaras.semSuperior), ano: camaras.ano })} /></p>
      {exCam?.id_municipio != null && (
        <Link className="secao-acao" href={`/mapa?ver=instrucao&ano=${camaras.ano}&uf=${exCam.uf}&mun=${exCam.id_municipio}#mapa`}>Ver {exCam.nome} no mapa<Icone nome="seta" /></Link>
      )}
      <p className="caso-ressalva">{METODOLOGIA.p4.cartao?.ressalva}</p>
    </aside>
  );
  // a escada do cargo: vereadores e prefeitos da última municipal, deputados estaduais e federais da geral do Censo (2022)
  const recsP4: (Recorte | null)[] = [
    { linhas: eleitosInst, ano: anoInst, cargo: "Vereador", rotulo: "Vereadores", quem: "vereadores", municipal: true },
    { linhas: eleitosInst, ano: anoInst, cargo: "Prefeito", rotulo: "Prefeitos", quem: "prefeitos", municipal: true },
    { linhas: eleitosEstado, ano: anoGeral, cargo: "Deputado estadual", rotulo: "Deputados estaduais", quem: "deputados estaduais", municipal: false },
    { linhas: eleitosEstado, ano: anoGeral, cargo: "Deputado federal", rotulo: "Deputados federais", quem: "deputados federais", municipal: false },
  ].map(({ linhas, ano, cargo, rotulo: nome, quem, municipal }) => {
    const i = ano !== null ? instrucaoComparada(linhas, popInst, ano, cargo) : null;
    if (!i || ano === null) return null;
    const rotulo = `${nome} ${ano}`;
    return {
      rotulo,
      manchete: manchete("p4", "padrao", { ano, quem, eleitos: deCada100(i.eleitos[3]), populacao: deCada100(i.populacao[3]), vezes: vezes(i.eleitos[3], i.populacao[3]) }),
      grafico: (
        <figure className="grafico">
          <BarrasPares eleitos={i.eleitos} populacao={i.populacao} rotulos={[`${nome} eleitos em ${ano}`, "População de 18 anos ou mais"]} destaque={3}
            descricao={`De cada 100, por grau de instrução. ${nome} eleitos em ${ano}: ${i.eleitos.map((v) => Math.round(v * 100)).join(", ")}. População: ${i.populacao.map((v) => Math.round(v * 100)).join(", ")}; na ordem até fundamental incompleto, fundamental completo, médio completo e superior completo.`} />
        </figure>
      ),
      acao: municipal
        ? { rotulo: "Comparar município a município", href: `/mapa?ver=instrucao&ano=${ano}#mapa` }
        : { rotulo: "Ver a instrução da população no mapa", href: "/mapa?ver=instrucao#mapa" },
      extra: cartaoP4,
    };
  });

  // ---------- P7: para que lado pendem os votos (q7_vies): as faixas de deputado federal e a régua dos cargos ----------
  const partidosP7 = comoObjetos<LinhaPartidoQ7>(q7?.partidos);
  const faixasP7 = faixasDoCargo(partidosP7, CARGO_FAIXAS_P7);
  const f0 = faixasP7[0], fN = faixasP7.at(-1);
  // a média de deputado federal, a mesma nas seções 6 e 7
  const vies0 = f0 && { ano: f0.ano, score: f0.media }, viesN = fN && { ano: fN.ano, score: fN.media };
  const trocaP7 = trocaDeFaixas(faixasP7);
  const textoP7 = (chave: string, valores: Record<string, string | number | null | undefined> = {}) => preencher(METODOLOGIA.p7.cartao?.[chave] ?? "", valores);
  const anosCargos = anosCargosP7(partidosP7);
  const mancheteP7 = trocaP7
    ? manchete("p7", trocaP7.ganharam.length > 1 ? "padrao" : "uma-ganhou", {
      anoAntes: trocaP7.antes.ano, perderam: listaFaixas(trocaP7.perderam), verbo: trocaP7.perderam.length > 1 ? "perderam" : "perdeu",
      maior: FAIXA_COM_ARTIGO[trocaP7.ganharam[0]], maiorAntes: deCada100(trocaP7.antes.partes[trocaP7.ganharam[0]]), maiorDepois: deCada100(trocaP7.depois.partes[trocaP7.ganharam[0]]),
      segunda: trocaP7.ganharam[1] && FAIXA_COM_ARTIGO[trocaP7.ganharam[1]],
      segundaAntes: trocaP7.ganharam[1] && deCada100(trocaP7.antes.partes[trocaP7.ganharam[1]]), segundaDepois: trocaP7.ganharam[1] && deCada100(trocaP7.depois.partes[trocaP7.ganharam[1]]),
    })
    : f0 && fN && manchete("p7", "media", { antes: fmtScore(f0.media), anoAntes: f0.ano, depois: fmtScore(fN.media), ano: fN.ano });
  const recP7: Recorte | null = f0 && fN && faixasP7.length > 1 && mancheteP7 ? {
    rotulo: "Viés",
    manchete: mancheteP7,
    contexto: <Trechos t={textoP7(trocaP7?.perderam.includes("c") ? "contexto-centro" : "contexto", { antes: fmtScore(f0.media), depois: fmtScore(fN.media) })} />,
    grafico: (
      <figure className="grafico">
        <BarrasFaixas
          anos={faixasP7} formato={pct0}
          descricao={`${textoP7("legenda")?.map((t) => t.texto).join("")}, nos seis estados: ${faixasP7.map((a) => `${a.ano}, ${FAIXAS_VIES.map((f) => `${f.rotulo.toLowerCase()} ${pct0(a.partes[f.id])}`).join(", ")}`).join("; ")}.`}
        />
        <figcaption className="bf-nota"><Trechos t={textoP7("legenda")} /></figcaption>
      </figure>
    ),
    extra: anosCargos.length > 0 ? (
      <div className="faixa faixa--inteira">
        <section aria-labelledby="h-cargos-p7">
          <h3 id="h-cargos-p7"><Trechos t={textoP7("cargos")} /></h3>
          <Abas
            nome="anos-p7" legenda="Eleição" inicial={anosCargos.length - 1}
            itens={anosCargos.map((ano) => {
              const cargos = cargosNoAno(partidosP7, ano);
              const pres = cargos.find((c) => c.cargo === "Presidente")!, dep = cargos.find((c) => c.cargo === CARGO_FAIXAS_P7)!;
              const distancia = emPontos(Math.round(Math.abs(dep.vies - pres.vies)));
              return {
                rotulo: String(ano),
                conteudo: (
                  <div className="cargos-ano">
                    <figure className="grafico">
                      <figcaption><span><Trechos t={textoP7("cargos-sub")} /></span></figcaption>
                      <PontosVies
                        cabeca={textoP7("cargos-cabeca")?.map((t) => t.texto).join("") ?? ""} formato={fmtScore}
                        amplitude={{ de: Math.min(pres.posicao, dep.posicao), ate: Math.max(pres.posicao, dep.posicao), texto: distancia }}
                        linhas={cargos.map((c) => ({ chave: c.cargo, rotulo: c.cargo, vies: c.vies, posicao: c.posicao }))}
                        descricao={`Viés médio dos votos por cargo, seis estados, ${ano}, de −100 a +100: ${cargos.map((c) => `${c.cargo}, ${fmtScore(c.vies)}`).join("; ")}. Entre presidente e deputado federal: ${distancia}.`}
                      />
                    </figure>
                    <div className="cargos-texto">
                      <p className="il-comparacao"><Trechos t={textoP7("comparacao", { ano, pres: fmtScore(pres.vies), dep: fmtScore(dep.vies), distancia })} /></p>
                      <p className="il-ressalva"><Trechos t={textoP7("ressalva")} /></p>
                    </div>
                  </div>
                ),
              };
            })}
          />
        </section>
      </div>
    ) : undefined,
    acao: { rotulo: "Ver o viés no mapa", href: `/mapa?ver=vies&ano=${fN.ano}#mapa` },
  } : null;

  // ---------- P6: o eleitorado envelheceu, e o voto? (q6_idade_vies; o contexto usa o mesmo viés da P7) ----------
  const idades = serieEleitoradoP6(comoObjetos<LinhaEleitoradoQ6>(q6?.eleitorado));
  const id0 = idades[0], idN = idades.at(-1);
  const quintosP6 = comoObjetos<LinhaQuintoQ6>(q6?.quintos), estadosP6 = comoObjetos<LinhaEstadoQ6>(q6?.estados);
  const paineisP6 = anosIdadeOuLugar(quintosP6, estadosP6).flatMap((ano) => idadeOuLugar(quintosP6, estadosP6, ano) ?? []);
  const painelP6 = paineisP6.at(-1);
  const textoP6 = (chave: string, valores: Record<string, string | number | null | undefined> = {}) => preencher(METODOLOGIA.p6.cartao?.[chave] ?? "", valores);
  const movP6 = vies0 && viesN ? movimentoVies(vies0.score, viesN.score) : null;
  const recP6: Recorte | null = id0 && idN && idades.length > 1 && painelP6 ? {
    rotulo: "Idade",
    manchete: manchete("p6", leituraIdadeLugar(painelP6.amplitude), { antes: deCada100(id0.idosos), depois: deCada100(idN.idosos), anoAntes: id0.ano }),
    contexto: movP6 && vies0 && viesN ? <Trechos t={textoP6(`contexto-${movP6.sentido}`, { movimento: movP6.movimento, antes: fmtScore(vies0.score), depois: fmtScore(viesN.score) })} /> : undefined,
    grafico: (
      <figure className="grafico grafico--compacto">
        <LinhaTempo
          rotulosFim largura={640} altura={260} formato={pct0} piso={0.1} teto={0.3}
          series={[
            { chave: "jovens", rotulo: "16 a 29 anos", pontos: idades.map((i) => ({ ano: i.ano, valor: i.jovens, municipal: i.ano % 4 === 0 })) },
            { chave: "idosos", rotulo: "60 anos ou mais", pontos: idades.map((i) => ({ ano: i.ano, valor: i.idosos, municipal: i.ano % 4 === 0 })) },
          ]}
          descricao={`Parte do eleitorado dos seis estados por faixa de idade: ${idades.map((i) => `${i.ano}, ${pct0(i.jovens)} de 16 a 29 anos e ${pct0(i.idosos)} com 60 ou mais`).join("; ")}.`}
        />
        <figcaption><LegendaFormas /></figcaption>
      </figure>
    ),
    extra: (
      <div className="faixa faixa--inteira">
        <section aria-labelledby="h-idade-lugar">
          <h3 id="h-idade-lugar"><Trechos t={textoP6("titulo")} /></h3>
          <Abas
            nome="anos-p6" legenda="Eleição" inicial={paineisP6.length - 1}
            itens={paineisP6.map((p) => {
              const ai = p.amplitude.idade, al = p.amplitude.lugar;
              return {
                rotulo: String(p.ano),
                conteudo: (
                  <>
                    <div className="idade-lugar">
                      <figure className="grafico">
                        <figcaption><b><Trechos t={textoP6("idade")} /></b><span><Trechos t={textoP6("idade-sub")} /></span></figcaption>
                        <PontosVies
                          cabeca={textoP6("idade-cabeca")?.map((t) => t.texto).join("") ?? ""}
                          formato={fmtScore} amplitude={{ de: ai.de, ate: ai.ate, texto: emPontos(ai.pontos) }}
                          linhas={p.idade.map((x) => ({
                            chave: x.chave, rotulo: `${pct0(x.de)} a ${pct0(x.ate)}`, vies: x.vies, posicao: x.posicao,
                            sub: (x.quinto === 1 ? textoP6("idade-jovens") : x.quinto === p.idade.length ? textoP6("idade-velhas") : null)?.map((t) => t.texto).join(""),
                          }))}
                          descricao={`Viés médio das cidades, deputado federal ${p.ano}, de −100 a +100, em cinco grupos pela parte de eleitores com 60 anos ou mais, do mais jovem ao mais velho: ${p.idade.map((x) => `${pct0(x.de)} a ${pct0(x.ate)}, ${fmtScore(x.vies)}`).join("; ")}. Do menor ao maior: ${emPontos(ai.pontos)}.`}
                        />
                      </figure>
                      <figure className="grafico">
                        <figcaption><b><Trechos t={textoP6("lugar")} /></b><span><Trechos t={textoP6("lugar-sub")} /></span></figcaption>
                        <PontosVies
                          cabeca={textoP6("lugar-cabeca")?.map((t) => t.texto).join("") ?? ""}
                          formato={fmtScore} amplitude={{ de: al.de, ate: al.ate, texto: emPontos(al.pontos) }}
                          linhas={p.lugar.map((x) => ({ chave: x.chave, rotulo: NOME_UF[x.uf] ?? x.uf, vies: x.vies, posicao: x.posicao }))}
                          descricao={`Viés médio das cidades de cada estado, deputado federal ${p.ano}, de −100 a +100: ${p.lugar.map((x) => `${NOME_UF[x.uf] ?? x.uf}, ${fmtScore(x.vies)}`).join("; ")}. Do menor ao maior: ${emPontos(al.pontos)}.`}
                        />
                      </figure>
                    </div>
                    <p className="il-comparacao"><Trechos t={textoP6(`comparacao-${leituraIdadeLugar(p.amplitude)}`, { idade: emPontos(ai.pontos), lugar: emPontos(al.pontos) })} /></p>
                  </>
                ),
              };
            })}
          />
          <p className="il-ressalva"><Trechos t={textoP6("ressalva")} /></p>
        </section>
      </div>
    ),
    acao: { rotulo: "Ver a idade no mapa", href: `/mapa?ver=idade&ano=${idN.ano}#mapa` },
  } : null;

  const secoes: Record<IdSecao, ReactNode> = {
    p3: (
      <Secao
        id="p3" fonte={anosP3.length ? `TSE · 1º turno · ${Math.min(...anosP3)}–${ultimoP3}` : "TSE · 1º turno"} titulo="Quem deixou de votar?" variante="secao--larga secao--par"
        acao={{ rotulo: "Ver a abstenção no mapa", href: "/mapa" }} recortes={[recP3]}
      />
    ),
    p1: (
      <Secao
        id="p1" fonte="TSE · contas declaradas" titulo="Quanto custa uma cadeira?" variante="secao--larga secao--chao"
        acao={{ rotulo: "Ver o custo no mapa", href: "/mapa?ver=dinheiro#mapa" }}
        controle={{ legenda: "Cargo" }} recortes={[recPref, recVer, recDep]}
      />
    ),
    p2: (
      <Secao
        id="p2" fonte="TSE · bens declarados" titulo="Quem declara mais bens se elege mais?" variante="secao--larga"
        acao={{ rotulo: "Ver o patrimônio no mapa", href: "/mapa?ver=dinheiro&pintar=voto#mapa" }}
        controle={{ legenda: "Cargo" }} recortes={recsPat}
      />
    ),
    p8: (
      <Secao
        id="p8" fonte="TSE · receitas declaradas" titulo="Quem recebe mais dinheiro público se elege mais?" variante="secao--esq"
        acao={{ rotulo: "Ver o dinheiro público no mapa", href: "/mapa?ver=dinheiro&pintar=publico#mapa" }}
        controle={{ legenda: "Eleição", variante: "regua", inicial: Math.max(0, anosSuc.indexOf(anoSucCompleto ?? -1)) }}
        recortes={recsPublico}
      />
    ),
    p9: (
      <Secao
        id="p9" fonte="TSE · despesas declaradas" titulo="Onde as campanhas gastam em propaganda?" variante="secao--larga"
        acao={{ rotulo: "Ver a propaganda no mapa", href: "/mapa?ver=dinheiro&pintar=propaganda#mapa" }}
        recortes={[recProp]}
      />
    ),
    p5: (
      <Secao
        id="p5" fonte={dep0 && depN ? `TSE · votos por partido · ${dep0.ano}–${Math.max(depN.ano, ...serieP5.vereadores.map((p) => p.ano))}` : "TSE · votos por partido"}
        titulo="Quantos votam só no partido?" acao={{ rotulo: "Ver o voto de legenda no mapa", href: "/mapa?ver=legenda#mapa" }} recortes={[recP5]}
      />
    ),
    plenario: (
      <Secao
        id="plenario" fonte="TSE · eleitos titulares" titulo="Quem chega à Câmara é gente nova?" variante="secao--palco paleta-mapa"
        acao={{ rotulo: "Abrir o plenário do Legislativo", href: "/legislativo" }}
        recortes={[est0 && estN && estCamara.length > 1 && {
          rotulo: "Estreantes",
          manchete: manchete("plenario", sempreCaindo(estCamara) ? "caindo" : "padrao", { antes: deCada100(est0.parte), anoAntes: est0.ano, depois: deCada100(estN.parte), ano: estN.ano }),
          grafico: (
            <TendenciaEstreantes
              casas={[
                { rotulo: "Câmara (cadeiras dos seis estados)", pontos: estCamara },
                ...(estAssembleia.length > 1 ? [{ rotulo: "Assembleias", pontos: estAssembleia }] : []),
              ]}
              descricao={`Estreantes em cada 100 cadeiras. Câmara: ${estCamara.map((e) => `${e.ano}, ${deCada100(e.parte)}`).join("; ")}. Assembleias: ${estAssembleia.map((e) => `${e.ano}, ${deCada100(e.parte)}`).join("; ")}.`}
            />
          ),
          acao: { rotulo: "Abrir o plenário do Legislativo", href: "/legislativo" },
          ressalva: faltamPlen.length ? `Em ${estN.ano}, ${nomes(faltamPlen)} ainda sem resultado na base: as cadeiras de lá não aparecem.` : undefined,
        }]}
      />
    ),
    p10: (
      <Secao
        id="p10" fonte={vitQ10 ? `TSE · candidaturas ${vitQ10.de}–${vitQ10.ate_ano}` : "TSE · candidaturas"} titulo="Quanto dura uma carreira política?" variante="secao--larga secao--chao"
        acao={{ rotulo: "Ver a carreira de um candidato", href: "/candidatos" }}
        controle={{ legenda: "Cargo" }} recortes={recsP10}
      />
    ),
    p4: (
      <Secao
        id="p4" fonte="TSE e IBGE · Censo 2022" titulo="Os eleitos estudaram mais que a população?" variante="secao--dir"
        acao={{ rotulo: "Comparar município a município", href: "/mapa?ver=instrucao#mapa" }}
        controle={{ legenda: "Eleitos" }} recortes={recsP4}
      />
    ),
    p6: (
      <Secao
        id="p6" fonte={id0 && idN ? `TSE · perfil do eleitorado e votos por partido · ${id0.ano}–${idN.ano}` : "TSE · perfil do eleitorado e votos por partido"}
        titulo="Quem vota está mais velho, e isso muda o voto?"
        acao={{ rotulo: "Ver a idade no mapa", href: "/mapa?ver=idade#mapa" }} recortes={[recP6]}
      />
    ),
    p7: (
      <Secao
        id="p7" fonte={f0 && fN ? `TSE e pesquisa BLS · ${f0.ano}–${fN.ano}` : "TSE e pesquisa BLS"} titulo="Para que lado pendem os votos?"
        acao={{ rotulo: "Ver o viés no mapa", href: "/mapa?ver=vies#mapa" }} recortes={[recP7]}
      />
    ),
  };

  const indice = ORDEM_SECOES.map((id) => ({ id, tecla: TECLA[id], rotulo: ROTULO_SECAO[id] }));
  const escopo = ESCOPO.filter((l) => !l.dado.startsWith("Fotos"));

  return (
    <div className="inicio">
      <section id="abertura" className="abertura paleta-mapa" aria-labelledby="h-abertura">
        {relevo.length > 0 && (
          <svg className="relevo" viewBox={`0 0 ${MAPA_LARGURA} ${MAPA_ALTURA}`} aria-hidden="true" preserveAspectRatio="xMaxYMid meet">
            <g className="relevo-brasil">{ESTADOS_MAPA.map((e) => <path key={e.uf} d={e.d} />)}</g>
            <g className="relevo-mun">{relevo.map((m) => <use key={m.ibge} href={`/malhas/municipios.svg#m${m.ibge}`} className={m.classe} />)}</g>
          </svg>
        )}
        <div className="abertura-texto">
          <h1 id="h-abertura" className="abertura-marca">
            <Simbolo /><Nome /><span className="sr-only">Anatomia do Voto</span>
          </h1>
          <p className="abertura-lead">
            Um raio-x das eleições de <strong>seis estados brasileiros, de 1998 a 2026</strong>, feito com os dados abertos do TSE e os Censos do IBGE.
            Dez perguntas sobre quem vota, quem se candidata, quanto custa uma campanha e quem chega ao poder: cada tecla da urna abre uma delas, e Confirma procura a sua cidade.
          </p>
        </div>

        <nav className="urna" aria-label="As perguntas do projeto">
          <div className="urna-visor" aria-hidden="true"><span>Escolha uma pergunta</span><i /></div>
          <ol className="urna-teclas">
            {TECLAS.map((t, i) => (
              <li key={t.id} className={t.tecla === "0" ? "zero" : undefined} style={css({ "--i": i })}>
                <a href={`#${t.id}`}><b>{t.tecla}</b><span>{t.curto}</span></a>
              </li>
            ))}
          </ol>
          <div className="urna-acoes">
            <Link href="/sobre" className="u-branco">Branco<span>Sobre os dados</span></Link>
            <Link href="/mapa" className="u-corrige">Corrige<span>Abrir o mapa</span></Link>
            <BotaoBusca className="u-confirma" rotulo="Confirma: procurar minha cidade ou um candidato">Confirma<span>Procurar minha cidade</span></BotaoBusca>
          </div>
          <a href="#plenario" className="urna-extra"><b>L</b><span>E quem ocupa as cadeiras da Câmara?</span><Icone nome="plenario" /></a>
        </nav>

        <div className="abertura-recorte">
          <ul aria-label="Os seis estados do projeto">
            {UFS_PROJETO.map((uf) => <li key={uf} title={NOME_UF[uf]}>{uf}</li>)}
          </ul>
          <span className="ar-regua" aria-hidden="true"><b>1998</b><i /><b>2026</b></span>
          <p>Quinze eleições · dados abertos do TSE e Censos do IBGE · projeto acadêmico da UFPI, não é fonte oficial</p>
          {relevo.length > 0 && abst && <p className="relevo-nota">Ao fundo: a abstenção de {abst.ultimo.ano} em cada município; quanto mais claro, mais gente faltou.</p>}
        </div>
      </section>

      <section className="recorte" aria-labelledby="h-recorte" data-revelar="">
        <div className="recorte-texto">
          <h2 id="h-recorte">Seis estados, quinze eleições</h2>
          <p>Dados abertos do Tribunal Superior Eleitoral, de 1998 a 2026, cruzados com os Censos 2010 e 2022. Um projeto acadêmico da disciplina de Banco de Dados da UFPI: não é fonte oficial, e cada número diz de onde vem. <Link href="/sobre">Como lemos os dados</Link></p>
        </div>
        <ul className="recorte-estados" aria-label="Os seis estados do projeto">
          {UFS_PROJETO.map((uf, i) => {
            const e = ESTADOS_MAPA.find((x) => x.uf === uf);
            const c = CAIXA_UF[uf];
            return (
              <li key={uf} style={css({ "--i": i })}>
                {e && c && <svg viewBox={`${c[0] - 2} ${c[1] - 2} ${c[2] - c[0] + 4} ${c[3] - c[1] + 4}`} aria-hidden="true"><path d={e.d} /></svg>}
                <b>{uf}</b><span>{NOME_UF[uf]}</span>
              </li>
            );
          })}
        </ul>
        <div className="recorte-regua" role="table" aria-label="O que a base tem em cada ano">
          <div role="row" className="rr-linha rr-anos">
            <span role="columnheader"><span className="sr-only">Dado</span></span>
            {ANOS_ELEICAO.map((a) => <span role="columnheader" key={a}>{(a - 1998) % 4 === 0 ? a : ""}</span>)}
          </div>
          {escopo.map((l, k) => (
            <div role="row" className="rr-linha" key={l.dado} style={css({ "--i": k })}>
              <span role="rowheader">{l.dado}</span>
              {ANOS_ELEICAO.map((a) => <span role="cell" key={a} className={l.anos[a] ? `rr-${l.anos[a]}` : undefined}><span className="sr-only">{a}: {l.anos[a] === "censo" ? "comparado com o Censo" : l.anos[a] ? "tem" : "não tem"}</span></span>)}
            </div>
          ))}
        </div>
      </section>

      {ORDEM_SECOES.map((id) => <div key={id} className="secao-moldura">{secoes[id]}</div>)}

      <section className="fecho" aria-labelledby="h-fecho" data-revelar="">
        <h2 id="h-fecho">Agora, a sua cidade.</h2>
        <p>A abstenção, o dinheiro das campanhas e os votos de cada candidato, município a município, nos seis estados.</p>
        <BotaoBusca className="fecho-busca" rotulo="Buscar uma cidade ou um candidato">
          <Icone nome="buscar" /><span>Digite o nome de uma cidade ou de um candidato</span><kbd>Ctrl K</kbd>
        </BotaoBusca>
        <p className="fecho-links"><Link href="/mapa">Abrir o mapa</Link><Link href="/candidatos">Listar os candidatos</Link><Link href="/legislativo">Ver o Legislativo</Link></p>
      </section>

      <IndiceTeclas itens={indice} />
    </div>
  );
}
