"use client";

import { useEffect, useState } from "react";
import { secaoAtiva } from "@/lib/inicio";

/**
 * O teclado em miniatura que acompanha a rolagem da página inicial: aparece depois da abertura e acende a tecla da seção
 * que está na tela. Sem JavaScript ele não aparece (o teclado grande da abertura já leva a cada seção).
 * A seção ativa é medida a cada rolagem (secaoAtiva, em src/lib/inicio.ts): a última cujo topo passou de uma linha perto
 * do alto da tela. Antes era uma faixa no meio da tela (IntersectionObserver), que numa tela alta acendia a seção
 * seguinte quando a do link era mais baixa que meia tela.
 */
export function IndiceTeclas({ itens }: { itens: { id: string; tecla: string; rotulo: string }[] }) {
  const [atual, setAtual] = useState<string | null>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const abertura = document.getElementById("abertura");
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const tops = itens.flatMap((i) => { const el = document.getElementById(i.id); return el ? [{ id: i.id, top: el.getBoundingClientRect().top }] : []; });
      const altura = window.innerHeight;
      const noFim = altura + window.scrollY >= document.documentElement.scrollHeight - 2;
      setAtual(secaoAtiva(tops, { linha: Math.min(altura * 0.3, 200), altura, noFim }));
    };
    const agendar = () => { if (!quadro) quadro = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar);
    window.addEventListener("hashchange", agendar);
    const ioAbertura = new IntersectionObserver(([e]) => setVisivel(!e.isIntersecting), { threshold: 0.15 });
    if (abertura) ioAbertura.observe(abertura);
    return () => {
      window.removeEventListener("scroll", agendar); window.removeEventListener("resize", agendar); window.removeEventListener("hashchange", agendar);
      if (quadro) cancelAnimationFrame(quadro);
      ioAbertura.disconnect();
    };
  }, [itens]);

  return (
    <nav className="indice-teclas" data-visivel={visivel ? "" : undefined} aria-label="Perguntas desta página">
      <ol>
        {itens.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={atual === i.id ? "true" : undefined} data-rotulo={i.rotulo} tabIndex={visivel ? undefined : -1}>
              <span aria-hidden="true">{i.tecla}</span>
              <span className="sr-only">{i.rotulo}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
