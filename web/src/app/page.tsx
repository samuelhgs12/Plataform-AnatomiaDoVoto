import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Rolar } from "@/components/Rolar";
import { Icone } from "@/components/Icone";
import { BotaoBusca } from "@/components/inicio/BotaoBusca";
import { IndiceTeclas } from "@/components/inicio/IndiceTeclas";
import { Abas } from "@/components/inicio/Abas";
import {
  BarrasPares, ColunasTaxa, type ColunaEscada, CurvaCarreira, DoisPaineis, Escada, GradeTipos, HaltereEstados, LegendaFormas, LegendaRenovacao, LinhaTempo, MiniPlenario,
  ReguaVies, TelaLegenda, TendenciaEstreantes,
} from "@/components/inicio/Graficos";
import { lerAnalise } from "@/lib/api";
import { comoObjetos, lerEstatico } from "@/lib/data";
import { lerCorrelacao, type LinhaIndicador, type LinhaMunicipio, type LinhaParticipacao } from "@/lib/abstencao";
import { ESTADOS_MAPA, MAPA_ALTURA, MAPA_LARGURA } from "@/lib/brasil-uf";
import { CAIXA_UF } from "@/lib/brasil-municipios";
import { NOME_UF } from "@/lib/financiamento";
import { ESCOPO, ANOS_ELEICAO } from "@/lib/metodologia";
import { ANOS_LEGISLATIVO, faixaVies, ROTULO_FAIXA, semResultado, UFS_PROJETO, type LinhaCadeira, type LinhaSemResultado } from "@/lib/legislativo";
import type { LinhaLegenda } from "@/lib/legenda";
import type { LinhaEleitosInstrucao, LinhaPopulacaoInstrucao } from "@/lib/instrucao";
import type { LinhaEleitorado, LinhaVies, LinhaVotados } from "@/lib/vies";
import { brl, brlCentavos, inteiro, pct, reais } from "@/lib/format";
import type { LinhaResumo } from "@/lib/territorio";
import {
  curvaCarreira, deCada100, escadaPatrimonio, fmtScore, fundosPorGrupo, idadeDoEleitorado, idadeXVotados,
  instrucaoComparada, legendaPorAno, lerRelacao, ORDEM_SECOES, pontoEm, propagandaDe100, quintosDoAno, indicadorXAbstencao, abstencaoPorEstado, custoPorPorte, contrastePortes, custoPorEstado, faltando, sucessoPorFaixa, maiorForaDoTopo, estreantesPorAno, sempreCaindo, renovacaoDaCasa,
  resumoAbstencao, serieAbstencaoSeis, TECLAS, ultimoAnoDo, anosDe, degrauDe, vitoriasPorPosicao, viesProporcionais,
  type CargoMunicipal, type Degrau, type IdSecao, type LinhaCusto, type LinhaDecil, type LinhaPosicao, type LinhaFontes, type LinhaPermanencia, type LinhaPropaganda, type LinhaSucessoQ8,
} from "@/lib/inicio";
import "./inicio.css";

export const dynamic = "force-dynamic";

const ROTULO_SECAO: Record<IdSecao, string> = {
  ...Object.fromEntries(TECLAS.map((t) => [t.id, t.curto])) as Record<Exclude<IdSecao, "plenario">, string>,
  plenario: "Plenário",
};
const TECLA: Record<IdSecao, string> = { ...Object.fromEntries(TECLAS.map((t) => [t.id, t.tecla])) as Record<Exclude<IdSecao, "plenario">, string>, plenario: "L" };

const css = (o: Record<string, string | number>) => o as CSSProperties;
const pct0 = (v: number) => pct(v, 0);
const pct1 = (v: number) => pct(v, 1);

/** Uma seção da página: a pergunta, a resposta, a explicação, o gráfico, a origem do número e a saída para a tela completa. */
function Secao({ id, titulo, variante = "", resposta, explica, origem, fonte, acao, grafico, aviso }: {
  id: IdSecao; titulo: string; variante?: string; resposta?: ReactNode; explica?: ReactNode; origem?: string;
  /** a etiqueta curta presa ao número da resposta ("TSE · 2026") */
  fonte?: string;
  acao: { rotulo: string; href: string }; grafico?: ReactNode; aviso?: boolean;
}) {
  return (
    <section id={id} className={`secao ${variante}`} aria-labelledby={`h-${id}`}>
      <div className="secao-texto" data-revelar="">
        <h2 id={`h-${id}`}><span className="tecla-cap" aria-hidden="true">{TECLA[id]}</span>{titulo}</h2>
        {aviso ? (
          <p className="secao-aviso">A API de dados não respondeu agora, então esta resposta não pôde ser calculada. A tela completa abre normalmente quando ela voltar.</p>
        ) : (
          <>
            {resposta && <p className="ini-resposta">{resposta}{fonte && <> <span className="etiqueta-fonte">{fonte}</span></>}</p>}
            {explica && <div className="explica">{explica}</div>}
            {origem && <p className="ini-origem">De onde vem: {origem}.</p>}
          </>
        )}
        <Link className="secao-acao" href={acao.href}>{acao.rotulo}<Icone nome="seta" /></Link>
      </div>
      {!aviso && grafico && <div className="secao-grafico" data-revelar="">{grafico}</div>}
    </section>
  );
}

export default async function Inicio() {
  const [dados, q1, q2, q8, q9, q5, leg, q10, q4, eleitorado, votados, vies, mun] = await Promise.all([
    lerEstatico("mapa"),
    lerAnalise("q1", ["custo"]),
    lerAnalise("q2", ["pat_decis", "pat_posicoes"]),
    lerAnalise("q8", ["fontes", "sucesso"]),
    lerAnalise("q9", ["geral"]),
    lerAnalise("q5", ["legenda"]),
    lerAnalise("legislativo", ["cadeiras", "sem_resultado"]),
    lerAnalise("q10", ["permanencia"]),
    lerAnalise("q4", ["eleitos", "populacao"]),
    lerAnalise("vies", ["eleitorado"]),   // uma tabela por pedido: cada resposta fica abaixo de 2 MB (cache do Next)
    lerAnalise("vies", ["votados"]),
    lerAnalise("vies", ["vies"]),
    lerAnalise("municipios", ["resumo"]),   // P1: o custo de prefeito e vereador por porte da cidade
  ]);

  // ---------- abertura e P3: abstenção (mapa.json) ----------
  const municipios = comoObjetos<LinhaMunicipio>(dados?.municipios);
  const participacao = comoObjetos<LinhaParticipacao>(dados?.participacao);
  const serieAbst = serieAbstencaoSeis(participacao);
  const abst = resumoAbstencao(serieAbst);
  const relevo = abst ? quintosDoAno(participacao, municipios, abst.ultimo.ano) : [];
  // o indicador do Censo mais ligado à abstenção nos dois Censos é o analfabetismo (r de 0,56 em 2010 e 0,35 em 2022)
  const linhasInd = comoObjetos<LinhaIndicador>(dados?.indicadores);
  const analf = indicadorXAbstencao(participacao, linhasInd, 2022, "t_analf18m");
  const analf10 = indicadorXAbstencao(participacao, linhasInd, 2010, "t_analf18m");
  const estadosAntes = abst ? abstencaoPorEstado(participacao, municipios, abst.primeiro.ano) : [];
  const estadosDepois = abst ? abstencaoPorEstado(participacao, municipios, abst.ultimo.ano) : [];
  const maisDepois = estadosDepois.length ? estadosDepois.reduce((m, e) => (e.taxa > m.taxa ? e : m)) : null;
  const menosDepois = estadosDepois.length ? estadosDepois.reduce((m, e) => (e.taxa < m.taxa ? e : m)) : null;
  const faixaAntes = estadosAntes.length ? [Math.min(...estadosAntes.map((e) => e.taxa)), Math.max(...estadosAntes.map((e) => e.taxa))] : null;

  // ---------- P1: custo da cadeira ----------
  const custo = comoObjetos<LinhaCusto>(q1?.custo);
  // P1: cargos municipais comparados entre cidades do mesmo porte (por vaga e por eleitor); deputados, por estado e por eleitor
  const resumoMun = comoObjetos<LinhaResumo>(mun?.resumo);
  const anosMun = anosDe(resumoMun);
  const anoMun = anosMun.length ? anosMun[anosMun.length - 1] : null;
  // cada cargo com as eleições que têm dado (do mais antigo ao mais novo); a resposta fala do ano mais novo
  const custoMun = (cargo: CargoMunicipal) => anosMun.map((ano) => ({ ano, faixas: custoPorPorte(resumoMun, ano, cargo) })).filter((x) => x.faixas.length > 1);
  const custoDep = (cargo: string) => anosDe(custo, cargo).map((ano) => ({ ano, estados: custoPorEstado(custo, participacao, municipios, ano, cargo) })).filter((x) => x.estados.length > 1);
  const cargosMun = (["Prefeito", "Vereador"] as const).map((cargo) => ({ cargo, anos: custoMun(cargo) }));
  const cargosDep = (["Deputado federal", "Deputado estadual"] as const).map((cargo) => ({ cargo, anos: custoDep(cargo) }));
  const doAno = <T extends { ano: number }>(xs: T[], ano: number | null) => xs.find((x) => x.ano === ano);
  const portesPref = doAno(cargosMun[0].anos, anoMun)?.faixas ?? [];
  const portesVer = doAno(cargosMun[1].anos, anoMun)?.faixas ?? [];
  const contraste = contrastePortes(portesPref), contrasteVer = contrastePortes(portesVer);
  const anoAntes = anosMun.length > 1 ? anosMun[anosMun.length - 2] : null;   // a eleição municipal anterior, para comparar
  const contrasteAntes = contrastePortes(doAno(cargosMun[0].anos, anoAntes)?.faixas ?? []);

  // ---------- P2: patrimônio ----------
  // cargos com muitas vagas: dez grupos de patrimônio dentro de cada disputa; prefeito (um eleito): a posição na disputa.
  // Cada cargo traz todas as eleições, com todos os candidatos e com o recorte sem quem já tinha o cargo (ou a reeleição).
  const decis = comoObjetos<LinhaDecil>(q2?.pat_decis);
  const posicoes = comoObjetos<LinhaPosicao>(q2?.pat_posicoes);
  // os estados que não aparecem na eleição (a análise tira as disputas sem eleito na base: em 2026, o Amapá)
  const semUf = (ls: { ano: number; cargo: string; uf: string | null }[], cargo: string, ano: number) =>
    faltando(UFS_PROJETO, ls.filter((l) => l.cargo === cargo && l.ano === ano).map((l) => ({ uf: l.uf ?? "" })));
  const patCargos = [
    ...(["Deputado federal", "Deputado estadual", "Vereador"] as const).map((cargo) => ({
      cargo, majoritario: false,
      anos: anosDe(decis, cargo).map((ano) => ({ ano, todos: escadaPatrimonio(decis, ano, cargo), sem: escadaPatrimonio(decis, ano, cargo, true), semDado: semUf(decis, cargo, ano) }))
        .filter((x) => x.todos.degraus.length === 10),
    })),
    {
      cargo: "Prefeito" as const, majoritario: true,
      anos: anosDe(posicoes, "Prefeito").map((ano) => ({ ano, todos: vitoriasPorPosicao(posicoes, ano, "Prefeito"), sem: vitoriasPorPosicao(posicoes, ano, "Prefeito", true), semDado: semUf(posicoes, "Prefeito", ano) }))
        .filter((x) => x.todos.degraus.length === 4),
    },
  ].filter((c) => c.anos.length > 0);
  // as pontas de cada eleição: o grupo de cima (10º décimo ou o mais rico da disputa) e o de baixo (1º décimo ou 4º e abaixo)
  const pontasPat = (majoritario: boolean, e: { todos: { degraus: Degrau[] }; sem: { degraus: Degrau[] } }) => ({
    topo: degrauDe(e.todos.degraus, majoritario ? 1 : 10), base: degrauDe(e.todos.degraus, majoritario ? 4 : 1), topoSem: degrauDe(e.sem.degraus, majoritario ? 1 : 10),
  });
  const patFed = patCargos.find((c) => c.cargo === "Deputado federal");
  const patFedUlt = patFed?.anos[patFed.anos.length - 1], patFedPri = patFed?.anos[0];
  const pFed = patFedUlt ? pontasPat(false, patFedUlt) : null, pFedPri = patFedPri ? pontasPat(false, patFedPri) : null;
  const patPref = patCargos.find((c) => c.cargo === "Prefeito");
  const patPrefUlt = patPref?.anos[patPref.anos.length - 1];
  const pPref = patPrefUlt ? pontasPat(true, patPrefUlt) : null;

  // ---------- P8: dinheiro público ----------
  const fontes = comoObjetos<LinhaFontes>(q8?.fontes);
  const anoFundos = fontes.length ? Math.max(...fontes.map((f) => f.ano)) : null;
  const fundos = anoFundos !== null ? fundosPorGrupo(fontes, anoFundos) : null;
  // a taxa de eleição por quarto de dinheiro público recebido (deputado federal): as eleições com dados, a mais nova primeiro
  const sucesso = comoObjetos<LinhaSucessoQ8>(q8?.sucesso);
  const sucessos = [...new Set(sucesso.filter((l) => l.cargo === "Deputado federal").map((l) => l.ano))].sort((a, b) => b - a)
    .map((ano) => ({ ano, faixas: sucessoPorFaixa(sucesso, ano, "Deputado federal") }))
    .filter((s) => s.faixas.some((f) => f.faixa === 4));
  const suc0 = sucessos[0];
  const topo0 = suc0?.faixas.find((f) => f.faixa === 4);
  const fora0 = suc0 ? maiorForaDoTopo(suc0.faixas) : null;

  // ---------- P9: propaganda ----------
  const geral = comoObjetos<LinhaPropaganda>(q9?.geral);
  const propagandas = (["Vereador", "Prefeito", "Deputado federal", "Presidente"] as const).flatMap((cargo) => {
    const ano = ultimoAnoDo(geral, cargo);
    const partes = ano !== null ? propagandaDe100(geral, ano, cargo) : null;
    return ano !== null && partes ? [{ cargo, ano, partes }] : [];
  });
  const prop0 = propagandas[0];
  const de100 = (tipo: string) => prop0?.partes.find((p) => p.tipo === tipo)?.de100 ?? 0;

  // ---------- P5: legenda ----------
  const legenda = legendaPorAno(comoObjetos<LinhaLegenda>(q5?.legenda));
  const legGeral = legenda.filter((l) => !l.municipal), legMun = legenda.filter((l) => l.municipal);

  // ---------- Plenário ----------
  const cadeiras = comoObjetos<LinhaCadeira>(leg?.cadeiras);
  const semRes = comoObjetos<LinhaSemResultado>(leg?.sem_resultado);
  const plenarios = ANOS_LEGISLATIVO.map((ano) => ({ ano, ...renovacaoDaCasa(cadeiras, ano, "camara"), faltam: semResultado(semRes, ano, { casa: "camara" }) }))
    .filter((p) => p.total > 0).reverse();
  const plen0 = plenarios[0];
  const estCamara = estreantesPorAno(cadeiras, "camara"), estAssembleia = estreantesPorAno(cadeiras, "assembleia");

  // ---------- P10: carreira ----------
  const turma = 2000;
  const carreira = curvaCarreira(comoObjetos<LinhaPermanencia>(q10?.permanencia), turma);
  const maxAnos = carreira.eleitos.length ? carreira.eleitos[carreira.eleitos.length - 1].anos : 0;
  const c10 = pontoEm(carreira.eleitos, 10), cFim = pontoEm(carreira.eleitos, maxAnos);

  // ---------- P4: instrução ----------
  const eleitosInst = comoObjetos<LinhaEleitosInstrucao>(q4?.eleitos);
  const anoInst = eleitosInst.length ? Math.max(...eleitosInst.map((l) => l.ano)) : null;
  const instrucao = anoInst !== null ? instrucaoComparada(eleitosInst, comoObjetos<LinhaPopulacaoInstrucao>(q4?.populacao), anoInst) : null;

  // ---------- P6: idade ----------
  const linhasEleitorado = comoObjetos<LinhaEleitorado>(eleitorado?.eleitorado);
  const idades = idadeDoEleitorado(linhasEleitorado);
  const id0 = idades[0], idN = idades[idades.length - 1];
  const anoVotados = 2024;
  const relIdade = idadeXVotados(linhasEleitorado, comoObjetos<LinhaVotados>(votados?.votados), anoVotados, "Vereador");

  // ---------- P7: viés ----------
  const seriesVies = viesProporcionais(comoObjetos<LinhaVies>(vies?.vies));
  const viesFed = seriesVies.find((s) => s.chave === "dep-federal");

  const n = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const porEleitor = (v: number) => (v < 10 ? brlCentavos(v) : brl(v));   // R$ 4,65 ou R$ 33
  const lista = (xs: string[]) => new Intl.ListFormat("pt-BR").format(xs);

  const secoes: Record<IdSecao, ReactNode> = {
    p3: (
      <Secao
        id="p3" fonte="TSE · 1º turno · seis estados" titulo="Quem deixou de votar?" variante="secao--esq"
        aviso={!abst}
        resposta={abst && <>
          A abstenção subiu de <strong>{pct1(abst.primeiro.taxa)}</strong> em {abst.primeiro.ano} para <strong>{pct1(abst.ultimo.taxa)}</strong> em {abst.ultimo.ano}, e os estados se separaram:
          {faixaAntes && maisDepois && menosDepois && <> em {abst.primeiro.ano} todos ficavam entre {pct1(faixaAntes[0])} e {pct1(faixaAntes[1])}; em {abst.ultimo.ano}, {NOME_UF[maisDepois.uf]} chegou a {pct1(maisDepois.taxa)} e {NOME_UF[menosDepois.uf]} ficou em {pct1(menosDepois.taxa)}.</>}
        </>}
        explica={<>
          <p>Abstenção é a parte dos eleitores aptos que não foi à urna no 1º turno. Nos anos de eleição municipal a conta é a de prefeito; nos outros, a de governador.</p>
          {analf && <p>Entre os indicadores do Censo, o que mais anda junto com a abstenção é o analfabetismo: {lerCorrelacao(analf.r, "o analfabetismo").toLowerCase()} em {analf.ano} (r = {analf.r.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}, {inteiro(analf.n)} municípios){analf10 && analf10.r > analf.r && <>, e ainda mais em {analf10.ano} (r = {analf10.r.toLocaleString("pt-BR", { maximumFractionDigits: 2 })})</>}. Isso mostra o que aparece junto, não o que causa.</p>}
        </>}
        origem={`TSE, 1º turno, ${abst ? `${abst.primeiro.ano}–${abst.ultimo.ano}` : ""} · somas dos seis estados · Censo 2022 (IBGE)`}
        acao={{ rotulo: "Explorar no mapa, município a município", href: "/mapa" }}
        grafico={abst && (
          <figure className="grafico">
            <LinhaTempo
              series={[{ chave: "abst", rotulo: "Abstenção", pontos: serieAbst.map((a) => ({ ano: a.ano, valor: a.taxa, municipal: a.municipal })) }]}
              formato={pct1} piso={0} teto={Math.ceil((abst.maior.taxa * 1.25) * 20) / 20}
              descricao={`Abstenção nos seis estados por eleição: ${serieAbst.map((a) => `${a.ano}, ${pct1(a.taxa)}`).join("; ")}.`}
            />
            <figcaption><LegendaFormas /></figcaption>
            {estadosAntes.length > 1 && (
              <HaltereEstados
                antes={estadosAntes} depois={estadosDepois} anos={[abst.primeiro.ano, abst.ultimo.ano]}
                descricao={`Abstenção de cada estado em ${abst.primeiro.ano} e ${abst.ultimo.ano}: ${estadosDepois.map((e) => `${NOME_UF[e.uf]}, de ${pct1(estadosAntes.find((a) => a.uf === e.uf)?.taxa ?? 0)} para ${pct1(e.taxa)}`).join("; ")}.`}
              />
            )}
          </figure>
        )}
      />
    ),
    p1: (
      <Secao
        id="p1" fonte="TSE · contas declaradas" titulo="Quanto custa uma cadeira?" variante="secao--larga secao--chao"
        aviso={!contraste}
        resposta={contraste && <>
          Ser prefeito numa cidade com {contraste.maior.rotulo} custa <strong>{Math.round(contraste.vezesVaga)} vezes mais</strong> que numa com {contraste.menor.rotulo}: {reais(contraste.maior.porVaga)} contra {reais(contraste.menor.porVaga)} por vaga, na cidade típica de cada grupo em {anoMun}.
          {contraste.menor.porEleitor > contraste.maior.porEleitor
            ? <> Mas, por eleitor, as cidades pequenas gastam mais: <strong>{porEleitor(contraste.menor.porEleitor)} contra {porEleitor(contraste.maior.porEleitor)}</strong>.</>
            : <> Por eleitor, a diferença cai para {porEleitor(contraste.maior.porEleitor)} contra {porEleitor(contraste.menor.porEleitor)}.</>}
        </>}
        explica={<>
          <p>Uma vaga de prefeito numa cidade pequena e outra numa capital não se comparam direto. Por isso as cidades são agrupadas pelo tamanho do eleitorado, e cada grupo mostra a cidade típica: a do meio da fila quando todas são postas em ordem (a mediana).</p>
          <p>Gasto por vaga é o que todas as campanhas ao cargo declararam ao TSE, inclusive as que perderam, dividido pelas vagas; gasto por eleitor é o mesmo valor dividido pelos eleitores aptos da cidade. Não é salário nem o custo do mandato.</p>
          {contrasteVer && contrasteVer.menor.porEleitor < contrasteVer.maior.porEleitor && (
            <p>Com vereador acontece o contrário: por eleitor, o gasto sobe com o tamanho da cidade, de {porEleitor(contrasteVer.menor.porEleitor)} para {porEleitor(contrasteVer.maior.porEleitor)}.</p>
          )}
          {contrasteAntes && <p>Em {anoAntes}, a vaga de prefeito nas maiores cidades custava {Math.round(contrasteAntes.vezesVaga)} vezes a das menores. Os valores são os da época, sem correção pela inflação: compare a proporção entre os portes, não os reais de um ano com os de outro.</p>}
        </>}
        origem={`TSE, prestação de contas final e eleitorado apto · ${anosMun.length ? `${anosMun[0]}–${anosMun[anosMun.length - 1]}` : ""}, cidades com gasto declarado · valores da época`}
        acao={{ rotulo: "Comparar a sua cidade com as do mesmo porte", href: "/mapa?ver=dinheiro#mapa" }}
        grafico={portesPref.length > 1 && (
          // dois níveis: o cargo (barra segmentada) e, dentro dele, a eleição (régua do tempo, a mais nova marcada)
          <Abas nome="custo" variante="cargos" legenda="Cargo do custo da cadeira" itens={[
            ...cargosMun.filter((c) => c.anos.length).map((c) => ({
              rotulo: c.cargo, sub: c.cargo === "Prefeito" ? "1 vaga por cidade · por porte" : "de 9 a 55 vagas · por porte",
              conteudo: (
                <Abas nome={`custo-${c.cargo}`} variante="regua" legenda="Eleição" inicial={c.anos.length - 1} itens={c.anos.map(({ ano, faixas }) => ({
                  rotulo: String(ano),
                  conteudo: (
                    <figure className="grafico">
                      <DoisPaineis
                        titulos={["Gasto por vaga", "Gasto por eleitor"]}
                        linhas={faixas.map((f) => ({
                          chave: f.chave, rotulo: f.rotulo.replace(" eleitores", ""), sub: `${inteiro(f.cidades)} cidades`,
                          a: f.porVaga, aTexto: reais(f.porVaga), b: f.porEleitor, bTexto: porEleitor(f.porEleitor), faixa: [f.p10, f.p90],
                        }))}
                        descricao={`${c.cargo}, ${ano}, cidades agrupadas pelo eleitorado. ${faixas.map((f) => `${f.rotulo}: ${reais(f.porVaga)} por vaga e ${porEleitor(f.porEleitor)} por eleitor`).join("; ")}.`}
                      />
                      <p className="dp-nota"><span className="dp-n-marca">cidade típica do grupo</span><span className="dp-n-faixa">onde fica a maioria das cidades (do 10º ao 90º percentil)</span></p>
                    </figure>
                  ),
                }))} />
              ),
            })),
            ...cargosDep.filter((c) => c.anos.length).map((c) => ({
              rotulo: c.cargo, sub: "por estado",
              conteudo: (
                <Abas nome={`custo-${c.cargo}`} variante="regua" legenda="Eleição" inicial={c.anos.length - 1} itens={c.anos.map(({ ano, estados }) => {
                  const semContas = faltando(UFS_PROJETO, estados);
                  return {
                    rotulo: String(ano),
                    conteudo: (
                      <figure className="grafico">
                        <DoisPaineis
                          titulos={["Gasto por vaga", "Gasto por eleitor"]}
                          linhas={estados.map((e) => ({ chave: e.uf, rotulo: NOME_UF[e.uf] ?? e.uf, a: e.porVaga, aTexto: reais(e.porVaga), b: e.porEleitor, bTexto: porEleitor(e.porEleitor) }))}
                          descricao={`${c.cargo}, ${ano}, por estado: ${estados.map((e) => `${NOME_UF[e.uf] ?? e.uf}, ${reais(e.porVaga)} por vaga e ${porEleitor(e.porEleitor)} por eleitor`).join("; ")}.`}
                        />
                        <p className="dp-nota"><span>
                          {c.cargo === "Deputado federal"
                            ? "As vagas de cada estado dependem da população, com mínimo de 8 e máximo de 70 deputados: estados com poucos eleitores têm mais vagas por eleitor."
                            : "As vagas de cada Assembleia seguem as da Câmara: o triplo da bancada até 36 cadeiras, e daí uma a mais por deputado federal acima de 12. Estados com poucos eleitores têm mais vagas por eleitor."}
                          {semContas.length > 0 && <> Sem prestação de contas de {ano} na base: {lista(semContas.map((u) => NOME_UF[u] ?? u))}.</>}
                        </span></p>
                      </figure>
                    ),
                  };
                })} />
              ),
            })),
          ]} />
        )}
      />
    ),
    p2: (
      <Secao
        id="p2" fonte="TSE · bens declarados" titulo="Quem declara mais bens se elege mais?" variante="secao--larga"
        aviso={!pFed?.topo || !pFed.base}
        resposta={patFedUlt && pFed?.topo && pFed.base && <>
          Sim. Entre os candidatos a deputado federal em {patFedUlt.ano}, os 10% que declararam mais bens se elegeram <strong>{deCada100(pFed.topo.taxa)} vezes em cada 100</strong>; os 10% que declararam menos, {deCada100(pFed.base.taxa)}.
          {pFed.topoSem && <> Parte disso é mandato: sem quem já era deputado, o grupo de cima cai para <strong>{deCada100(pFed.topoSem.taxa)}</strong>.</>}
          {patFedUlt.semDado.length > 0 && <> ({lista(patFedUlt.semDado.map((u) => NOME_UF[u] ?? u))} ainda sem resultado de {patFedUlt.ano} na base.)</>}
        </>}
        explica={<>
          <p>Em cada disputa (a cidade, para vereador; o estado, para deputado), quem declarou bens é posto em fila e dividido em dez grupos do mesmo tamanho. Assim, cada candidato só é comparado com os rivais que tinha. Quem não declarou nenhum bem fica à parte: declarar zero não quer dizer ser o mais pobre.</p>
          {patPrefUlt && pPref?.topo && pPref.base && <p>Prefeito tem um eleito por cidade, então a conta é outra: a posição de cada candidato entre os rivais. Em {patPrefUlt.ano}, o mais rico da disputa venceu {deCada100(pPref.topo.taxa)} de cada 100 vezes; quem era o 4º ou abaixo, {deCada100(pPref.base.taxa)}.</p>}
          {patFedPri && pFedPri?.topo && pFed?.topo && pFedPri.topo.taxa > pFed.topo.taxa && <p>A vantagem diminuiu: em {patFedPri.ano}, os 10% com mais bens entre os candidatos a deputado federal se elegiam {deCada100(pFedPri.topo.taxa)} vezes em cada 100.</p>}
          <p>Andar junto não quer dizer causa: quem tem mais bens costuma ter também mais dinheiro de campanha e, muitas vezes, já um mandato. Governador e senador ficam de fora: são seis disputas por eleição, poucas para uma conclusão.</p>
        </>}
        origem={`TSE, bens declarados no registro e resultado final · ${patCargos.length ? `${Math.min(...patCargos.map((c) => c.anos[0].ano))}–${Math.max(...patCargos.map((c) => c.anos[c.anos.length - 1].ano))}` : ""} · cada candidato comparado só com a própria disputa`}
        acao={{ rotulo: "Ver o patrimônio no mapa", href: "/mapa?ver=dinheiro&pintar=voto#mapa" }}
        grafico={patCargos.length > 0 && (
          // dois níveis: o cargo e, dentro dele, a eleição; ao lado, as pontas ao longo de todas as eleições do cargo
          <Abas nome="escada" variante="cargos" legenda="Cargo" itens={patCargos.map((c) => {
            const m = c.majoritario;
            const recorteTxt = m ? "só disputas sem prefeito tentando a reeleição" : "sem quem já tinha o cargo";
            const ordem = m ? [4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
            const rotulo = (n: number) => (m ? ({ 4: "4º ou abaixo", 3: "3º", 2: "2º", 1: "o mais rico" } as Record<number, string>)[n] : `${n}º`);
            const colunas = (e: (typeof c.anos)[number]): ColunaEscada[] => [
              ...ordem.flatMap((n) => {
                const d = degrauDe(e.todos.degraus, n);
                return d ? [{ chave: String(n), rotulo: rotulo(n), taxa: d.taxa, recorte: degrauDe(e.sem.degraus, n)?.taxa ?? null, ponta: n === ordem[0] ? "base" as const : n === ordem[ordem.length - 1] ? "topo" as const : undefined }] : [];
              }),
              ...(e.todos.semBens ? [{ chave: "0", rotulo: "sem bens", taxa: e.todos.semBens.taxa, recorte: e.sem.semBens?.taxa ?? null, aParte: true }] : []),
            ];
            const pontas = c.anos.map((e) => ({ ano: e.ano, ...pontasPat(m, e) }));
            const municipal = c.cargo === "Vereador" || c.cargo === "Prefeito";
            const serie = (chave: string, rot: string, f: (p: (typeof pontas)[number]) => Degrau | null) => ({
              chave, rotulo: rot, pontos: pontas.flatMap((p) => { const d = f(p); return d ? [{ ano: p.ano, valor: d.taxa, municipal }] : []; }),
            });
            const series = [
              serie("pat-topo", m ? "o mais rico" : "10% com mais bens", (p) => p.topo),
              ...(m ? [] : [serie("pat-topo-sem", "os mesmos, sem mandato", (p) => p.topoSem)]),
              serie("pat-base", m ? "4º ou abaixo" : "10% com menos bens", (p) => p.base),
            ];
            return {
              rotulo: c.cargo,
              sub: m ? "um eleito · posição na disputa" : c.cargo === "Vereador" ? "na cidade · 10 grupos" : "no estado · 10 grupos",
              conteudo: (
                <div className="pat-painel">
                  <Abas nome={`escada-${c.cargo}`} variante="regua" legenda="Eleição" inicial={c.anos.length - 1} itens={c.anos.map((e) => ({
                    rotulo: String(e.ano),
                    conteudo: (
                      <figure className="grafico">
                        <figcaption className="pat-titulo">{m ? "Vitórias em cada 100 candidatos, pela posição no patrimônio entre os rivais" : "Eleitos em cada 100 candidatos de cada grupo de patrimônio"}</figcaption>
                        {e.semDado.length > 0 && <p className="dp-nota"><span>Sem resultado final de {e.ano} na base: {lista(e.semDado.map((u) => NOME_UF[u] ?? u))}. A conta usa os outros {UFS_PROJETO.length - e.semDado.length} estados.</span></p>}
                        <Escada colunas={colunas(e)} eixo={["declarou menos bens", "declarou mais bens"]} marca={recorteTxt}
                          descricao={`${c.cargo}, ${e.ano}: ${m ? "vitórias" : "eleitos"} em cada 100 candidatos. ${colunas(e).map((k) => `${k.rotulo}: ${deCada100(k.taxa)}${k.recorte != null ? ` (${recorteTxt}: ${deCada100(k.recorte)})` : ""}`).join("; ")}.`} />
                      </figure>
                    ),
                  }))} />
                  <figure className="grafico pat-tempo">
                    <figcaption className="pat-titulo">Ao longo das eleições</figcaption>
                    <p className="pat-legenda" aria-hidden="true">{series.map((s) => <span key={s.chave} className={`pl-${s.chave}`}>{s.rotulo}</span>)}</p>
                    <LinhaTempo series={series} formato={(v) => String(deCada100(v))} piso={0} largura={440} altura={300}
                      descricao={`${c.cargo}, de ${c.anos[0].ano} a ${c.anos[c.anos.length - 1].ano}, em cada 100 candidatos: ${series.map((s) => `${s.rotulo}, ${s.pontos.map((p) => `${p.ano}: ${deCada100(p.valor)}`).join(", ")}`).join("; ")}.`} />
                  </figure>
                </div>
              ),
            };
          })} />
        )}
      />
    ),
    p8: (
      <Secao
        id="p8" fonte="TSE · receitas declaradas" titulo="De onde vem o dinheiro de quem se elege?" variante="secao--esq"
        aviso={!suc0 || !topo0}
        resposta={suc0 && topo0 && <>
          Entre os candidatos a deputado federal em {suc0.ano}, os do grupo que mais recebeu dinheiro público se elegeram em <strong>{deCada100(topo0.taxa)} de cada 100</strong>.
          {fora0 !== null && <> Nos outros grupos, em no máximo {deCada100(fora0)} de cada 100.</>}
        </>}
        explica={<>
          <p>Em cada estado, quem recebeu dinheiro público para a campanha é dividido em quatro grupos do mesmo tamanho, do que recebeu menos ao que recebeu mais; quem não recebeu nada fica à parte. Dinheiro público é o do Fundo Eleitoral e do Fundo Partidário, que os partidos distribuem.</p>
          {fundos && <p>Quase todo o dinheiro das campanhas é público: em {anoFundos}, {deCada100(fundos.eleitos.parte)} de cada R$ 100 que os eleitos receberam e {deCada100(fundos.naoEleitos.parte)} dos não eleitos. O que separa uns dos outros é quanto cada um recebeu.</p>}
          <p>Andar junto não prova que o dinheiro faz ganhar: os partidos mandam mais dinheiro para quem já tem mais chance.</p>
        </>}
        origem="TSE, receitas da prestação de contas final · deputado federal, seis estados · fora quem não entregou a prestação final"
        acao={{ rotulo: "Ver o dinheiro público no mapa", href: "/mapa?ver=dinheiro&pintar=publico#mapa" }}
        grafico={sucessos.length > 0 && (
          <Abas nome="publico" legenda="Ano da eleição de deputado federal" itens={sucessos.slice(0, 3).map((s) => ({
            rotulo: `Dep. federal ${s.ano}`,
            conteudo: (
              <figure className="grafico">
                <ColunasTaxa
                  itens={s.faixas.map((f) => ({
                    chave: String(f.faixa), taxa: f.taxa, destaque: f.faixa === 4, tracejado: f.faixa === 0,
                    rotulo: f.faixa === 0 ? "não recebeu" : f.faixa === 4 ? "o quarto que mais recebeu" : `${f.faixa}º quarto`,
                  }))}
                  eixo={["recebeu menos", "recebeu mais"]}
                  descricao={`Deputado federal, ${s.ano}: eleitos em cada 100 candidatos, por quanto dinheiro público receberam. ${s.faixas.map((f) => `${f.faixa === 0 ? "Não recebeu" : `${f.faixa}º quarto`}: ${n(f.taxa * 100)}`).join("; ")}.`}
                />
                <figcaption className="nota">Eleitos em cada 100 candidatos do grupo.</figcaption>
              </figure>
            ),
          }))} />
        )}
      />
    ),
    p9: (
      <Secao
        id="p9" fonte="TSE · despesas declaradas" titulo="Onde as campanhas gastam em propaganda?" variante="secao--dir"
        aviso={!prop0}
        resposta={prop0 && <>De cada R$ 100 que as campanhas a {prop0.cargo.toLowerCase()} gastaram em {prop0.ano}, <strong>R$ {de100("fisica")} foram para propaganda impressa e de rua</strong>, R$ {de100("digital")} para internet e R$ {de100("audiovisual")} para rádio, TV e vídeo.</>}
        explica={<p>Impresso e de rua reúne santinhos, adesivos, jornais e carros de som. São os valores contratados e declarados ao TSE; gastar mais não diz quantas pessoas a propaganda alcançou.</p>}
        origem="TSE, despesas da prestação de contas final, pelas categorias oficiais · seis estados juntos"
        acao={{ rotulo: "Ver a propaganda no mapa", href: "/mapa?ver=dinheiro&pintar=propaganda#mapa" }}
        grafico={propagandas.length > 0 && (
          <Abas nome="propaganda" legenda="Cargo da propaganda" itens={propagandas.map((p) => ({
            rotulo: `${p.cargo.replace("Deputado", "Dep.")} ${p.ano}`,
            conteudo: (
              <figure className="grafico">
                <GradeTipos partes={p.partes} descricao={`De cada R$ 100 gastos pelas campanhas a ${p.cargo.toLowerCase()} em ${p.ano}: ${p.partes.map((x) => `R$ ${x.de100} em ${x.tipo === "resto" ? "outros gastos" : x.tipo === "fisica" ? "propaganda impressa e de rua" : x.tipo === "digital" ? "internet" : "rádio, TV e vídeo"}`).join("; ")}.`} />
              </figure>
            ),
          }))} />
        )}
      />
    ),
    p5: (
      <Secao
        id="p5" fonte="TSE · votos por partido" titulo="Quantos votam só no partido?" variante="secao--esq"
        aviso={!legenda.length}
        explica={<p>Voto de legenda é digitar na urna só os dois números do partido e confirmar, sem escolher um candidato. Ele existe só nas eleições para deputado e vereador.</p>}
        resposta={legenda.length > 0 && <>
          Para deputado, a parte dos votos dada só ao partido foi de <strong>{pct1(legGeral[0]?.parte ?? 0)}</strong> em {legGeral[0]?.ano} a <strong>{pct1(legGeral[legGeral.length - 1]?.parte ?? 0)}</strong> em {legGeral[legGeral.length - 1]?.ano}.
          {legMun.length > 1 && <> Para vereador, {lista(legMun.map((l) => `${pct1(l.parte)} em ${l.ano}`))}.</>}
        </>}
        origem="TSE, votos por partido · deputados federal e estadual e vereador, 1º turno"
        acao={{ rotulo: "Ver o voto de legenda no mapa", href: "/mapa?ver=legenda#mapa" }}
        grafico={legenda.length > 0 && (
          <figure className="grafico grafico-legenda">
            <TelaLegenda />
            <LinhaTempo
              rotulosFim series={[
                { chave: "leg-dep", rotulo: "Deputados", pontos: legGeral.map((l) => ({ ano: l.ano, valor: l.parte })) },
                { chave: "leg-ver", rotulo: "Vereadores", pontos: legMun.map((l) => ({ ano: l.ano, valor: l.parte, municipal: true })), rotuloAbaixo: true },
              ].filter((s) => s.pontos.length > 0)}
              formato={pct1} piso={0} teto={Math.ceil(Math.max(...legenda.map((l) => l.parte)) * 1.3 * 100) / 100}
              descricao={`Parte dos votos dada só à legenda, nos seis estados: ${legenda.map((l) => `${l.ano}, ${pct1(l.parte)}`).join("; ")}.`}
            />
            <figcaption><LegendaFormas /></figcaption>
          </figure>
        )}
      />
    ),
    plenario: (
      <Secao
        id="plenario" fonte="TSE · eleitos titulares" titulo="Quem chega à Câmara é gente nova?" variante="secao--palco paleta-mapa"
        aviso={!plen0}
        resposta={estCamara.length > 1 && <>
          {sempreCaindo(estCamara) ? "Cada vez menos. " : ""}Na Câmara, os estreantes eram {deCada100(estCamara[0].parte)} de cada 100 eleitos em {estCamara[0].ano}; <strong>em {estCamara[estCamara.length - 1].ano}, {deCada100(estCamara[estCamara.length - 1].parte)}</strong>.
          {estAssembleia.length > 1 && <> Nas Assembleias dos seis estados, de {deCada100(estAssembleia[0].parte)} para {deCada100(estAssembleia[estAssembleia.length - 1].parte)}.</>}
        </>}
        explica={<>
          <p>Estreante é quem não tinha nenhuma vitória na base, de 1998 em diante e nestes seis estados. Não quer dizer sem carreira política.</p>
          {plen0 && plen0.faltam.length > 0 && <p>Em {plen0.ano}, {lista(plen0.faltam.map((u) => NOME_UF[u] ?? u))} ainda sem resultado na base: as cadeiras de lá não aparecem.</p>}
        </>}
        origem={`TSE, eleitos titulares · Câmara, só as cadeiras de ${UFS_PROJETO.join(", ")}`}
        acao={{ rotulo: "Abrir o plenário do Legislativo", href: "/legislativo" }}
        grafico={plenarios.length > 0 && (
          <>
          {estCamara.length > 1 && (
            <TendenciaEstreantes
              casas={[
                { rotulo: "Câmara (cadeiras dos seis estados)", pontos: estCamara },
                ...(estAssembleia.length > 1 ? [{ rotulo: "Assembleias", pontos: estAssembleia }] : []),
              ]}
              descricao={`Estreantes em cada 100 cadeiras. Câmara: ${estCamara.map((e) => `${e.ano}, ${deCada100(e.parte)}`).join("; ")}. Assembleias: ${estAssembleia.map((e) => `${e.ano}, ${deCada100(e.parte)}`).join("; ")}.`}
            />
          )}
          <Abas nome="plenario" legenda="Ano da eleição da Câmara" itens={plenarios.map((p) => ({
            rotulo: String(p.ano),
            conteudo: (
              <figure className="grafico">
                <MiniPlenario
                  ordem={p.ordem} centro={p.total} legendaCentro={`cadeiras · ${p.ano}`}
                  descricao={`Câmara dos Deputados, cadeiras dos seis estados eleitas em ${p.ano}: ${p.contagem.reeleito} reeleitos (círculo cheio), ${p.contagem.ja_eleito} que já tinham vencido outra eleição (meio cheio) e ${p.contagem.estreante} estreantes (vazado).`}
                />
                <LegendaRenovacao contagem={p.contagem} />
              </figure>
            ),
          }))} />
          </>
        )}
      />
    ),
    p10: (
      <Secao
        id="p10" fonte="TSE · candidaturas 1998–2026" titulo="Quanto dura uma carreira política?" variante="secao--larga secao--chao"
        aviso={!c10 || !cFim}
        resposta={c10 && cFim && <>De quem estreou eleito em {turma}, <strong>{deCada100(c10.candidato)} de cada 100 ainda disputavam eleições {c10.anos} anos depois</strong>, e {deCada100(c10.eleito)} ainda se elegiam. Depois de {cFim.anos} anos, eram {deCada100(cFim.candidato)} e {deCada100(cFim.eleito)}.</>}
        explica={<p>A turma de {turma} são as {inteiro(carreira.nEleitos + carreira.nNao)} pessoas cuja primeira candidatura na base foi nesse ano. Cada uma é seguida por um identificador interno, mesmo quando troca de partido ou de cargo.</p>}
        origem={`TSE, candidaturas de 1998 a 2026 · turma de ${turma}, titulares e vice-prefeito`}
        acao={{ rotulo: "Ver a carreira de um candidato", href: "/candidatos" }}
        grafico={carreira.eleitos.length > 1 && (
          <figure className="grafico">
            <CurvaCarreira
              series={[
                { chave: "ec", rotulo: "estreou eleito: ainda disputa", pts: carreira.eleitos, campo: "candidato" },
                { chave: "ee", rotulo: "estreou eleito: ainda se elege", pts: carreira.eleitos, campo: "eleito", tracejado: true },
                { chave: "nc", rotulo: "não se elegeu: ainda disputa", pts: carreira.naoEleitos, campo: "candidato" },
              ]}
              descricao={`De cada 100 pessoas da turma de ${turma}, quantas ainda disputavam e quantas ainda se elegiam a cada eleição depois da estreia. ${c10 ? `Quem estreou eleito: ${deCada100(c10.candidato)} ainda disputavam ${c10.anos} anos depois.` : ""}`}
            />
            <figcaption className="nota">De cada 100 pessoas da turma, anos depois da estreia.</figcaption>
          </figure>
        )}
      />
    ),
    p4: (
      <Secao
        id="p4" fonte="TSE e IBGE · Censo 2022" titulo="Os eleitos estudaram mais que a população?" variante="secao--dir"
        aviso={!instrucao}
        resposta={instrucao && <>Em {anoInst}, <strong>{deCada100(instrucao.eleitos[3])} de cada 100</strong> prefeitos e vereadores eleitos tinham curso superior completo. Na população de 18 anos ou mais, {deCada100(instrucao.populacao[3])}.</>}
        explica={<p>O grau dos eleitos é o que cada um declarou ao TSE no registro da candidatura; o da população vem do Censo 2022, nos quatro grupos que o IBGE publica.</p>}
        origem={`TSE, eleitos de ${anoInst ?? ""} (titulares) · IBGE, Censo 2022`}
        acao={{ rotulo: "Comparar município a município", href: "/mapa?ver=instrucao#mapa" }}
        grafico={instrucao && (
          <figure className="grafico">
            <BarrasPares eleitos={instrucao.eleitos} populacao={instrucao.populacao} rotulos={[`Eleitos em ${anoInst}`, "População de 18 anos ou mais"]}
              descricao={`De cada 100, por grau de instrução. Eleitos: ${instrucao.eleitos.map((v) => Math.round(v * 100)).join(", ")}. População: ${instrucao.populacao.map((v) => Math.round(v * 100)).join(", ")}; na ordem até fundamental incompleto, fundamental completo, médio completo e superior completo.`} />
          </figure>
        )}
      />
    ),
    p6: (
      <Secao
        id="p6" fonte="TSE · perfil do eleitorado" titulo="Quem vota está mais velho?" variante="secao--dir"
        aviso={idades.length < 2}
        resposta={id0 && idN && <>Em {id0.ano}, {deCada100(id0.jovens)} de cada 100 eleitores tinham de 16 a 29 anos e {deCada100(id0.idosos)}, 60 anos ou mais. <strong>Em {idN.ano}, eram {deCada100(idN.jovens)} e {deCada100(idN.idosos)}</strong>{(id0.jovens > id0.idosos) !== (idN.jovens > idN.idosos) ? ": as duas faixas trocaram de lugar" : ""}.</>}
        explica={<>
          {id0 && idN && <p>A idade média do eleitorado foi de {n(id0.media)} para {n(idN.media)} anos.</p>}
          {relIdade && <p>Município a município, a idade média do eleitorado e a dos vereadores votados em {anoVotados} têm {lerRelacao(relIdade.r)} (r = {relIdade.r.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}). É uma relação entre lugares, não entre pessoas: o voto é secreto.</p>}
        </>}
        origem="TSE, perfil do eleitorado de cada eleição · seis estados"
        acao={{ rotulo: "Ver a idade no mapa", href: "/mapa?ver=idade#mapa" }}
        grafico={idades.length > 1 && (
          <figure className="grafico">
            <LinhaTempo
              rotulosFim
              series={[
                { chave: "jovens", rotulo: "16 a 29 anos", pontos: idades.map((i) => ({ ano: i.ano, valor: i.jovens, municipal: i.ano % 4 === 0 })) },
                { chave: "idosos", rotulo: "60 anos ou mais", pontos: idades.map((i) => ({ ano: i.ano, valor: i.idosos, municipal: i.ano % 4 === 0 })) },
              ]}
              formato={pct0} piso={0.1} teto={0.3}
              descricao={`Parte do eleitorado por faixa de idade: ${idades.map((i) => `${i.ano}, ${pct0(i.jovens)} de 16 a 29 anos e ${pct0(i.idosos)} com 60 ou mais`).join("; ")}.`}
            />
            <figcaption><LegendaFormas /></figcaption>
          </figure>
        )}
      />
    ),
    p7: (
      <Secao
        id="p7" fonte="TSE · pesquisa BLS" titulo="Para que lado pendem os votos?" variante="secao--larga"
        aviso={!viesFed}
        explica={<>
          <p>Cada partido recebe uma nota de −100 (esquerda) a +100 (direita) numa pesquisa feita com parlamentares (Brazilian Legislative Surveys). O viés de um lugar é a média das notas dos partidos votados ali, pesada pelos votos.</p>
          <p>É o viés dos partidos votados, não o de cada eleitor.</p>
        </>}
        resposta={viesFed && <>Nos votos para deputado federal dos seis estados: {lista(viesFed.pontos.map((p) => `${fmtScore(p.score)} em ${p.ano} (${ROTULO_FAIXA[faixaVies(p.score)].toLowerCase()})`))}.</>}
        origem="TSE, votos por partido, 1º turno · notas da pesquisa BLS de cada ano"
        acao={{ rotulo: "Ver o viés no mapa", href: "/mapa?ver=vies#mapa" }}
        grafico={seriesVies.length > 0 && (
          <figure className="grafico">
            <ReguaVies series={seriesVies} formato={fmtScore}
              descricao={`Viés dos votos nos seis estados, de −100 a +100. ${seriesVies.map((s) => `${s.cargo}: ${s.pontos.map((p) => `${p.ano}, ${fmtScore(p.score)}`).join("; ")}`).join(". ")}.`} />
          </figure>
        )}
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
          {abst ? (
            <h1 id="h-abertura">
              <span className="manchete-num"><Rolar valor={deCada100(abst.ultimo.taxa)} /></span>
              <span className="manchete-resto">de cada 100 eleitores dos seis estados não foram votar em {abst.ultimo.ano}.</span>
              <span className="etiqueta-fonte">TSE · 1º turno · {abst.ultimo.ano}</span>
            </h1>
          ) : (
            <h1 id="h-abertura"><span className="manchete-resto">As eleições de seis estados, de 1998 a 2026, em perguntas.</span></h1>
          )}
          <p className="abertura-lead">
            {abst && <>São <strong>{inteiro(abst.ultimo.abstencoes)}</strong> pessoas aptas que não apareceram no 1º turno. </>}
            Esta página responde, com os dados abertos do TSE, às perguntas que vêm depois: quem falta, quanto custa uma cadeira, quem se elege e quanto dura uma carreira. Cada tecla da urna é uma pergunta; Confirma procura a sua cidade.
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
