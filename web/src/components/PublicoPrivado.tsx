import type { Fatia } from "@/lib/dinheiro";
import type { ContagemP8, LigacaoP8, TipicoP8 } from "@/lib/financiamento";
import { curto, reais } from "@/lib/format";
import { BarraEmpilhada } from "./BarraEmpilhada";
import { CandidatosEleitos } from "./CandidatosEleitos";
import { Colunas, type Coluna } from "./Colunas";

/** Os dados da P8, já prontos (src/lib/financiamento.ts): o componente só desenha. */
export interface DadosP8 {
  /** "4× mais dinheiro" + a frase; null sem as medianas dos dois grupos. */
  resposta: { numero: string; frase: string } | null;
  barras: { titulo: string; total: string; fatias: Fatia[] }[];
  legenda: { chave: string; rotulo: string; cor: string }[];
  tipicos: { eleito: TipicoP8 | null; naoEleito: TipicoP8 | null };
  /** Os nomes dos dois cartões do típico; sem eles, "Eleito" e "Não eleito" (prefeito na cidade: "Não eleitos (mediana de N)"). */
  rotulosTipicos?: { eleito: string; naoEleito: string };
  maioria: { eleitos: number | null; naoEleitos: number | null };
  /** Grupo pequeno (menos de MINIMO_CADA_100 pessoas, na cidade): a contagem no lugar da grade ("2 de 3 eleitos"). */
  contagens?: { eleitos: ContagemP8 | null; naoEleitos: ContagemP8 | null };
  /** A parte pública na eleição anterior do mesmo tipo e na atual; null sem os dois anos. */
  anos: {
    antes: number; depois: number; grupos: { rotulo: string; antes: string; depois: string; seta: { texto: string; classe: string } }[];
    /** os eleitos bancados sobretudo por dinheiro privado nas duas eleições (tabela privados da q8); null sem ela */
    privados?: { antes: { n: number; de: number }; depois: { n: number; de: number } } | null;
  } | null;
  colunas: Coluna[];
  max: number;
  /** Na cidade sem as tabelas dela: sem o recolhido "quem recebeu mais dinheiro público se elegeu mais?". */
  semSucesso?: boolean;
  /** Vereador numa cidade pequena: uma linha por faixa ("Recebeu muito: 3 eleitos de 9"), no lugar das colunas. */
  sucessoContagens?: string[];
  /** Prefeito numa cidade: a frase de sim ou não ("O candidato que mais recebeu dinheiro público venceu."). */
  sucessoFrase?: string;
  /** Candidatos × eleitos por grupo de dinheiro público (ligacaoP8): a resposta, primeiro; null onde não cabe (cidade pequena, prefeito). */
  ligacao?: LigacaoP8 | null;
  /** "a partir de R$ 200 mil a 631 mil, conforme o estado": a entrada nos 25% que mais receberam. */
  entradaTopo?: string | null;
  /** Cargo, lugar e ano, para os títulos dos gráficos (leitores de tela). */
  recorte: string;
}

const valorOuTraco = (v: number | null) => (v === null ? "—" : reais(v));
/** O número grande do cartão, curto para caber numa linha ("R$ 2,3 mi"); o valor por extenso fica na dica e no leitor de tela. */
const valorCurto = (v: number | null) => (v === null ? "—" : `R$ ${curto(v)}`);

/**
 * Pergunta 8 na camada Dinheiro do mapa (recursos públicos × sucesso eleitoral). Primeiro, aberta, a resposta: quem
 * recebeu mais dinheiro público se elegeu mais? (o gráfico candidatos → eleitos, o mesmo da página inicial; na cidade
 * pequena, as contagens; para prefeito na cidade, a frase de sim ou não). Depois, como contexto, eleitos × não eleitos:
 * à esquerda (8 colunas) o eleito típico em vezes e as duas barras de origem do dinheiro (somas de todos), à direita (4)
 * o candidato típico; embaixo, a parte pública na eleição anterior e na atual. Componente de servidor, sem JS.
 */
export function PublicoPrivado({ d }: { d: DadosP8 }) {
  const temTipicos = !!d.tipicos.eleito || !!d.tipicos.naoEleito;
  const tipico = (rotulo: string, t: TipicoP8 | null, destaque: boolean) => (
    <div className={destaque ? "on" : undefined} role="group" aria-label={`${rotulo}: ${valorOuTraco(t?.total ?? null)}`}>
      <small>{rotulo}</small>
      <b title={valorOuTraco(t?.total ?? null)}>{valorCurto(t?.total ?? null)}</b>
    </div>
  );
  return (
    <>
      {!d.semSucesso && (
        <section id="p8-sucesso" className="bloco noite s12 p8-sucesso">
          <h3>Quem recebeu mais dinheiro público se elegeu mais?</h3>
          {d.ligacao ? (
            <>
              <p className="p8-sucesso-frase">{d.ligacao.frase}</p>
              <CandidatosEleitos
                l={d.ligacao} entrada={d.entradaTopo ?? null}
                descricao={`${d.recorte}: dos ${d.ligacao.candidatos} candidatos, ${d.ligacao.candidatosTopo} estavam entre os 25% que mais receberam dinheiro público; dos ${d.ligacao.eleitos} eleitos, ${d.ligacao.eleitosTopo}. ${d.ligacao.nota}.`}
              />
              <p className="p8-sucesso-nota">Quem recebeu dinheiro público foi dividido em quatro grupos de tamanho parecido, comparando cada candidato com os da mesma disputa. Andar junto não prova que o dinheiro elege: os partidos dão mais a quem já tem chance.</p>
            </>
          ) : d.sucessoFrase ? <p>{d.sucessoFrase}</p>
            : d.sucessoContagens ? <ul className="p8-contagens">{d.sucessoContagens.map((l) => <li key={l}>{l}</li>)}</ul>
            : <Colunas titulo={`Parte dos candidatos que se elegeu, por quanto dinheiro público receberam, ${d.recorte}`} max={d.max} casas={(p) => (p > 0 && p < 0.01 ? 1 : 0)} colunas={d.colunas} />}
        </section>
      )}

      <section id="p8-resposta" className={`bloco noite s12 p8-resposta${temTipicos ? " din-oito" : ""}`}>
        <p className="din-kicker">De onde veio o dinheiro</p>
        {d.resposta ? (
          <>
            <p className="p8-grande"><b>{d.resposta.numero}</b></p>
            <p className="p8-frase">{d.resposta.frase}</p>
          </>
        ) : <p className="muted">Sem o candidato típico dos dois grupos neste recorte.</p>}
        <div className="p8-barras">
          {d.barras.map((b) => <BarraEmpilhada key={b.titulo} semLegenda titulo={b.titulo} total={b.total} fatias={b.fatias} valor={reais} />)}
        </div>
        <ul className="din-legenda-linha" aria-hidden="true">
          {d.legenda.map((l) => <li key={l.chave}><i className={l.cor} />{l.rotulo}</li>)}
        </ul>
      </section>

      {temTipicos && (
        <aside className="numeros-lado s12 din-quatro" aria-label={`Eleitos e não eleitos em números, ${d.recorte}`}>
          <section className="bloco noite">
            <h3>Candidato típico recebeu</h3>
            <div className="din-tipicos">
              {tipico(d.rotulosTipicos?.eleito ?? "Eleito", d.tipicos.eleito, true)}
              {tipico(d.rotulosTipicos?.naoEleito ?? "Não eleito", d.tipicos.naoEleito, false)}
            </div>
            <p className="p8-sucesso-nota">Típico: o candidato do meio (mediana), somando todas as fontes.</p>
          </section>
        </aside>
      )}

      {d.anos && (
        <section id="p8-anos" className="bloco noite s12 p8-anos">
          <h3>{d.anos.antes} → {d.anos.depois}</h3>
          <div className="din-anos-p8">
            {d.anos.grupos.map((g) => (
              <div key={g.rotulo}>
                <small>Parte pública · {g.rotulo.toLowerCase()}</small>
                <p className="p8-ano-linha"><span>{g.antes}</span> → <b>{g.depois}</b></p>
                <p className={`delta${g.seta.classe ? ` ${g.seta.classe}` : ""}`}>{g.seta.texto}</p>
              </div>
            ))}
            {d.anos.privados && (
              <div>
                <small>Eleitos bancados sobretudo por dinheiro privado</small>
                <p className="p8-ano-linha"><span>{d.anos.privados.antes.n}</span> → <b className="neutro">{d.anos.privados.depois.n}</b></p>
                <p className="delta">de {d.anos.privados.antes.de} e {d.anos.privados.depois.de} eleitos · mais da metade do dinheiro veio de fontes privadas</p>
              </div>
            )}
          </div>
        </section>
      )}

    </>
  );
}
