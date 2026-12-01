import { inteiro } from "@/lib/format";
import type { LigacaoP8 } from "@/lib/financiamento";

/**
 * Pergunta 8 (página inicial e mapa): os candidatos em cima e os eleitos embaixo, divididos pelos mesmos grupos de dinheiro
 * público (não recebeu, os três grupos do meio e os 25% que mais receberam), com cada grupo ligado ao seu pedaço nas duas
 * barras. As barras têm a mesma largura e mostram proporções, não pessoas: o nome de cada uma diz quantas pessoas são. Só as
 * pontas têm nome. Posições prontas de `ligacaoP8` (src/lib/financiamento.ts); componente de servidor, sem JS.
 */
export function CandidatosEleitos({ l, entrada, descricao, regua, marca }: {
  l: LigacaoP8; entrada: string | null; descricao: string; regua?: string;
  /** no perfil: o grupo da campanha (faixa 0 a 4), marcado acima da barra de candidatos */
  marca?: number | null;
}) {
  const classe = (faixa: number) => `ce-f${faixa}`;
  const grupoMarcado = marca == null ? null : l.grupos.find((g) => g.faixa === marca && g.candidatos > 0) ?? null;
  return (
    <figure className="ce">
      <div role="img" aria-label={descricao}>
        <p className="ce-pontas" aria-hidden="true">
          <span>não recebeu</span>
          <span className="ce-topo"><b>os 25% que mais receberam</b>{entrada && <small>{entrada}</small>}</span>
        </p>
        {grupoMarcado && (
          <div className="ce-linha" aria-hidden="true">
            <span />
            <span className="ce-marca-trilho">
              <span className={`ce-marca${grupoMarcado.inicioC + grupoMarcado.larguraC / 2 < 0.12 ? " inicio" : grupoMarcado.inicioC + grupoMarcado.larguraC / 2 > 0.88 ? " fim" : ""}`}
                style={{ left: `${(grupoMarcado.inicioC + grupoMarcado.larguraC / 2) * 100}%` }}>esta campanha</span>
            </span>
          </div>
        )}
        <div className="ce-linha" aria-hidden="true">
          <span className="ce-nome"><b>{inteiro(l.candidatos)}</b><small>candidatos</small></span>
          <span className="ce-barra">
            {l.grupos.filter((g) => g.candidatos > 0).map((g) => (
              <span key={g.faixa} className={`ce-seg ${classe(g.faixa)}`} style={{ flexBasis: `${g.larguraC * 100}%` }}><b>{inteiro(g.candidatos)}</b></span>
            ))}
          </span>
        </div>
        <div className="ce-linha" aria-hidden="true">
          <span />
          {/* a ligação: de cada pedaço dos candidatos ao pedaço do mesmo grupo nos eleitos (0 a 100 nas duas larguras) */}
          <svg className="ce-lig" viewBox="0 0 100 100" preserveAspectRatio="none">
            {l.grupos.map((g) => (
              <polygon key={g.faixa} className={classe(g.faixa)}
                points={`${g.inicioC * 100},0 ${(g.inicioC + g.larguraC) * 100},0 ${(g.inicioE + g.larguraE) * 100},100 ${g.inicioE * 100},100`} />
            ))}
          </svg>
        </div>
        <div className="ce-linha" aria-hidden="true">
          <span className="ce-nome"><b>{inteiro(l.eleitos)}</b><small>eleitos</small></span>
          <span className="ce-barra">
            {l.grupos.filter((g) => g.eleitos > 0).map((g) => (
              <span key={g.faixa} className={`ce-seg ${classe(g.faixa)}`} style={{ flexBasis: `${g.larguraE * 100}%` }}>{g.faixa === 4 && <b>{inteiro(g.eleitos)}</b>}</span>
            ))}
          </span>
        </div>
        <p className="ce-nota" aria-hidden="true">{l.nota}</p>
      </div>
      {regua && <figcaption className="ce-regua">{regua}</figcaption>}
    </figure>
  );
}
