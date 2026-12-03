import type { ReactNode } from "react";
import type { CarreiraItem, Receitas } from "@/lib/types";
import { entradaDoTopo, ligacaoP8, resumoCampanhas } from "@/lib/financiamento";
import {
  adversariosPorValor, blocoDinheiro, faixasDaDisputa, fraseAdversarios, fraseGrupo, grupoDaCampanha, origemDoDinheiro, pctUmaCasa, valorCurto,
  type AdversarioP8, type FraseP8Perfil, type LinhaAdversario, type LinhaGrupoPublico,
} from "@/lib/dinheiro-perfil";
import { inteiro, reais } from "@/lib/format";
import { reaisCentavos } from "@/lib/propaganda";
import { BarrasH } from "./BarrasH";
import { CandidatosEleitos } from "./CandidatosEleitos";

/**
 * Bloco do perfil "Dinheiro da campanha e resultado" (pergunta 8: recursos públicos × sucesso eleitoral). Só há receitas
 * de 2018 em diante. `campanhas` são as candidaturas com dados possíveis, da mais recente para a mais antiga, com as
 * receitas de cada uma; com mais de uma, a lista compara todas e clicar numa linha (`hrefDe`) mostra o detalhe dela.
 *
 * A campanha escolhida é comparada pela QUANTIA de dinheiro público, como na página inicial e no mapa: num cargo
 * proporcional, o grupo dela entre os concorrentes da disputa (`grupos`: as linhas da q8 do estado ou da cidade) no
 * gráfico candidatos → eleitos, com a marca "esta campanha"; num cargo de uma vaga, o valor de cada candidato
 * (`adversarios`). Ordem: a manchete e o resultado, os dois números, a comparação, de onde veio o dinheiro numa barra só
 * e dois detalhes recolhidos.
 */
export function DinheiroCampanha({ campanhas, escolhida, hrefDe, grupos = null, adversarios = null }: {
  campanhas: { c: CarreiraItem; r: Receitas | null }[]; escolhida: number | undefined; hrefDe: (id: number) => string;
  grupos?: { linhas: LinhaGrupoPublico[]; lugar: string } | null; adversarios?: AdversarioP8[] | null;
}) {
  const atual = campanhas.find((x) => x.c.id_candidatura === escolhida) ?? campanhas[0];
  const resumo = resumoCampanhas(campanhas);
  return (
    <section className="card" aria-labelledby="h-din" id="dinheiro">
      <h2 id="h-din">Dinheiro da campanha e resultado</h2>
      {!atual ? (
        <p className="muted">Os dados de quanto cada campanha recebeu só existem a partir de 2018, e esta pessoa não disputou eleições desde então.</p>
      ) : (
        <>
          {resumo.length > 1 && (
            <>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                {resumo.length} campanhas desde 2018. Clique numa delas para ver de onde veio o dinheiro.
              </p>
              <BarrasH compacto titulo="Quanto cada campanha recebeu" linhas={resumo.map((x) => ({
                chave: String(x.id), rotulo: `${x.ano} · ${x.cargo}`, detalhe: x.eleito ? "eleito" : "não eleito",
                valor: x.total ?? 0, classe: "pub",
                pedacos: [{ rotulo: "Dinheiro público", valor: x.publica, classe: "pub" }, { rotulo: "Dinheiro privado", valor: x.privada, classe: "priv" }],
                texto: x.total === null ? "sem dados" : reais(x.total),
                subtexto: x.total ? `R$ ${x.publicoDe100} de cada R$ 100 públicos` : undefined,
                href: hrefDe(x.id), atual: x.id === atual.c.id_candidatura,
              }))} />
              <div className="legend" aria-hidden="true">
                <span><i className="pub" />Dinheiro público</span><span><i className="priv" />Dinheiro privado</span>
              </div>
            </>
          )}
          <Conteudo c={atual.c} r={atual.r} grupos={grupos} adversarios={adversarios} />
        </>
      )}
    </section>
  );
}

function Conteudo({ c, r, grupos, adversarios }: {
  c: CarreiraItem; r: Receitas | null; grupos: { linhas: LinhaGrupoPublico[]; lugar: string } | null; adversarios: AdversarioP8[] | null;
}) {
  if (!r) return <p className="muted">Não foi possível carregar as receitas agora.</p>;
  const b = blocoDinheiro(c, r);
  if (!b) {
    return (
      <p className="manchete pequena">
        Na campanha de {c.ano} a {c.cargo.toLowerCase()}, nenhuma receita foi declarada na prestação de contas. Isso <b>não</b> quer
        dizer que o gasto foi zero.
      </p>
    );
  }
  const publico = Math.max(r.fundo_eleitoral ?? 0, 0) + Math.max(r.fundo_partidario ?? 0, 0);
  const total = b.tabela.reduce((s, g) => s + g.total, 0);
  // a comparação pela quantia: o grupo (cargo proporcional) ou a posição entre os adversários (cargo de uma vaga)
  let frase: FraseP8Perfil | null = null;
  let comparacao: { titulo: string; grafico: ReactNode } | null = null;
  if (grupos) {
    const faixas = faixasDaDisputa(grupos.linhas);
    const lig = ligacaoP8(faixas);
    const faixa = grupoDaCampanha(publico, grupos.linhas);
    if (lig && faixa !== null) {
      frase = fraseGrupo(c, publico, faixa, faixas, grupos.lugar);
      comparacao = {
        titulo: `Comparada aos ${inteiro(lig.candidatos)} candidatos a ${c.cargo.toLowerCase()} ${grupos.lugar}, ${c.ano}`,
        grafico: (
          <CandidatosEleitos
            l={lig} marca={faixa} entrada={entradaDoTopo(grupos.linhas, { ano: c.ano, cargo: c.cargo })}
            descricao={`${c.cargo} ${grupos.lugar}, ${c.ano}: dos ${inteiro(lig.candidatos)} candidatos, ${inteiro(lig.candidatosTopo)} estavam entre os 25% que mais receberam dinheiro público, e deles saíram ${inteiro(lig.eleitosTopo)} dos ${inteiro(lig.eleitos)} eleitos. ${frase.antes}${frase.destaque}${frase.depois}`}
          />
        ),
      };
    }
  } else if (adversarios && adversarios.length > 1) {
    const linhas = adversariosPorValor(adversarios, c.id_candidatura);
    frase = fraseAdversarios(c, linhas);
    comparacao = { titulo: `Dinheiro público recebido por cada candidato a ${c.cargo.toLowerCase()} em ${c.ano}`, grafico: <Adversarios linhas={linhas} /> };
  }
  const origem = origemDoDinheiro(r);
  return (
    <>
      <div className="dc-cab">
        <p className="dc-manchete">
          {frase ? <>{frase.antes}<strong>{frase.destaque}</strong>{frase.depois}</>
            : <>Na campanha de {c.ano} a {c.cargo.toLowerCase()}, <strong>R$ {Math.round(b.parte * 100)} de cada R$ 100 recebidos foram dinheiro público</strong>.</>}
        </p>
        <p className={`dc-selo${b.topo.eleito ? " eleito" : ""}`}>{b.topo.eleito ? "Eleito" : "Não eleito"}</p>
      </div>
      <div className="dc-numeros">
        <p><b>{publico > 0 ? valorCurto(publico) : "nada"}</b><span>de dinheiro público</span></p>
        <p><b>{valorCurto(total)}</b><span>recebidos ao todo</span></p>
      </div>
      {comparacao && (
        <section className="dc-comparacao" aria-label={comparacao.titulo}>
          <p className="dc-comp-titulo">{comparacao.titulo}</p>
          {comparacao.grafico}
        </section>
      )}
      {origem.length > 0 && (
        <figure className="dc-origem">
          <figcaption className="dc-comp-titulo">De onde veio o dinheiro · de cada R$ 100</figcaption>
          <div role="img" aria-label={`De cada R$ 100 recebidos: ${origem.map((f) => `${f.rotulo}, R$ ${f.de100}`).join("; ")}.`}>
            <span className="dc-origem-barra" aria-hidden="true">
              {origem.map((f) => <i key={f.chave} className={`dc-o-${f.chave}`} style={{ flexBasis: `${f.parte * 100}%` }} />)}
            </span>
            <p className="dc-origem-legenda" aria-hidden="true">
              {origem.map((f) => <span key={f.chave}><i className={`dc-o-${f.chave}`} />{f.rotulo} <b>{f.de100}</b></span>)}
            </p>
          </div>
        </figure>
      )}
      <details>
        <summary>Ver as fontes</summary>
        <div className="tablewrap">
          <table className="dc-tabela">
            <caption className="sr-only">Dinheiro recebido pela campanha, por fonte</caption>
            <thead><tr><th>Fonte</th><th className="num">Valor recebido</th><th className="num">Parte do total</th></tr></thead>
            {b.tabela.map((g) => (
              <tbody key={g.grupo}>
                <tr className="dc-grupo"><th scope="rowgroup">{g.grupo}</th><td className="num">{reaisCentavos(Math.round(g.total * 100))}</td><td className="num">{pctUmaCasa(g.parte)}</td></tr>
                {g.fontes.map((f) => (
                  <tr key={f.rotulo}><td>{f.rotulo}</td><td className="num">{reaisCentavos(Math.round(f.valor * 100))}</td><td className="num">{pctUmaCasa(f.parte)}</td></tr>
                ))}
              </tbody>
            ))}
            <tfoot>
              <tr><th scope="row">Total</th><td className="num">{reaisCentavos(Math.round(total * 100))}</td><td className="num">100,0%</td></tr>
            </tfoot>
          </table>
        </div>
      </details>
      <details>
        <summary>Como comparamos</summary>
        <div className="dc-sobre">
          <p>A comparação é pela quantia de dinheiro público (Fundo Eleitoral e Fundo Partidário) que a campanha recebeu, como na
            página inicial e no mapa.</p>
          <p>Em deputado federal, estadual e vereador, quem recebeu dinheiro público na mesma disputa (o estado ou, para
            vereador, o município) é dividido em quatro grupos de tamanho parecido, do que menos ao que mais recebeu; quem não
            recebeu nada fica à parte. O gráfico mostra em que grupo esta campanha ficou e de quais grupos saíram os eleitos.</p>
          <p>Em presidente, governador, senador e prefeito há uma vaga por disputa: a comparação é com o valor de cada candidato
            da mesma disputa (o país, o estado ou o município).</p>
          <p>O dinheiro repassado por outras campanhas conta pela fonte de origem: o Fundo Eleitoral que um vereador recebe pela
            campanha do prefeito, por exemplo, conta como público.</p>
          <p>Os valores são os declarados ao TSE na prestação de contas final, sem correção pela inflação.</p>
        </div>
      </details>
    </>
  );
}

/** Cargo de uma vaga: o dinheiro público de cada candidato da disputa, do maior ao menor, com esta campanha em destaque. */
function Adversarios({ linhas }: { linhas: LinhaAdversario[] }) {
  return (
    <div className="dc-rival" role="img" aria-label={`Dinheiro público recebido, do maior ao menor: ${linhas.map((l) => `${l.nome}${l.eleito ? " (eleito)" : ""}, ${l.texto}`).join("; ")}.`}>
      {linhas.map((l) => (
        <div key={l.id_candidatura} className={`dc-rival-linha${l.esta ? " esta" : ""}`} aria-hidden="true">
          <span className="dc-rival-nome">{l.nome}{l.eleito && <small> · eleito</small>}</span>
          <span className="dc-rival-trilho"><i style={{ width: l.publico > 0 ? `max(2px, ${l.parte * 100}%)` : 0 }} /></span>
          <span className="dc-rival-valor">{l.texto}</span>
        </div>
      ))}
    </div>
  );
}
