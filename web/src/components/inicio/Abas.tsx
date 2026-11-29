import type { ReactNode } from "react";

/**
 * Abas sem JavaScript: rádios nativos (teclado e leitor de tela já sabem usar) e o CSS mostra o painel do escolhido
 * (app/inicio.css, com :has). Até 4 abas. Sem suporte a :has, fica o primeiro painel.
 */
export function Abas({ nome, legenda, itens }: { nome: string; legenda: string; itens: { rotulo: string; conteudo: ReactNode }[] }) {
  return (
    <div className="abas">
      <fieldset className="abas-opcoes">
        <legend className="sr-only">{legenda}</legend>
        {itens.map((it, i) => (
          <label key={it.rotulo}>
            <input type="radio" name={nome} value={i} defaultChecked={i === 0} />
            <span>{it.rotulo}</span>
          </label>
        ))}
      </fieldset>
      {/* cada painel se revela (e desenha o gráfico) quando aparece: as abas escondidas animam ao serem escolhidas */}
      {itens.map((it, i) => <div key={it.rotulo} className="abas-painel" data-i={i} data-revelar="">{it.conteudo}</div>)}
    </div>
  );
}
