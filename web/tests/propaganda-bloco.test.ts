import { describe, expect, it } from "vitest";
import {
  comparacaoPorTipo, descricaoComparacao, linhaPecas, mancheteCampanha, pedacosPropaganda, tituloComparacao,
  type Propaganda, type Tipica, type TipoComposto,
} from "../src/lib/propaganda";
import type { TermoNuvem } from "../src/lib/nuvem";

// O bloco de propaganda do perfil no padrão do resto da plataforma (src/lib/propaganda.ts, fim do arquivo).

const tipo = (grupo: string, de100: number): TipoComposto => ({ grupo, centavos: de100 * 100, lancamentos: 1, categorias: 1, de100, parte: de100 / 100 });
const termo = (t: string, grupo: string, centavos: number, generico = false): TermoNuvem => ({
  termo: t, grupo, por_tipo: [], centavos, despesas: 1, pela_categoria_centavos: 0, generico, explicacao: null, detalhes: [],
});
const tipica = (mediana: number, campanhas = 10, semAPropria = true): Tipica => ({ mediana, campanhas, semAPropria });
const presidente = { id_cargo: 1, cargo: "Presidente", ano: 2026, uf: "BR" };
const vereador = { id_cargo: 13, cargo: "Vereador", ano: 2024, uf: "MG" };

describe("pedacosPropaganda", () => {
  it("o valor de cada tipo na ordem do bloco (impresso, internet, rádio); sem dados, vazio", () => {
    const p = { id_candidatura: 1, lancamentos: 3, total_centavos: 1000, propaganda_centavos: 600, categorias: [
      { origem: "a", grupo: "propaganda_digital", lancamentos: 1, centavos: 400 },
      { origem: "b", grupo: "propaganda_fisica", lancamentos: 1, centavos: 150 },
      { origem: "c", grupo: "propaganda_fisica", lancamentos: 1, centavos: 50 },
    ] } as Propaganda;
    expect(pedacosPropaganda(p).map((x) => [x.grupo, x.centavos])).toEqual([["propaganda_fisica", 200], ["propaganda_digital", 400], ["propaganda_audiovisual", 0]]);
    expect(pedacosPropaganda(null)).toEqual([]);
  });
});

describe("mancheteCampanha", () => {
  const tiposPres = [tipo("propaganda_fisica", 38), tipo("propaganda_audiovisual", 0), tipo("propaganda_digital", 62)];
  it("o tipo que levou mais, as peças que o cobrem (sem repetir 'internet') e a típica", () => {
    const m = mancheteCampanha(presidente, tiposPres, [termo("anúncios", "propaganda_digital", 6200), termo("adesivo", "propaganda_fisica", 2300)],
      { propaganda_digital: tipica(0.38) });
    expect(m).toEqual({
      antes: "Na campanha de 2026 a presidente, ",
      destaque: "R$ 62 de cada R$ 100 da propaganda foram para a internet",
      depois: ", sobretudo anúncios. A campanha típica pôs R$ 38 na internet.",
    });
  });
  it("tudo num tipo: 'toda a propaganda'; genérico demais tira as peças; padrão quase total: 'Como a maioria'", () => {
    const m = mancheteCampanha(vereador, [tipo("propaganda_fisica", 100)], [termo("impressos", "propaganda_fisica", 7700, true), termo("adesivo", "propaganda_fisica", 2300)],
      { propaganda_fisica: tipica(1, 5000, false) });
    expect(m).toEqual({
      antes: "Na campanha de 2024 a vereador, ",
      destaque: "toda a propaganda foi material impresso e de rua",
      depois: ". Como a maioria dos candidatos a vereador em Minas Gerais em 2024.",
    });
  });
  it("duas peças quando uma não cobre metade do tipo; sem típica, sem a frase dela", () => {
    const m = mancheteCampanha(vereador, [tipo("propaganda_fisica", 100)],
      [termo("santinho", "propaganda_fisica", 4000), termo("adesivo", "propaganda_fisica", 3500), termo("carta", "propaganda_fisica", 2500)]);
    expect(m?.depois).toBe(", sobretudo santinhos e adesivos.");
  });
  it("sem tipo com valor, null", () => expect(mancheteCampanha(vereador, [tipo("propaganda_fisica", 0)], [])).toBeNull());
});

describe("comparacaoPorTipo e tituloComparacao", () => {
  it("os três tipos sempre, na ordem do bloco; típica em reais de cada R$ 100 (null sem ela)", () => {
    const l = comparacaoPorTipo([tipo("propaganda_fisica", 38), tipo("propaganda_digital", 62)], { propaganda_fisica: tipica(0.34), propaganda_digital: tipica(0.38), propaganda_audiovisual: null });
    expect(l.map((x) => [x.grupo, x.esta, x.tipica])).toEqual([["propaganda_fisica", 38, 34], ["propaganda_digital", 62, 38], ["propaganda_audiovisual", 0, null]]);
    expect(descricaoComparacao(l)).toBe("De cada R$ 100 da propaganda. Impresso e de rua: esta R$ 38, típica R$ 34. Internet: esta R$ 62, típica R$ 38. Rádio, TV e vídeo: esta R$ 0.");
  });
  it("o título diz com quem compara; sem típica, só a divisão", () => {
    expect(tituloComparacao({ propaganda_digital: tipica(0.38, 10, true) }, presidente)).toBe("Comparada às outras 10 campanhas a presidente em 2026");
    expect(tituloComparacao({ propaganda_fisica: tipica(1, 12, false) }, presidente)).toBe("Comparada às 12 campanhas a presidente em 2026");
    expect(tituloComparacao({ propaganda_fisica: tipica(1, 5000, false) }, vereador)).toBe("Comparada às campanhas a vereador em Minas Gerais em 2024");
    expect(tituloComparacao({}, vereador)).toBe("Divisão da propaganda");
  });
});

describe("linhaPecas", () => {
  it("as três maiores peças específicas, em reais de cada R$ 100", () => {
    expect(linhaPecas([termo("anúncios", "propaganda_digital", 6200), termo("adesivo", "propaganda_fisica", 2300), termo("bandeira", "propaganda_fisica", 900), termo("bóton", "propaganda_fisica", 100)], 10_000))
      .toBe("Maiores peças: anúncios na internet, R$ 62; adesivos, R$ 23; e bandeiras, R$ 9 de cada R$ 100.");
  });
  it("com genérico demais, diz quanto não diz a peça", () => {
    expect(linhaPecas([termo("impressos", "propaganda_fisica", 7700, true), termo("adesivo", "propaganda_fisica", 2300)], 10_000))
      .toBe("R$ 77 de cada R$ 100 foram declarados sem dizer a peça (como material impresso).");
  });
  it("sem peças ou sem propaganda, null", () => {
    expect(linhaPecas([], 10_000)).toBeNull();
    expect(linhaPecas([termo("adesivo", "propaganda_fisica", 1)], 0)).toBeNull();
  });
});
