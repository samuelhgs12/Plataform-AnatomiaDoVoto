// Os gráficos da página inicial: componentes de servidor, sem JavaScript. Recebem números prontos de src/lib/inicio.ts
// e só desenham. Cada um tem role="img" e uma descrição em palavras; nenhum depende só de cor (forma, rótulo ou
// posição carregam a mesma informação). As animações de entrada moram em app/inicio.css, atrás de
// prefers-reduced-motion, e partem do estado já visível.
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { caminho, escala, espalhar } from "@/lib/grafico";
import { hemiciclo, FAIXAS_VIES, type Faixa, type Renovacao } from "@/lib/legislativo";
import { NIVEIS } from "@/lib/instrucao";
import { EXEMPLOS_PROPAGANDA, ladoProporcional, ROTULO_PROPAGANDA, TIPOS_PROPAGANDA, type CarreiraExtremo, type GrupoDestino, type Inclinacao, type TipoPropaganda } from "@/lib/inicio";


const css = (o: Record<string, string | number>) => o as CSSProperties;


// ---------- Linha do tempo (abstenção, voto de legenda, idade) ----------

export interface SerieLinha { chave: string; rotulo: string; pontos: { ano: number; valor: number; municipal?: boolean }[]; rotuloAbaixo?: boolean }

/**
 * Uma ou mais séries no tempo. Ano municipal = círculo, ano geral = quadrado (a forma, não só a cor, diz o tipo de
 * eleição). Cada ponto tem o valor escrito, que aparece ao passar o mouse ou focar; o primeiro e o último ficam sempre.
 */
export function LinhaTempo({ series, formato, descricao, teto, piso = 0, rotulosFim = false, todosValores = false, largura = 640, altura = 380 }: {
  series: SerieLinha[]; formato: (v: number) => string; descricao: string; teto?: number; piso?: number; rotulosFim?: boolean;
  /** o valor escrito em todos os pontos, não só no primeiro e no último (séries curtas) */
  todosValores?: boolean;
  /** o tamanho do desenho (viewBox): menor quando o gráfico ocupa uma coluna estreita, para o texto não encolher */
  largura?: number; altura?: number;
}) {
  const L = largura, A = altura, m = { e: 16, d: rotulosFim ? 120 : 28, c: 34, b: 34 };
  const anos = [...new Set(series.flatMap((s) => s.pontos.map((p) => p.ano)))].sort((a, b) => a - b);
  const max = teto ?? Math.max(...series.flatMap((s) => s.pontos.map((p) => p.valor))) * 1.15;
  const x = escala(anos[0], anos[anos.length - 1], m.e + 8, L - m.d);
  const y = escala(piso, max, A - m.b, m.c);
  return (
    <svg className="linha-tempo" viewBox={`0 0 ${L} ${A}`} role="img" aria-label={descricao}>
      <line className="lt-base" x1={m.e} x2={L - m.d + 8} y1={A - m.b} y2={A - m.b} />
      {anos.map((a) => <text key={a} className="lt-ano" x={x(a)} y={A - 10} textAnchor="middle">{a}</text>)}
      {series.map((s, k) => {
        const pts = s.pontos.map((p) => ({ x: x(p.ano), y: y(p.valor) }));
        const ult = s.pontos[s.pontos.length - 1];
        return (
          <g key={s.chave} className={`lt-serie lt-${s.chave}`}>
            <path className="desenha lt-traco" d={caminho(pts)} pathLength={1} style={css({ "--atraso": `${k * 250}ms` })} />
            {s.pontos.map((p, i) => {
              const fixo = todosValores || i === 0 || i === s.pontos.length - 1;
              return (
                <g key={p.ano} className={`lt-ponto surge${fixo ? " fixo" : ""}`} tabIndex={0} style={css({ "--i": i })}>
                  <title>{`${s.rotulo}, ${p.ano}: ${formato(p.valor)}`}</title>
                  {p.municipal ? <circle cx={x(p.ano)} cy={y(p.valor)} r={6} /> : <rect x={x(p.ano) - 5.5} y={y(p.valor) - 5.5} width={11} height={11} rx={1.5} />}
                  <text x={x(p.ano)} y={s.rotuloAbaixo ? y(p.valor) + 24 : y(p.valor) - 14} textAnchor="middle">{formato(p.valor)}</text>
                </g>
              );
            })}
            {rotulosFim && <text className="lt-rotulo surge" x={x(ult.ano) + 14} y={y(ult.valor) + 5}>{s.rotulo}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** Legenda das formas da LinhaTempo. */
export function LegendaFormas() {
  return (
    <p className="legenda-formas" aria-hidden="true">
      <span><svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" /></svg>eleição municipal</span>
      <span><svg viewBox="0 0 12 12"><rect x="1" y="1" width="10" height="10" rx="1.5" /></svg>eleição geral</span>
    </p>
  );
}

// ---------- P1: quadrados com área proporcional ao custo por vaga ----------

export function QuadradosCusto({ itens, descricao }: { itens: { cargo: string; ano: number; valor: string; bruto: number }[]; descricao: string }) {
  const maior = Math.max(...itens.map((i) => i.bruto));
  return (
    <ol className="quadrados" role="img" aria-label={descricao}>
      {itens.map((i, k) => {
        const lado = ladoProporcional(i.bruto, maior, 100);
        return (
          <li key={`${i.cargo}-${i.ano}`} style={css({ "--i": k })}>
            <span className="quadrado-caixa"><i className="quadrado" style={css({ "--lado": `${Math.max(lado, 1.2)}%` })} /></span>
            <b>{i.valor}</b>
            <span>{i.cargo} <small>{i.ano}</small></span>
          </li>
        );
      })}
    </ol>
  );
}

// ---------- P2: a escada do patrimônio ----------

/** Uma coluna da escada: a taxa (eleitos de cada 100) e, se houver, a mesma taxa num recorte (a marca sobre a barra). */
export interface ColunaEscada { chave: string; rotulo: string; taxa: number; recorte?: number | null; ponta?: "base" | "topo"; aParte?: boolean }

/**
 * A escada da pergunta 2: uma coluna por grupo de patrimônio, de quem declarou menos (esquerda) a quem declarou mais
 * (direita); quem não declarou bens fica à parte, no fim, porque declarar zero não quer dizer ser o mais pobre. As duas
 * pontas ganham cor e o número maior; a marca (traço) é o recorte sem quem já tinha o cargo.
 */
export function Escada({ colunas, eixo, marca, descricao }: { colunas: ColunaEscada[]; eixo: [string, string]; marca?: string; descricao: string }) {
  const max = Math.max(...colunas.flatMap((c) => [c.taxa, c.recorte ?? 0]), 0.01);
  const principais = colunas.filter((c) => !c.aParte), aParte = colunas.filter((c) => c.aParte);
  // a pilha tem a altura do maior entre a barra e a marca: o número fica sempre acima dos dois
  const coluna = (c: ColunaEscada, k: number) => {
    const topo = Math.max(c.taxa, c.recorte ?? 0, 0.0001);
    return (
      <li key={c.chave} className={`ini-degrau${c.ponta ? ` ponta-${c.ponta}` : ""}${c.aParte ? " sem-bens" : ""}`} style={css({ "--h": `${(topo / max) * 100}%`, "--i": k })}>
        <span className="ini-degrau-valor">{Math.round(c.taxa * 100)}</span>
        <span className="ini-degrau-pilha">
          <span className="ini-degrau-barra" style={css({ "--hb": `${(c.taxa / topo) * 100}%` })}>
            {c.recorte != null && <i className="ini-degrau-marca" style={css({ "--m": `${(c.recorte / Math.max(c.taxa, 0.0001)) * 100}%` })}><em>{Math.round(c.recorte * 100)}</em></i>}
          </span>
        </span>
        <span className="ini-degrau-rotulo">{c.rotulo}</span>
      </li>
    );
  };
  return (
    <div className="escada" role="img" aria-label={descricao} style={css({ "--n": principais.length, "--p": aParte.length })}>
      <ol>
        {principais.map(coluna)}
        {aParte.map((c, k) => coluna(c, principais.length + k))}
      </ol>
      <p className="escada-eixo" aria-hidden="true"><span>{eixo[0]}</span><span>{eixo[1]}</span>{aParte.length > 0 && <span className="escada-eixo-aparte">à parte</span>}</p>
      {marca && <p className="escada-legenda" aria-hidden="true"><span className="escada-l-barra">todos os candidatos</span><span className="escada-l-marca">{marca}</span></p>}
    </div>
  );
}

// ---------- P8: de onde vem o dinheiro ----------

export function BarrasFundos({ grupos, descricao }: { grupos: { rotulo: string; parte: number }[]; descricao: string }) {
  return (
    <div role="img" aria-label={descricao}>
    <p className="bf-chaves" aria-hidden="true"><span className="bf-c-pub">De cada R$ 100: fundos públicos</span><span className="bf-c-priv">privados</span></p>
    <ul className="barras-fundos">
      {grupos.map((g, k) => (
        <li key={g.rotulo} style={css({ "--p": g.parte, "--i": k })}>
          <span className="bf-rotulo">{g.rotulo}</span>
          <span className="bf-barra">
            <span className="bf-pub"><b>{Math.round(g.parte * 100)}</b></span>
            <span className="bf-priv"><b>{100 - Math.round(g.parte * 100)}</b></span>
          </span>
        </li>
      ))}
    </ul>
    </div>
  );
}

/** Dois quadrados de área proporcional: o candidato típico eleito e o não eleito. */
export function TipicosQuadrados({ eleito, naoEleito, rotulos, descricao }: { eleito: number; naoEleito: number; rotulos: [string, string]; descricao: string }) {
  const lado = (v: number) => ladoProporcional(v, Math.max(eleito, naoEleito), 100);
  return (
    <div className="tipicos" role="img" aria-label={descricao}>
      <figure><i style={css({ "--lado": `${lado(eleito)}%` })} /><figcaption>{rotulos[0]}</figcaption></figure>
      <figure><i style={css({ "--lado": `${Math.max(lado(naoEleito), 2)}%` })} /><figcaption>{rotulos[1]}</figcaption></figure>
    </div>
  );
}

// ---------- P9: a propaganda de cada cargo (de cada R$ 100 gastos com propaganda) ----------

export interface LinhaBarraPropaganda {
  chave: string; cargo: string; ano: number;
  /** ao lado do ano (ex.: "11 campanhas", quando são poucas) */ nota?: string;
  segmentos: { tipo: TipoPropaganda; de100: number; numero: boolean; estreito: boolean }[];
  /** a parte da propaganda no gasto total, já formatada */ parte: string;
}

/**
 * Uma barra por cargo, dividida nos três tipos na mesma ordem; o número fica dentro do pedaço quando cabe (o valor de
 * todos está na descrição). À direita, quanto a propaganda pesou no gasto total. A legenda diz o que cada tipo reúne.
 */
export function BarrasPropaganda({ linhas, cabeca, colunaParte, descricao }: { linhas: LinhaBarraPropaganda[]; cabeca: string; colunaParte: string; descricao: string }) {
  return (
    <div className="barras-prop">
      <div role="img" aria-label={descricao}>
        <p className="pb-cabeca" aria-hidden="true"><span /><span>{cabeca}</span><span>{colunaParte}</span></p>
        {linhas.map((l, k) => (
          <div key={l.chave} className="pb-linha" aria-hidden="true" style={css({ "--i": k })}>
            <span className="pb-rotulo"><b>{l.cargo}</b><small>{l.ano}{l.nota ? ` · ${l.nota}` : ""}</small></span>
            <span className="pb-barra">
              {l.segmentos.filter((s) => s.de100 > 0).map((s) => (
                <span key={s.tipo} className={`pb-seg pb-${s.tipo}${s.estreito ? " estreito" : ""}`} style={css({ "--p": s.de100 })}>{s.numero && <b>{s.de100}</b>}</span>
              ))}
            </span>
            <b className="pb-parte">{l.parte}</b>
          </div>
        ))}
      </div>
      <ul className="pb-legenda">
        {TIPOS_PROPAGANDA.map((t) => (
          <li key={t}><i className={`pb-${t}`} aria-hidden="true" /><span><b>{ROTULO_PROPAGANDA[t]}</b>: {EXEMPLOS_PROPAGANDA[t]}</span></li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Inclinação: uma linha por tipo ligando as eleições de um cargo. Internet e rádio, TV e vídeo em cor; o impresso, que
 * pouco muda, em cinza. O valor e o nome ficam nas pontas (sem legenda à parte); o círculo marca onde a internet passa
 * rádio, TV e vídeo, e a nota embaixo diz entre quais eleições.
 */
export function InclinacaoPropaganda({ dados, cruzamento, descricao }: { dados: Inclinacao; cruzamento: string | null; descricao: string }) {
  const L = 720, A = dados.base + 40;
  const ultimo = dados.anos[dados.anos.length - 1];
  return (
    <div className="inclinacao">
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={descricao}>
        {dados.anos.map((a) => (
          <g key={a.ano}>
            <line className="inc-guia" x1={a.x} x2={a.x} y1={dados.topo} y2={dados.base} />
            <text className="inc-ano" x={a.x} y={dados.base + 26} textAnchor="middle">{a.ano}</text>
          </g>
        ))}
        <line className="inc-base" x1={dados.anos[0].x} x2={ultimo.x} y1={dados.base} y2={dados.base} />
        {dados.linhas.map((l) => (
          <g key={l.tipo} className={`inc-linha pb-${l.tipo}`}>
            <path d={caminho(l.pontos)} />
            {l.pontos.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={5.5}><title>{`${ROTULO_PROPAGANDA[l.tipo]}, ${dados.anos[i].ano}: R$ ${p.v} de cada R$ 100`}</title></circle>
            ))}
            <text x={dados.anos[0].x - 14} y={l.yInicio + 5} textAnchor="end">R$ {l.pontos[0].v}</text>
            <text x={ultimo.x + 14} y={l.yFim + 5}>R$ {l.pontos[l.pontos.length - 1].v} <tspan className="inc-nome">{ROTULO_PROPAGANDA[l.tipo]}</tspan></text>
          </g>
        ))}
        {dados.cruzamento && <circle className="inc-cruza" cx={dados.cruzamento.x} cy={dados.cruzamento.y} r={11} />}
      </svg>
      {dados.cruzamento && cruzamento && (
        <p className="inc-nota"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg>{cruzamento}</p>
      )}
    </div>
  );
}

// ---------- P5: a tela da urna no voto de legenda ----------

/** A tela da urna com as casas do número: no voto de legenda, só as duas do partido são digitadas. Sem número real. */
export function TelaLegenda() {
  return (
    <div className="tela-urna" aria-hidden="true">
      <p>Deputado estadual</p>
      <div className="tela-casas">
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < 2 ? "cheia" : "vazia"} style={css({ "--i": i })} />)}
      </div>
      <p className="tela-pe">2 primeiros números: o partido · <b>CONFIRMA</b></p>
    </div>
  );
}

// ---------- Legislativo: mini-hemiciclo por renovação ----------

/** A metade esquerda da cadeira, pintada: "já tinha vencido outra eleição". */
const MEIA = "M0 -0.82A0.82 0.82 0 0 0 0 0.82Z";
const FORMA: Record<Renovacao, string> = { reeleito: "cheio", ja_eleito: "meio", estreante: "vazado" };

export function MiniPlenario({ ordem, descricao, centro, legendaCentro }: { ordem: Renovacao[]; descricao: string; centro: ReactNode; legendaCentro: string }) {
  const { pontos, raio } = hemiciclo(ordem.length);
  const R = 300, r = raio * R, folga = r + 6;
  return (
    <div className="mini-plenario">
      <svg viewBox={`${-R - folga} ${-R - folga} ${2 * R + 2 * folga} ${R + 2 * folga}`} role="img" aria-label={descricao}>
        {pontos.map((p, i) => {
          const f = FORMA[ordem[i]];
          return (
            <g key={i} className={`cadeira ${f}`} transform={`translate(${(p.x * R).toFixed(1)} ${(p.y * R).toFixed(1)}) scale(${r.toFixed(2)})`} style={css({ "--i": i })}>
              <circle r={0.82} className="cadeira-aro" />
              {f === "cheio" ? <circle r={0.82} className="cadeira-miolo" /> : f === "meio" ? <path d={MEIA} className="cadeira-miolo" /> : null}
            </g>
          );
        })}
        <text className="mp-numero" x={0} y={-34} textAnchor="middle">{centro}</text>
        <text className="mp-legenda" x={0} y={-8} textAnchor="middle">{legendaCentro}</text>
      </svg>
    </div>
  );
}

/** A legenda das três formas, com as contagens (a mesma informação do desenho, por escrito). */
export function LegendaRenovacao({ contagem }: { contagem: Record<Renovacao, number> }) {
  const itens: { r: Renovacao; rotulo: string; nota: string }[] = [
    { r: "reeleito", rotulo: "reeleitos", nota: "venceram para a mesma casa na eleição anterior" },
    { r: "ja_eleito", rotulo: "já tinham vencido", nota: "outra eleição na base, desde 1998" },
    { r: "estreante", rotulo: "estreantes", nota: "nenhuma vitória na base" },
  ];
  return (
    <ul className="legenda-renovacao">
      {itens.map((i) => (
        <li key={i.r}>
          <svg viewBox="-1 -1 2 2" aria-hidden="true" className={`cadeira ${FORMA[i.r]}`}>
            <circle r={0.82} className="cadeira-aro" />
            {i.r === "reeleito" ? <circle r={0.82} className="cadeira-miolo" /> : i.r === "ja_eleito" ? <path d={MEIA} className="cadeira-miolo" /> : null}
          </svg>
          <b>{contagem[i.r]}</b> {i.rotulo} <small>{i.nota}</small>
        </li>
      ))}
    </ul>
  );
}

// ---------- P10: o destino de 100 eleitos ----------

/**
 * A grade de 100 da pergunta 10: cada quadrado é um eleito, na ordem dos grupos (reeleitos primeiro, em laranja). A
 * legenda escreve o número de cada grupo; os grupos também se distinguem pela forma (cheio, vazado, hachurado).
 */
export function GradeDestino({ grupos, descricao }: { grupos: { grupo: GrupoDestino; rotulo: string; de100: number }[]; descricao: string }) {
  const celulas = grupos.flatMap((g) => Array<GrupoDestino>(g.de100).fill(g.grupo));
  return (
    <div className="grade-tipos grade-destino">
      <div className="grade-tipos-celulas" role="img" aria-label={descricao}>
        {celulas.map((g, i) => <i key={i} className={`gd-${g}`} style={css({ "--i": i })} />)}
      </div>
      <ul className="grade-tipos-legenda">
        {grupos.map((g) => (
          <li key={g.grupo}><i className={`gd-${g.grupo}`} aria-hidden="true" /><b>{g.de100}</b> {g.rotulo}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * As carreiras dos extremos, uma linha por pessoa: uma casa por eleição da base, cheia quando venceu, vazada quando
 * perdeu e só um ponto quando não disputou. O nome leva ao perfil, onde a mesma carreira aparece em detalhe.
 */
export function LinhasCarreira({ pessoas, legenda = true }: { pessoas: CarreiraExtremo[]; legenda?: boolean }) {
  const anos = pessoas[0]?.anos.map((a) => a.ano) ?? [];
  return (
    <div className="linhas-carreira">
      <ol>
        {pessoas.map((p, k) => (
          <li key={p.id} style={css({ "--i": k })}>
            <Link className="lc-quem" href={`/candidato/${p.id}`}><b>{p.nome}</b> <small>{p.uf}</small></Link>
            <span className="lc-casas" style={css({ "--n": anos.length })} role="img"
              aria-label={`${p.nome} (${p.uf}), de ${anos[0]} a ${anos.at(-1)}: ${p.disputas} eleições disputadas, ${p.mandatos} vencidas. ${p.anos.filter((a) => a.cargo).map((a) => `${a.ano}, ${a.cargo}, ${a.eleito ? "eleito" : "não eleito"}`).join("; ")}.`}>
              {p.anos.map((a, i) => (
                <i key={a.ano} className={a.eleito === null ? "lc-fora" : a.eleito ? "lc-venceu" : "lc-perdeu"} style={css({ "--j": i })} title={`${a.ano}: ${a.cargo ? `${a.cargo}, ${a.eleito ? "eleito" : "não eleito"}` : "não disputou"}`} />
              ))}
            </span>
          </li>
        ))}
      </ol>
      <p className="lc-eixo" aria-hidden="true"><span /><span className="lc-anos" style={css({ "--n": anos.length })}><span>{anos[0]}</span><span>{anos.at(-1)}</span></span></p>
      {legenda && <p className="lc-legenda" aria-hidden="true"><span><i className="lc-venceu" />venceu</span><span><i className="lc-perdeu" />perdeu</span><span><i className="lc-fora" />não disputou</span></p>}
    </div>
  );
}

// ---------- P4: graus de instrução, eleitos × população ----------

/** Os graus lado a lado; `destaque` (o índice do grau) pinta a barra dos eleitos daquele grau na cor de destaque. */
export function BarrasPares({ eleitos, populacao, descricao, rotulos, destaque }: { eleitos: number[]; populacao: number[]; descricao: string; rotulos: [string, string]; destaque?: number }) {
  return (
    <div className="barras-pares" role="img" aria-label={descricao}>
      <p className="bp-chaves" aria-hidden="true"><span className="bp-e">{rotulos[0]}</span><span className="bp-p">{rotulos[1]}</span></p>
      <ol>
        {NIVEIS.map((n, i) => (
          <li key={n.nivel} className={i === destaque ? "bp-destaque" : undefined} style={css({ "--i": i })}>
            <span className="bp-nivel">{n.rotulo}</span>
            <span className="bp-linha bp-e" style={css({ "--p": eleitos[i] })}><i /><b>{Math.round(eleitos[i] * 100)}</b></span>
            <span className="bp-linha bp-p" style={css({ "--p": populacao[i] })}><i /><b>{Math.round(populacao[i] * 100)}</b></span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------- P7: para que lado pendem os votos, faixa a faixa ----------

/**
 * Uma barra de 100% por eleição, as cinco faixas de viés da esquerda para a direita nas cores do mapa (`--vi-*`), com a
 * parte de cada uma escrita dentro do trecho (quando cabe; a descrição tem todas). Entre duas barras, uma faixa
 * translúcida liga o trecho da mesma faixa de um ano ao outro: o que encolhe ou cresce aparece como um funil.
 */
export function BarrasFaixas({ anos, formato, descricao }: {
  anos: { ano: number; partes: Record<Faixa, number> }[]; formato: (v: number) => string; descricao: string;
}) {
  const L = 700, e = 58, barra = 40, vao = 58;
  const largura = L - e;
  const trechos = anos.map((a) => {
    let x = e;
    return FAIXAS_VIES.map((f) => { const w = a.partes[f.id] * largura, t = { id: f.id, x, w, p: a.partes[f.id] }; x += w; return t; });
  });
  const y = (i: number) => i * (barra + vao);
  const A = y(anos.length - 1) + barra;
  return (
    <div className="barras-faixas">
      <ul className="bf-legenda" aria-hidden="true">
        {FAIXAS_VIES.map((f) => <li key={f.id}><i className={`bf-cor v-${f.id}`} />{f.rotulo}</li>)}
      </ul>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={descricao}>
        <g className="bf-ligacoes">
          {trechos.slice(1).map((t, i) => t.map((b, k) => {
            const a = trechos[i][k], y0 = y(i) + barra, y1 = y(i + 1);
            return <path key={`${i}-${b.id}`} className={`v-${b.id}`} d={`M${a.x},${y0} L${a.x + a.w},${y0} L${b.x + b.w},${y1} L${b.x},${y1} Z`} />;
          }))}
        </g>
        {anos.map((a, i) => (
          <g key={a.ano} className="bf-ano">
            <text className="bf-rotulo-ano" x={0} y={y(i) + barra / 2 + 5.5}>{a.ano}</text>
            <g className="bf-barra" style={css({ "--i": i })}>
              {trechos[i].map((b) => (
                <g key={b.id} className={`bf-trecho v-${b.id}`}>
                  <rect x={b.x} y={y(i)} width={Math.max(0, b.w - 2)} height={barra} />
                  {b.w >= 26 && <text className={b.w < 44 ? "estreito" : undefined} x={b.x + (b.w - 2) / 2} y={y(i) + barra / 2 + 5} textAnchor="middle">{formato(b.p)}</text>}
                </g>
              ))}
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

// ---------- P6: idade × viés, um ponto por grupo na escala da seção 7 ----------

/**
 * Um ponto por linha (o viés médio do grupo) sobre as cinco faixas da seção 7, na escala fixa de −100 a +100: dois
 * gráficos lado a lado ficam comparáveis porque as posições já vêm de `posicaoNaEscala`. Embaixo, um colchete do menor
 * ao maior ponto com a distância escrita. O rótulo de cada linha é texto; o valor vai ao lado do ponto.
 */
export function PontosVies({ cabeca, linhas, amplitude, formato, descricao }: {
  /** o que os rótulos das linhas são (o título da coluna da esquerda) */
  cabeca: string;
  linhas: { chave: string; rotulo: string; sub?: string; vies: number; posicao: number }[];
  amplitude: { de: number; ate: number; texto: string };
  formato: (v: number) => string; descricao: string;
}) {
  return (
    <div className="pontos-vies" role="img" aria-label={descricao}>
      <div className="pv-linha pv-cabeca" aria-hidden="true">
        <span className="pv-cabeca-rotulo">{cabeca}</span>
        <div>{FAIXAS_VIES.map((f) => <span key={f.id}>{f.rotulo}<small>{f.de} a {f.ate}</small></span>)}</div>
      </div>
      {linhas.map((l, i) => (
        <div key={l.chave} className="pv-linha" aria-hidden="true">
          <span className="pv-rotulo">{l.rotulo}{l.sub && <small>{l.sub}</small>}</span>
          <div className="pv-trilho">
            {FAIXAS_VIES.map((f) => <i key={f.id} className="rv-faixa" />)}
            <i className="rv-zero" />
            <span className="pv-ponto" style={css({ "--x": l.posicao, "--i": i })}><b>{formato(l.vies)}</b></span>
          </div>
        </div>
      ))}
      <div className="pv-linha pv-pe" aria-hidden="true">
        <span />
        <div className="pv-escala">
          <span className="pv-colchete" style={css({ "--de": amplitude.de, "--ate": amplitude.ate })}><b>{amplitude.texto}</b></span>
        </div>
      </div>
    </div>
  );
}

// ---------- P3: a abstenção por porte da cidade, eleição a eleição ----------

/**
 * Uma linha por porte de cidade, de 2018 a 2026, num eixo que não começa no zero mas tem a escala escrita (as marcas de
 * 2 em 2 pontos). Só as pontas têm destaque: a cidade pequena em laranja e a grande na cor do texto, mais grossas, com
 * o valor em cada ponto; as do meio são finas, em ardósia, sem pontos. Sob cada ano, o tipo da eleição. No fim de cada
 * linha, o rótulo na cor dela, com o último valor e o número de cidades (sem legenda à parte), afastado dos vizinhos
 * por `espalhar` quando os valores ficam perto.
 */
export function LinhasPorte({ series, eixo, formato, descricao }: {
  series: { porte: number; rotulo: string; municipios: number; destaque: boolean; pontos: { ano: number; valor: number; municipal: boolean }[] }[];
  eixo: { de: number; ate: number; marcas: number[] }; formato: (v: number) => string; descricao: string;
}) {
  const L = 1000, A = 400, m = { e: 50, d: 300, c: 24, b: 60 };
  const anos = [...new Set(series.flatMap((s) => s.pontos.map((p) => p.ano)))].sort((a, b) => a - b);
  const x = escala(anos[0], anos[anos.length - 1], m.e + 40, L - m.d);
  const y = escala(eixo.de, eixo.ate, A - m.b, m.c);
  const destaques = series.filter((s) => s.destaque);
  // o valor fica acima do ponto quando é o maior entre as linhas destacadas naquele ano, e abaixo quando é o menor
  const acima = (s: (typeof series)[number], ano: number, v: number) =>
    destaques.every((o) => o === s || (o.pontos.find((p) => p.ano === ano)?.valor ?? -1) <= v);
  const fins = series.map((s) => s.pontos[s.pontos.length - 1]);
  const yRotulo = espalhar(fins.map((p) => y(p.valor)), 22, m.c + 6, A - m.b - 6);
  const ordem = [...series].sort((a, b) => Number(a.destaque) - Number(b.destaque));   // as destacadas por cima
  return (
    <svg className="linhas-porte" viewBox={`0 0 ${L} ${A}`} role="img" aria-label={descricao}>
      {eixo.marcas.map((v) => (
        <g key={v} className="lp-marca">
          <line x1={m.e} x2={L - m.d + 10} y1={y(v)} y2={y(v)} />
          <text x={m.e - 10} y={y(v) + 4.5} textAnchor="end">{`${Math.round(v * 100)}%`}</text>
        </g>
      ))}
      {anos.map((a) => (
        <g key={a} className="lp-ano">
          <text x={x(a)} y={A - m.b + 24} textAnchor="middle">{a}</text>
          <text className="lp-tipo" x={x(a)} y={A - m.b + 42} textAnchor="middle">{a % 4 === 0 ? "municipal" : "geral"}</text>
        </g>
      ))}
      {ordem.map((s, k) => {
        const pts = s.pontos.map((p) => ({ x: x(p.ano), y: y(p.valor) }));
        const fim = { ...pts[pts.length - 1], valor: s.pontos[s.pontos.length - 1].valor }, iRot = series.indexOf(s), yr = yRotulo[iRot];
        return (
          <g key={s.porte} className={`lp-serie lp-p${s.porte}${s.destaque ? " destaque" : ""}`}>
            <path className="desenha lp-traco" d={caminho(pts)} pathLength={1} style={css({ "--atraso": `${k * 200}ms` })} />
            {s.destaque && s.pontos.map((p, i) => {
              const sobe = acima(s, p.ano, p.valor), ultimo = i === s.pontos.length - 1;
              return (
                <g key={p.ano} className="lp-ponto surge" style={css({ "--i": i })}>
                  <circle cx={x(p.ano)} cy={y(p.valor)} r={6} />
                  {!ultimo && <text x={x(p.ano)} y={sobe ? y(p.valor) - 13 : y(p.valor) + 23} textAnchor="middle">{formato(p.valor)}</text>}
                </g>
              );
            })}
            {Math.abs(yr - fim.y) > 3 && <line className="lp-guia" x1={fim.x + 10} y1={fim.y} x2={fim.x + 26} y2={yr} />}
            <text className="lp-rotulo surge" x={fim.x + 32} y={yr + 5}>
              <tspan className="lp-nome">{s.rotulo}</tspan>
              <tspan className="lp-valor" dx={8}>{formato(fim.valor)}</tspan>
              <tspan className="lp-n" dx={8}>{`${s.municipios.toLocaleString("pt-BR")} cidades`}</tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * O exemplo do cartão da P3: duas barras do mesmo eixo, eleitores e adultos, com o número escrito sobre cada uma.
 * A primeira em marinho, a segunda em ardósia; o texto diz qual é qual, não a cor.
 */
export function BarrasExemplo({ itens, descricao }: { itens: { chave: string; valor: number; texto: ReactNode }[]; descricao: string }) {
  const max = Math.max(...itens.map((i) => i.valor), 1);
  return (
    <div className="barras-exemplo" role="img" aria-label={descricao}>
      {itens.map((it, k) => (
        <div key={it.chave} className={`be-linha be-${it.chave}`} style={css({ "--p": it.valor / max, "--i": k })} aria-hidden="true">
          <p>{it.texto}</p>
          <span className="be-barra" />
        </div>
      ))}
    </div>
  );
}

// ---------- P5: a parte do voto de cada partido que foi só para a legenda ----------

/**
 * Uma barra por partido, da maior para a menor, na mesma escala em todos os anos (`escala`), todas na mesma cor neutra:
 * a ordem vem só dos dados. Ao lado, o valor da barra e um texto pequeno de apoio. Com `media`, uma linha tracejada a
 * marca em todas as linhas.
 */
export function BarrasProporcao({ itens, escala, media, mediaTexto, descricao }: {
  itens: { partido: string; proporcao: number; valor: string; volume: string; sinal: boolean }[];
  escala: number; media?: number; mediaTexto?: string; descricao: string;
}) {
  return (
    <div className={`barras-legenda${media === undefined ? " sem-media" : ""}`} role="img" aria-label={descricao} style={css({ "--m": (media ?? 0) / escala })}>
      {mediaTexto && <p className="bl-chaves" aria-hidden="true"><span className="bl-chave-media">{mediaTexto}</span></p>}
      <ol aria-hidden="true">
        {itens.map((b, k) => (
          <li key={b.partido} style={css({ "--p": b.proporcao / escala, "--i": k })}>
            <b className="bl-sigla">{b.partido}{b.sinal && <sup>*</sup>}</b>
            <span className="bl-trilho"><i /></span>
            <span className="bl-valor"><b>{b.valor}</b> <small>{b.volume}</small></span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------- plenário: estreantes ano a ano ----------

export function TendenciaEstreantes({ casas, descricao }: { casas: { rotulo: string; pontos: { ano: number; parte: number }[] }[]; descricao: string }) {
  const max = Math.max(...casas.flatMap((c) => c.pontos.map((p) => p.parte)), 0.0001);
  let k = 0;
  return (
    <div className="tendencia-estreantes" role="img" aria-label={descricao}>
      {casas.map((c) => (
        <div key={c.rotulo} className="te-casa">
          <p>{c.rotulo}</p>
          <ol>
            {c.pontos.map((p) => (
              <li key={p.ano} style={css({ "--p": p.parte / max, "--i": k++ })}>
                <span className="te-ano">{p.ano}</span>
                <span className="te-trilho"><i /></span>
                <b>{Math.round(p.parte * 100)}</b>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="te-nota">estreantes em cada 100 cadeiras</p>
    </div>
  );
}

const n1 = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// ---------- P1: o mesmo grupo em dois painéis (por vaga e por eleitor) ----------

/**
 * Uma linha por grupo (porte da cidade ou estado) e dois painéis na mesma ordem: à esquerda a barra do gasto por vaga,
 * à direita o ponto do gasto por eleitor, com a faixa em que fica a maioria das cidades (quando houver). O contraste
 * entre os dois lados é a leitura: o que sobe muito num pode descer no outro.
 */
export function DoisPaineis({ linhas, titulos, descricao }: {
  linhas: { chave: string; rotulo: string; sub?: string; a: number; aTexto: string; b: number; bTexto: string; faixa?: [number, number] }[];
  titulos: [string, string]; descricao: string;
}) {
  const maxA = Math.max(...linhas.map((l) => l.a), 1e-9);
  const maxB = Math.max(...linhas.map((l) => l.faixa?.[1] ?? l.b), 1e-9) * 1.04;
  return (
    <div className="dois-paineis" role="img" aria-label={descricao}>
      <div className="dp-linha dp-cabeca" aria-hidden="true"><span /><b>{titulos[0]}</b><b>{titulos[1]}</b></div>
      <ol>
        {linhas.map((l, k) => {
          const pa = l.a / maxA;
          return (
            <li key={l.chave} className="dp-linha" style={css({ "--i": k })}>
              <span className="dp-rotulo">{l.rotulo}{l.sub && <small>{l.sub}</small>}</span>
              <span className={`dp-barra${pa > 0.7 ? " dentro" : ""}`} style={css({ "--p": pa })}><i /><b>{l.aTexto}</b></span>
              <span className="dp-ponto" style={css({ "--x": l.b / maxB, "--de": (l.faixa?.[0] ?? l.b) / maxB, "--ate": (l.faixa?.[1] ?? l.b) / maxB })}>
                {l.faixa && <i className="dp-faixa" />}
                <i className="dp-marca" />
                <b>{l.bTexto}</b>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
