"use client";

import { abrirBusca } from "../PaletaBusca";

/**
 * Abre a busca rápida (a mesma do Ctrl K) a partir de um botão da página inicial. Sem JavaScript a busca não existe;
 * ao lado de cada botão há sempre um link comum (o mapa ou a listagem de candidatos).
 */
export function BotaoBusca({ className, children, rotulo }: { className?: string; children: React.ReactNode; rotulo?: string }) {
  return (
    <button type="button" className={className} data-abre-busca="" aria-label={rotulo} aria-keyshortcuts="Control+K"
      onClick={(e) => abrirBusca(e.currentTarget)}>
      {children}
    </button>
  );
}
