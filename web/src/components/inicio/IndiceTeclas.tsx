"use client";

import { useEffect, useState } from "react";

/**
 * O teclado em miniatura que acompanha a rolagem da página inicial: aparece depois da abertura e acende a tecla da seção
 * que está na tela. Sem JavaScript ele não aparece (o teclado grande da abertura já leva a cada seção).
 */
export function IndiceTeclas({ itens }: { itens: { id: string; tecla: string; rotulo: string }[] }) {
  const [atual, setAtual] = useState<string | null>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const abertura = document.getElementById("abertura");
    const secoes = itens.flatMap((i) => document.getElementById(i.id) ?? []);
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) setAtual(e.target.id);
    }, { rootMargin: "-45% 0px -50% 0px" });
    secoes.forEach((s) => io.observe(s));
    const ioAbertura = new IntersectionObserver(([e]) => setVisivel(!e.isIntersecting), { threshold: 0.15 });
    if (abertura) ioAbertura.observe(abertura);
    return () => { io.disconnect(); ioAbertura.disconnect(); };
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
