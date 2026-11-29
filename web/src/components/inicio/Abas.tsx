import type { ReactNode } from "react";

/**
 * Abas sem JavaScript: rádios nativos (teclado e leitor de tela já sabem usar) e o CSS mostra o painel do escolhido
 * (app/inicio.css, com :has). Até 6 abas. Sem suporte a :has, fica o painel inicial.
 * Pode haver abas dentro de abas (cargo › ano): o CSS só olha os rádios do próprio nível.
 * Variantes: "pilulas" (padrão), "cargos" (botões maiores com uma linha de apoio) e "regua" (anos numa régua do tempo).
 */
export function Abas({ nome, legenda, itens, variante = "pilulas", inicial = 0 }: {
  nome: string; legenda: string; variante?: "pilulas" | "cargos" | "regua"; inicial?: number;
  itens: { rotulo: string; sub?: string; conteudo: ReactNode }[];
}) {
  return (
    <div className={`abas abas--${variante}`}>
      <fieldset className="abas-opcoes">
        <legend className={variante === "regua" ? "abas-legenda" : "sr-only"}>{legenda}</legend>
        {itens.map((it, i) => (
          <label key={it.rotulo}>
            <input type="radio" name={nome} value={i} defaultChecked={i === inicial} />
            <span>
              <b>{it.rotulo}</b>
              {it.sub && <small>{it.sub}</small>}
            </span>
          </label>
        ))}
      </fieldset>
      {/* cada painel se revela (e desenha o gráfico) quando aparece: as abas escondidas animam ao serem escolhidas */}
      {itens.map((it, i) => <div key={it.rotulo} className="abas-painel" data-i={i} data-inicial={i === inicial ? "" : undefined} data-revelar="">{it.conteudo}</div>)}
    </div>
  );
}
