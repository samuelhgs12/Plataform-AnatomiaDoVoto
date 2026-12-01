// Metodologia de cada pergunta que a plataforma responde: a fonte única do texto. As páginas de análise (o bloco "Como
// calculamos") e a página /sobre leem daqui, para as duas versões não divergirem. O texto de `calculo` é o que a equipe
// já revisou nas páginas; para a /sobre há `resposta`, sem editar o original. As perguntas, no texto do dossiê, estão em
// PERGUNTAS.
import { MINIMO_CADA_100, type Tela } from "./dinheiro";

export type IdMetodologia = "mapa" | "dinheiro" | "p1" | "p2" | "p3" | "p4" | "p5" | "p6" | "p7" | "p8" | "p9" | "p10" | "candidato" | "legislativo";

export interface Metodologia {
  id: IdMetodologia;
  /** 1–2 frases para o leigo: o que a página mostra */
  resposta: string;
  /** a medida principal numa linha, para a ilustração da /sobre */
  formula?: { resultado: string; parcelas: string[]; operador: "÷" };
  ondeVer: { rotulo: string; href: string }[];
  anos: string;
  cargos: string;
  turno?: string;
  /** tabelas do banco e fontes externas */
  dados: string[];
  recorte: string[];
  /** fórmulas e testes, no texto que já está nas páginas */
  calculo: string[];
  /** o que não dá para afirmar */
  limites: string[];
  /** consultas de origem, a partir da raiz do repositório */
  sql: string[];
  /** linha de fonte que a página da análise mostra no rodapé */
  fonte?: string;
  /**
   * Página inicial: a manchete de cada recorte da seção, por chave ("padrao" quando a seção não tem controle). {nome} vem
   * dos mesmos dados do gráfico (preencher, em src/lib/inicio.ts) e **…** é o número em destaque. Até ~35 palavras.
   */
  manchete?: Record<string, string>;
  /** Página inicial: no máximo uma frase sob o gráfico (o que a medida é, ou o principal "isso não prova"). */
  contexto?: string;
  /** Página inicial: os textos de um cartão abaixo do gráfico, por chave, com {nome} e **…** como na manchete. */
  cartao?: Record<string, string>;
}

export const REPOSITORIO = "https://github.com/samuelhgs12/Plataform-AnatomiaDoVoto";

/** Link do arquivo no GitHub (ramo principal). */
export const linkFonte = (caminho: string) => `${REPOSITORIO}/blob/main/${caminho}`;

const UFS = "AP, ES, MG, PE, RJ e RR";

/**
 * A frase dos pares da pergunta 2, em "Como calculamos": com a concordância do recorte (0 a 1), o número; sem ela, a
 * frase sem número (a /sobre, que não tem recorte).
 */
export function fraseParesP2(parte?: number | null, mesma = "da mesma cidade"): string {
  const n = parte == null ? "" : ` em cerca de ${Math.round(parte * 100)} de cada 100 pares,`;
  return `Outra forma de medir, comparando os candidatos ${mesma} dois a dois, dá resultado parecido:${n || " em mais da metade dos pares,"} o que declarou mais bens teve mais votos. Entram só os pares que declararam bens e tiveram votos diferentes no 1º turno; patrimônio igual vale meio; 50 em 100 quer dizer nenhuma relação.`;
}


export const METODOLOGIA: Record<IdMetodologia, Metodologia> = {
  mapa: {
    id: "mapa",
    resposta: "A abstenção de cada estado e município, de 2008 a 2026. Em 2008, 2010 e 2012 dá para pôr ao lado um indicador do Censo 2010 (renda, escolaridade, IDHM e outros), e em 2020, 2022 e 2024 um do Censo 2022, e ver se os dois andam juntos.",
    formula: { resultado: "abstenção", parcelas: ["eleitores que faltaram", "eleitores aptos"], operador: "÷" },
    ondeVer: [{ rotulo: "Ver a resposta no mapa", href: "/mapa" }],
    anos: "2008–2026",
    cargos: "Governador (anos gerais) e prefeito (anos municipais)",
    turno: "1º turno",
    dados: [
      "participacao_eleitoral, eleicao e municipio (banco bdr_final), de 2018 em diante",
      "Dados abertos do TSE (detalhe_votacao_munzona), de 2008 a 2016, baixados pelo pipeline/export_static.py (provisório, decisão 10)",
      "Censo 2010: indicadores do Atlas do Desenvolvimento Humano no Brasil (PNUD, Ipea e FJP), com o código IBGE (banco bdr_v2)",
      "Censo 2022: IBGE (SIDRA), só os equivalentes aos do Atlas (renda, pobres, analfabetismo, ensino médio, desocupação e população), com a mesma chave; definições em pipeline/sql/mapa.sql",
      "Malhas de estados e municípios do IBGE",
    ],
    recorte: [
      "Eleição ordinária, 1º turno: governador nos anos gerais, prefeito nos municipais; as suplementares do mesmo ano ficam de fora.",
      "Cada Censo só ao lado da eleição do ano dele e das municipais em volta: Censo 2010 com 2008, 2010 e 2012; Censo 2022 com 2020, 2022 e 2024 (decisão 11).",
    ],
    calculo: [
      "Abstenção = abstenções ÷ eleitores aptos. Para um estado ou os seis juntos, as abstenções e os aptos são somados antes da divisão: não é a média das taxas dos municípios.",
      "Cores do mapa em quintos: cada cor reúne um quinto (20%) dos municípios dos seis estados naquele ano.",
      "Comparativo com o Censo (nos anos com Censo, com um estado aberto): cada município recebe o terço da abstenção e o terço do indicador dentro do estado, e a cor vem da grade 3 × 3 formada pelos dois.",
      "Dispersão: cada ponto é um município. A correlação de Pearson (r) mede o quanto abstenção e indicador sobem ou descem juntos; a reta é a de mínimos quadrados. Em palavras: |r| abaixo de 0,1 é quase nenhuma relação, até 0,3 fraca, até 0,5 moderada e acima disso forte.",
      "Indicador de um estado ou dos seis juntos: média dos municípios ponderada pela população do mesmo Censo, um retrato do conjunto e não o índice oficial dele.",
    ],
    limites: [
      "Correlação não é causa: o mapa mostra onde as duas coisas aparecem juntas, não que uma explique a outra.",
      "Cada Censo só é comparado com as eleições em volta dele; de 2014 a 2018 o mapa mostra só a abstenção.",
      "No Censo 2022, os indicadores são os equivalentes do IBGE aos do Atlas, nem sempre com a mesma definição (idade mínima, linha de pobreza). IDHM, Gini, esperança de vida, trabalho formal e água encanada só existem com o Censo 2010.",
      "De 2008 a 2016 a abstenção vem direto dos dados abertos do TSE, fora do banco, até a carga trazer esses anos.",
      "A outra metade da pergunta, a votação por partido, ainda não tem página.",
    ],
    sql: ["pipeline/sql/mapa.sql"],
  },

  dinheiro: {
    id: "dinheiro",
    resposta: "Quanto as campanhas gastaram por vaga, cidade por cidade, e se quem teve mais dinheiro, ou mais dinheiro público, se elegeu mais. De 2018 a 2026.",
    ondeVer: [
      { rotulo: "Ver no mapa", href: "/mapa?ver=dinheiro#mapa" },
      { rotulo: "Pergunta 1", href: "/mapa?ver=dinheiro#mapa" },
      { rotulo: "Pergunta 2", href: "/mapa?ver=dinheiro&pintar=voto#mapa" },
      { rotulo: "Pergunta 8", href: "/mapa?ver=dinheiro&pintar=publico#mapa" },
    ],
    anos: "2018–2026",
    cargos: "Todos os cargos titulares",
    dados: ["despesa_campanha, receita_campanha e fonte_recurso", "candidatura, eleicao, cargo, rotulo_resultado e vagas", "Prestação de contas do TSE"],
    recorte: ["Titulares", "Eleições ordinárias", "Quem de fato disputou", "Prestação final ou regularização"],
    calculo: [
      "Gasto por vaga: soma dos gastos declarados por todas as campanhas ao cargo, inclusive as derrotadas, ÷ número de vagas. Não é salário nem o custo do mandato. Cidades de porte semelhante: a mediana das cidades com eleitorado parecido; estado: soma de todos os gastos ÷ soma de todas as vagas.",
      "Todo o dinheiro de campanha (P2): o maior valor entre receitas e despesas declaradas, para considerar também campanhas que receberam material. Só o dinheiro público (P8): o que veio do Fundo Eleitoral e do Fundo Partidário, inclusive por meio de outro candidato.",
      "Prefeito, governador e senador: se quem teve o maior gasto declarado venceu. Ficam de fora disputas com um só candidato, prestação de contas incompleta, sem gasto ou com empate no maior gasto.",
      "Teste estatístico: comparação de duas proporções com 95% de confiança; o projeto só destaca diferenças de pelo menos 20% (regra do projeto). Sem diferença estatística não quer dizer sem relação; com diferença, não quer dizer causa.",
      "Fonte: TSE (prestação de contas final ou regularização). Só titulares, eleições ordinárias e quem disputou; dinheiro de 2018 em diante. Quem não entregou a prestação final aparece como “Não informado”. Valores sem correção pela inflação: compare eleições do mesmo tipo (vereador 2020 × 2024; deputado 2018 × 2022).",
    ],
    limites: [
      "Mostra que dinheiro e vitória andam juntos, não que o dinheiro fez ganhar: quem já tem mais chance também arrecada mais.",
      "Não há receitas nem despesas antes de 2018 na base.",
      "Valores sem correção pela inflação.",
    ],
    sql: ["api/app/analises/municipios.sql", "api/app/analises/q1.sql", "api/app/analises/q2.sql", "api/app/analises/q8.sql"],
  },

  p1: {
    id: "p1",
    resposta: "Quanto todas as campanhas a um cargo gastaram, dividido pelo número de vagas, por ano e estado.",
    formula: { resultado: "custo da cadeira", parcelas: ["gasto de todas as campanhas ao cargo", "número de vagas"], operador: "÷" },
    ondeVer: [{ rotulo: "Ver a resposta no mapa", href: "/mapa?ver=dinheiro#mapa" }],
    anos: "2018–2026",
    cargos: "Todos os cargos titulares",
    dados: ["vw_despesa_candidatura (sobre despesa_campanha)", "vagas", "candidatura, eleicao, cargo e rotulo_resultado"],
    recorte: ["Titulares", "Eleições ordinárias", "Prestação final ou regularização", "Sem transferências"],
    calculo: [
      "Gasto: despesas da prestação de contas final entregue ao TSE (ou a regularização), somando os dois turnos, sem as transferências para outros candidatos ou partidos. É o valor contratado, como o TSE divulga.",
      "Custo da cadeira = gasto de todos que fizeram campanha para o cargo ÷ número de vagas. Entra também quem gastou mas não chegou a disputar (candidatura barrada, renúncia ou substituição): esse dinheiro também foi gasto na disputa.",
      "Gasto por candidato (a fórmula do enunciado) = gasto de quem disputou ÷ número de candidatos que disputaram. Só titulares e eleições ordinárias; vagas conforme o TSE.",
      "Candidato que não entregou a prestação final conta com gasto zero (são poucos: cerca de 1% do valor). Não há dados de despesas antes de 2018 na base.",
      "Valores exatamente como declarados ao TSE em cada eleição, sem nenhum ajuste.",
      "Uma vaga de prefeito numa cidade pequena e outra numa capital não se comparam direto. Por isso as cidades são agrupadas pelo tamanho do eleitorado, e cada grupo mostra a cidade típica: a do meio da fila quando todas são postas em ordem (a mediana).",
      "Gasto por eleitor é o mesmo gasto dividido pelos eleitores aptos da cidade (ou do estado, para deputado).",
    ],
    limites: ["Não é salário nem o custo do mandato.", "Valores sem correção pela inflação."],
    sql: ["api/app/analises/q1.sql"],
    manchete: {
      prefeito: "Ser prefeito numa cidade com {maior} custa **{vezes} vezes mais** que numa com {menor}: {vagaMaior} contra {vagaMenor} por vaga, em {ano}.",
      vereador: "Na eleição de vereador de {ano}, as campanhas gastaram {eleitorMenor} por eleitor nas cidades com {menor} e **{eleitorMaior} nas com {maior}**.",
      deputado: "Em {ano}, as campanhas a deputado federal gastaram de {eleitorMin} por eleitor ({ufMin}) a **{eleitorMax} por eleitor ({ufMax})**.",
    },
    contexto: "Cada cidade é comparada só com as do mesmo tamanho, nos valores declarados ao TSE, sem correção pela inflação.",
  },

  p2: {
    id: "p2",
    resposta: "Se, na mesma disputa, quem declarou mais patrimônio se elegeu mais: a taxa de eleição do candidato sem bens até o mais rico, cidade por cidade, com e sem quem já tinha o cargo.",
    ondeVer: [
      { rotulo: "Ver a resposta no mapa", href: "/mapa?ver=dinheiro&pintar=voto#mapa" },
    ],
    anos: "2006–2026",
    cargos: "Vereador, prefeito, deputados federal e estadual, governador e senador",
    turno: "Votos do 1º turno (pares e posição nos votos)",
    dados: ["bem_candidato (bens declarados)", "resultado_candidatura e rotulo_resultado", "candidatura, eleicao e cargo"],
    recorte: ["Titulares", "Eleições ordinárias", "Quem de fato disputou", "Sem presidente (não há disputa por estado)"],
    calculo: [
      "Patrimônio = soma dos bens que o candidato declarou ao TSE no registro da candidatura (casas, terrenos, veículos, aplicações...), no valor informado por ele. Quem não declarou nenhum bem fica num grupo à parte, “sem bens”, e nunca conta como “menos rico”: declarar zero não quer dizer não ter nada.",
      "Cada candidato é comparado só com os concorrentes da mesma disputa: o município (prefeito e vereador) ou o estado (deputados, governador e senador). Assim, cidades ricas e pobres e o número de vagas não pesam, e a inflação não muda nada: a ordem dentro de uma eleição é a mesma. Valores em reais aparecem só como rótulos, valores da época.",
      "Décimos: quem declarou bens na disputa é dividido em 10 grupos de tamanho aproximado, do menos ao mais rico (valores iguais ficam no mesmo décimo). A “metade mais rica” são os décimos 6 a 10. A escada mostra quantos de cada grupo se elegeram; o valor embaixo é o típico (mediana) do grupo.",
      "Vereador e deputados, no mapa: a parte dos eleitos que estava na metade mais rica dos candidatos da própria disputa, contando só os eleitos que declararam bens (quantos não declararam aparece à parte). Se patrimônio e vitória não andassem juntos, ficaria perto de 50%; de 50% a 60% o mapa mostra como “pouca ou nenhuma relação”. Cidades com menos de 15 candidatos ficam hachuradas: a metade mais rica é de poucas pessoas.",
      "Prefeito, governador e senador: cada candidato recebe a posição no patrimônio dentro da disputa (1º = o mais rico; empates com a mesma posição; sem bens por último), e a pergunta vira “o candidato mais rico venceu?”. Com duas vagas de senador, vale o eleito mais rico. Ficam fora da conta as disputas com um candidato só, sem eleito na base ou em que ninguém declarou bens.",
      "Quem já tinha o cargo: eleito para o mesmo cargo, no mesmo lugar, na eleição anterior (4 anos antes; senador, também 8). Essas pessoas costumam ter mais bens e ganhar mais. “Sem quem já tinha o cargo” tira essas pessoas (vereador e deputados) ou as disputas inteiras com alguém tentando a reeleição (prefeito, governador e senador); os décimos continuam os da disputa inteira.",
      fraseParesP2(),
      "Patrimônio típico de eleitos e não eleitos: a mediana de quem declarou bens em cada grupo (quem não declarou nenhum bem fica de fora dessa conta). “N× mais” = o típico do eleito ÷ o do não eleito, arredondado; não aparece quando o não eleito típico é zero. O décimo mais rico (o mais rico de cada disputa, em prefeito, governador e senador): a parte dos eleitos que veio dele, ao lado da parte dos candidatos que ele é. O card ao lado também mostra a mesma medida da resposta na outra escolha (com todos ou sem quem já tinha o cargo).",
      "Os seis estados juntos (sem estado escolhido): a escada e os números somam as disputas dos seis estados, e cada candidato continua comparado só com a própria disputa. Governador e senador: a parte das disputas em que o mais rico venceu, juntando as eleições de 2006 a 2026. O patrimônio típico e as listas de candidatos aparecem ao escolher um estado.",
      "Prefeito numa cidade, ou vereador numa cidade com menos de 15 candidatos: a escada mostra cada candidato, do que declarou menos ao que declarou mais, com a parte dos votos válidos nominais do 1º turno (com tão poucas pessoas, porcentagens por décimo não dizem nada). Governador e senador: a escada junta as eleições do estado (2006 a 2026).",
      "Ao longo do tempo: a mesma medida em cada eleição do mesmo tipo, com todos e sem quem já tinha o cargo. Os valores são da época e são comparados só dentro de cada eleição, então a inflação não muda a ordem.",
      "Os candidatos: os de maior patrimônio, os de maior patrimônio que não se elegeram e os eleitos com menos bens (menor décimo da própria disputa; sem bens primeiro), com a posição de cada um na própria disputa.",
      "Sucesso eleitoral = ter sido eleito, conforme o resultado final do TSE; votos do 1º turno. Só titulares, eleições ordinárias e quem de fato disputou, de 2006 a 2026.",
      "Os valores são os declarados, com possíveis erros de digitação (bilhões para vereador): nada é removido. Como as contas usam a ordem dentro da disputa, um valor absurdo muda só a posição daquela pessoa, mas ela aparece no topo das listas.",
    ],
    limites: [
      "Mostra que patrimônio e vitória andam juntos, não que o patrimônio fez ganhar: quem tem mais bens também costuma ter mais dinheiro de campanha, mais contatos e, muitas vezes, já um mandato.",
      "O patrimônio é o declarado pelo candidato: bens podem estar em nome de outras pessoas, com valor desatualizado ou digitado errado.",
      "Com poucos candidatos (cidades pequenas, uma disputa de governador), as porcentagens mudam muito com uma pessoa a mais ou a menos.",
      "2026: o Amapá ainda não tem o resultado final na base (nenhum eleito), então as disputas de lá ficam fora desse ano; as eleições anteriores têm os seis estados. Como cada candidato é comparado só com a própria disputa, o recorte não muda a conta dos outros estados.",
      "Na página inicial, governador e senador ficam de fora: são seis disputas por eleição, poucas para uma conclusão.",
    ],
    sql: ["api/app/analises/q2.sql"],
    manchete: {
      decimos: "Entre os candidatos a {cargo} em {ano}, os 10% que declararam mais bens se elegeram **{topo} vezes em cada 100**; os 10% que declararam menos, {base}.",
      prefeito: "Nas eleições para prefeito de {ano}, o candidato mais rico da cidade venceu **{topo} de cada 100 disputas**; quem era o 4º mais rico ou abaixo, {base}.",
    },
    contexto: "O traço mostra a mesma conta sem quem já tinha o cargo: quem tem mais bens muitas vezes já tem um mandato.",
  },

  p8: {
    id: "p8",
    resposta: "Se quem recebe mais dinheiro público se elege mais: candidatos e eleitos divididos pelos mesmos grupos de dinheiro público. Como contexto, quanto eleitos e não eleitos receberam e de onde veio esse dinheiro, público ou privado.",
    ondeVer: [{ rotulo: "Ver a resposta no mapa", href: "/mapa?ver=dinheiro&pintar=publico#mapa" }, { rotulo: "O dinheiro de um candidato, no perfil", href: "/candidatos" }, { rotulo: "Gasto por vaga no mapa, cidade por cidade", href: "/mapa?ver=dinheiro#mapa" }],
    anos: "2018–2026",
    cargos: "Todos os cargos titulares",
    dados: ["receita_campanha e fonte_recurso", "candidatura, eleicao, cargo e rotulo_resultado"],
    recorte: ["Titulares", "Eleições ordinárias", "Quem de fato disputou", "Prestação final ou regularização"],
    calculo: [
      "Fonte: prestação de contas entregue ao TSE (versão final ou regularização). Só candidatos titulares em eleições ordinárias que de fato disputaram.",
      "Nas somas (de onde vem o dinheiro, estados, partidos), o dinheiro que um candidato repassou a outro não é contado de novo: senão o mesmo real apareceria duas vezes.",
      "Já na resposta e na dependência de cada candidato, conta o que cada um recebeu, inclusive por meio de outro candidato: muitos vereadores recebem o dinheiro do Fundo Eleitoral pelo candidato a prefeito.",
      "“Público” é o que o TSE classifica como Fundo Especial (Fundo Eleitoral) ou Fundo Partidário; todo o resto é privado.",
      "Sucesso eleitoral = ter sido eleito (inclusive por média ou quociente partidário), conforme o resultado divulgado pelo TSE.",
      "Cada candidato é comparado só com os concorrentes da mesma disputa: o município (prefeito e vereador) ou o estado (os demais). “Recebeu muito” é cerca de 1/4 de quem recebeu, os que mais receberam; “recebeu pouco”, os demais que receberam algo. Valores iguais ficam no mesmo grupo, então os grupos têm tamanho aproximado (numa disputa com 2 candidatos, “o que mais recebeu” é metade dela).",
      "A resposta “Sim” ou “Não” só aparece quando a diferença entre os grupos é grande demais para ser acaso (teste estatístico, 95% de confiança) e de pelo menos 20%; com poucos candidatos, a página diz que não dá para afirmar.",
      "Não há dados de receita antes de 2018 na base, por isso não dá para comparar com o tempo em que empresas podiam doar (até 2015).",
      "Valores em reais da época, sem correção pela inflação.",
      "Eleitos bancados sobretudo por dinheiro privado (mapa, 2018 → 2022): eleitos que entregaram a prestação final e em que mais da metade do que a campanha recebeu (inclusive de outros candidatos) veio de fontes privadas.",
      "No perfil, a campanha é comparada pela quantia de dinheiro público: em deputado e vereador, pelo grupo em que ficou na mesma disputa (achado pelo valor que recebeu e os limites de cada grupo); em presidente, governador, senador e prefeito, pelo valor de cada candidato da disputa.",
      "Página inicial e mapa: em cada estado (ou, para vereador, em cada cidade), quem recebeu dinheiro público para a campanha é dividido em quatro grupos de tamanho parecido, do que recebeu menos ao que recebeu mais; quem não recebeu nada fica à parte, e quem não entregou a prestação de contas fica de fora. O gráfico põe os candidatos e os eleitos lado a lado, divididos pelos mesmos grupos: as duas barras têm a mesma largura e mostram proporções. Dinheiro público é o do Fundo Eleitoral e do Fundo Partidário, que os partidos distribuem.",
    ],
    limites: [
      "Não dá para comparar com o tempo em que empresas podiam doar (até 2015): não há receitas antes de 2018 na base.",
      "Com diferença estatística, não quer dizer causa.",
    ],
    sql: ["api/app/analises/q8.sql"],
    manchete: { padrao: "Os 25% que mais receberam dinheiro público eram {parte} de cada 100 candidatos a deputado federal em {ano}, mas **{topo} dos {eleitos} eleitos**." },
    cartao: { regua: "Em cada estado, quem recebeu dinheiro público foi dividido em quatro grupos de tamanho parecido, do que menos ao que mais recebeu." },
    contexto: "Andar junto não prova que o dinheiro faz ganhar: os partidos mandam mais dinheiro para quem já tem mais chance.",
  },

  p3: {
    id: "p3",
    resposta: "A abstenção pelo porte da cidade, de 2018 a 2026: nas cidades pequenas, falta-se menos na eleição para prefeito e mais na geral; nas grandes, o contrário. E o descompasso entre o número de eleitores e o de moradores adultos de cada cidade.",
    formula: { resultado: "abstenção", parcelas: ["eleitores que faltaram", "eleitores aptos"], operador: "÷" },
    ondeVer: [
      { rotulo: "Ver a resposta na página inicial", href: "/#p3" },
      { rotulo: "Ver cada município no mapa", href: "/mapa?ano=2026" },
    ],
    anos: "2018–2026",
    cargos: "Governador (anos gerais) e prefeito (anos municipais)",
    turno: "1º turno",
    dados: [
      "participacao_eleitoral, eleicao e municipio (banco bdr_final)",
      "populacao_idade: moradores de 18 anos ou mais no Censo 2022 (IBGE)",
      "indicador_municipal: taxa de crescimento geométrico anual da população de 2010 a 2022, em % (IBGE)",
    ],
    recorte: [
      "Eleição ordinária, 1º turno: governador nos anos gerais e prefeito nos municipais. A tabela de participação tem uma linha por cargo e município; o filtro de cargo deixa uma só, para a mesma urna não contar duas vezes.",
      "Porte fixo pelo eleitorado apto de 2022 (até 10 mil, 10 a 50 mil, 50 a 200 mil e mais de 200 mil eleitores): a mesma cidade fica no mesmo grupo em todas as eleições.",
    ],
    calculo: [
      "Abstenção de uma cidade = eleitores que faltaram ÷ eleitores aptos, no 1º turno.",
      "Abstenção de um porte = média simples das cidades dele: cada cidade pesa igual, não cada eleitor.",
      "Eleitores por adulto = eleitorado apto de cada eleição ÷ moradores de 18 anos ou mais no Censo 2022. Acima de 1, a cidade tem mais eleitores do que adultos morando nela.",
      "Crescimento: as cidades são divididas em cinco grupos do mesmo tamanho (quintos) pela taxa de crescimento anual da população de 2010 a 2022; o cartão compara a abstenção média do quinto que mais perdeu moradores com a do que mais cresceu.",
      "Exemplo do cartão: a cidade com mais eleitores por adulto na eleição mais recente, entre as que têm pelo menos 5 mil eleitores. O critério está no SQL; o nome não é escolhido à mão.",
    ],
    limites: [
      "Correlação não é causa: o porte anda junto com renda, região e outras características, e não as controla.",
      "A população vem só do Censo 2022; nas eleições de 2024 e 2026 as cidades podem ter mudado.",
      "Jovens de 16 e 17 anos também votam e não estão entre os adultos. A razão mostra o descompasso entre eleitores e moradores, não o motivo dele.",
      "Média simples: uma cidade de 3 mil eleitores pesa o mesmo que uma de 300 mil. A abstenção dos seis estados juntos, na abertura da página inicial, soma os eleitores.",
      "Renda, escolaridade e os outros indicadores do Censo ficam no mapa, município a município.",
    ],
    sql: ["api/app/analises/q3_abstencao_porte.sql"],
    manchete: {
      padrao: "Na cidade pequena, faltam **{pm} de cada 100 eleitores** na eleição para prefeito e **{pg}** na de presidente. Na cidade grande, é o contrário, e isso se repete desde {desde}.",
      "sem-padrao": "Em {anoM}, faltaram **{pm} de cada 100 eleitores** nas cidades pequenas e {gm} nas grandes; na eleição geral de {anoG}, {pg} e {gg}.",
    },
    contexto: "Uma explicação provável: na eleição para prefeito o candidato é vizinho, e na cidade grande a eleição que mobiliza é a nacional (média simples das cidades de cada porte, nos seis estados).",
    cartao: {
      titulo: "Em **{n} de cada 100** cidades há mais eleitores do que adultos morando lá ({ano}).",
      crescimento: "Nas eleições gerais, faltam mais nas cidades que perderam moradores de 2010 a 2022: {pares}, de cada 100 eleitores.",
      "municipal-some": "Na municipal de {ano}, quase empata: {perderam} contra {cresceram}, sinal de que quem mora fora volta para votar em prefeito.",
      "municipal-cai": "Na municipal de {ano}, a diferença cai: {perderam} contra {cresceram}.",
      exemplo: "Em {nome} ({uf}), são **{vezes} eleitores para cada adulto** que mora lá.",
      ressalva: "Compara o eleitorado de cada ano com a população do Censo 2022; jovens de 16 e 17 anos também votam. O número mostra o descompasso, não diz o motivo.",
    },
  },

  p4: {
    id: "p4",
    resposta: "No mapa, a parte da população de 18 anos ou mais de cada município (Censo 2022) com o grau de instrução escolhido. Ao passar o mouse, o grau do prefeito eleito e o grau mais comum na população; no painel, os eleitos (prefeito e vereadores) de 2020 ou 2024 ao lado da população.",
    ondeVer: [{ rotulo: "Ver a resposta no mapa", href: "/mapa?ver=instrucao" }],
    anos: "2020 e 2024 (no mapa); 2022 e 2024 (na página inicial)",
    cargos: "Prefeito e vereador eleitos; na página inicial, também deputados estaduais e federais eleitos em 2022",
    dados: [
      "candidatura, nivel_instrucao, eleicao, cargo, rotulo_resultado e municipio (banco bdr_final)",
      "populacao_instrucao: pessoas de 18 anos ou mais por grau de instrução, Censo 2022 (IBGE, SIDRA 10061)",
    ],
    recorte: ["Eleições municipais ordinárias em volta do Censo 2022 e, na página inicial, a eleição geral de 2022 (deputados)", "Só os eleitos, titulares (sem vices)", UFS],
    calculo: [
      "O IBGE publica quatro grupos de instrução: sem instrução e fundamental incompleto, fundamental completo e médio incompleto, médio completo e superior incompleto, e superior completo. Os rótulos do TSE, mais detalhados (analfabeto, “lê e escreve”, fundamental incompleto…), entram nesses quatro grupos.",
      "A cor do mapa é a parte da população de 18 anos ou mais no grau escolhido: um recorte dos quatro grupos, acumulado do menor ao maior grau: “sem o fundamental completo”, “fundamental completo ou mais”, “médio completo ou mais” ou “superior completo”. Os grupos somados aparecem contornados nas barras do painel. Cores em quintos: cada cor reúne um quinto dos municípios dos seis estados.",
      "Grau mais comum na população: o grupo com mais gente no município (no empate, o mais baixo).",
      "Para um estado ou os seis juntos, as pessoas e os eleitos são somados antes da divisão.",
      "Na página inicial, cada cargo aparece separado: vereadores e prefeitos da última eleição municipal, deputados estaduais e federais eleitos em 2022 (o ano do Censo), estes comparados com a população adulta dos seis estados somados. O cartão das câmaras compara, em cada cidade, a parte dos vereadores eleitos com superior completo com a parte dos adultos; o exemplo é a cidade com a maior razão entre as duas, entre as que têm pelo menos 5 mil adultos.",
      "Eleito: o resultado final da candidatura (2º turno, quando houve).",
    ],
    limites: [
      "Os quatro grupos do IBGE não separam, por exemplo, quem é analfabeto de quem não terminou o fundamental: o detalhe do TSE se perde.",
      "O grau do eleito é o que ele declarou no registro da candidatura, sem conferência; o da população é a resposta ao Censo.",
      "A população adulta inclui os mais velhos, que estudaram menos; os eleitos não têm a mesma distribuição de idade.",
      "Quem não informou a instrução ao TSE fica de fora da conta dos eleitos.",
      "Município sem prefeito eleito na eleição ordinária (eleição anulada, por exemplo) aparece sem prefeito.",
    ],
    sql: ["api/app/analises/q4.sql"],
    manchete: { padrao: "Em {ano}, **{eleitos} de cada 100 {quem} eleitos** tinham curso superior completo: {vezes} vezes a proporção entre os adultos da população ({populacao} de cada 100)." },
    contexto: "O grau dos eleitos é o que cada um declarou ao TSE; o da população vem do Censo 2022.",
    cartao: {
      titulo: "Em **{n} de cada 100** cidades, a câmara eleita em {ano} tem mais gente com curso superior, proporcionalmente, do que a população adulta.",
      exemplo: "Em {nome} ({uf}), **{sup} dos {ver} vereadores** têm curso superior completo; entre os {adultos} adultos da cidade, {pop} de cada 100.",
      outro: "No outro extremo, em {semSuperior} cidades nenhum vereador eleito em {ano} tem curso superior completo.",
      ressalva: "Exemplo: a cidade em que a parte de vereadores com superior mais se distancia (em vezes) da parte de adultos, entre as com pelo menos 5 mil adultos. A instrução do vereador é a declarada ao TSE; a da população, a do Censo 2022.",
    },
  },

  p6: {
    id: "p6",
    resposta: "No mapa, a idade de quem vota em cada município: a idade média, a parte de 16 a 29 anos ou a de 60 anos ou mais. No painel, essa idade cruzada com a dos candidatos votados ali (municípios com eleitorado mais jovem votam em candidatos mais jovens?) ou com o viés político dos votos.",
    ondeVer: [{ rotulo: "Ver a resposta no mapa", href: "/mapa?ver=idade" }],
    anos: "2018–2026",
    cargos: "Presidente, deputado federal e estadual, senador, governador, prefeito e vereador (à escolha)",
    turno: "1º turno",
    dados: [
      "perfil_eleitorado e faixa_etaria: eleitores aptos por faixa etária em cada eleição (TSE)",
      "populacao_idade: pessoas por idade no Censo 2022 (IBGE)",
      "votos_candidatura_municipio e candidatura (idade na eleição); votos_partido_municipio e vies_partido (viés)",
    ],
    recorte: ["Eleições ordinárias, 1º turno, só titulares", "Eleitorado de 16 anos ou mais; no Censo, pessoas de 16 anos ou mais", UFS],
    calculo: [
      "Idade média do eleitorado: cada faixa etária do TSE conta pelo ponto médio dela (21 a 24 anos = 22,5; 100 anos ou mais = 100), ponderada pelos eleitores. Jovens: 16 a 29 anos; idosos: 60 anos ou mais. No Censo 2022, cada idade conta por ela mesma.",
      "O Censo 2022 vale para a eleição de 2022 e as municipais em volta (2020 e 2024), como no resto do mapa; o eleitorado do TSE existe em todas as eleições.",
      "Idade dos votados: a média da idade dos candidatos na data da eleição, ponderada pelos votos que cada um teve no município. Também mostramos a parte dos votos que foi para quem tinha até 29 anos.",
      "Viés: o mesmo da pergunta 7 (média do score dos partidos, ponderada pelos votos).",
      "Cores do mapa em quintos: cada cor reúne um quinto dos municípios dos seis estados. Para um estado ou os seis juntos, eleitores e votos são somados antes da divisão.",
      "A dispersão tem um ponto por município, com a correlação de Pearson (r) e a reta de mínimos quadrados.",
      "Na página inicial, a parte de eleitores com 60 anos ou mais de cada município vem do perfil do eleitorado do mesmo ano da eleição (faixas inválidas fora). Nos anos gerais (2018, 2022 e 2026), os municípios são divididos em cinco grupos do mesmo tamanho (quintos), do mais jovem ao mais velho.",
      "O viés do município, na página inicial, é o de deputado federal: a nota dos partidos (pesquisa BLS, versão bls9_cascata_v1, de −100 a +100) ponderada pelos votos de cada partido no município. O viés de cada quinto e de cada estado é a média simples dos municípios dele: o mesmo método dos dois lados, para a comparação ser justa (por isso o número do estado difere da média ponderada pelos votos da pergunta 7).",
      "A distância de cada gráfico é a diferença entre o menor e o maior ponto, em pontos da escala de −100 a +100. A correlação de Pearson entre o viés e a parte de 60+, município a município, sai por ano nos seis estados e em cada estado (tabela abaixo).",
    ],
    limites: [
      "O TSE não diz em quem cada eleitor votou: a relação é entre municípios (um município com eleitorado mais jovem dá mais votos a candidatos jovens?), não entre pessoas. Concluir sobre o eleitor individual é a falácia ecológica.",
      "Nos cargos majoritários (presidente, senador, governador, prefeito) há poucos candidatos por lugar: a idade dos votados reflete onde cada candidato é forte, mais do que a idade de quem votou.",
      "As idades mínimas para concorrer variam (18 anos para vereador, 21 para deputado e prefeito, 30 para governador, 35 para senador) e o eleitorado começa aos 16: compare municípios entre si, não a idade do eleitor com a do votado.",
      "O ponto médio das faixas do TSE é uma aproximação da idade média; a faixa “inválida” fica de fora.",
      "Correlação não é causa: idade, renda, região e religião andam juntas.",
      "A nota é do partido, não do candidato nem do eleitor: um município “de direita” é um município que deu mais votos a partidos com nota à direita.",
      "As notas dos partidos são fixas de 2020 em diante: a variação do viés depois disso vem de mudanças no voto, não de partidos que mudaram de nota.",
      "Amapá (16 municípios) e Roraima (15) têm poucos municípios: a correlação dentro deles muda muito com um ou dois municípios e não aparece na página inicial.",
    ],
    sql: ["api/app/analises/q6_idade_vies.sql", "api/app/analises/vies.sql"],
    manchete: {
      padrao: "O eleitorado envelheceu: os eleitores com 60 anos ou mais passaram de {antes} para {depois} de cada 100 desde {anoAntes}. Mas o voto não acompanhou: **cidades mais velhas votam quase igual às mais jovens**.",
      parecido: "O eleitorado envelheceu: os eleitores com 60 anos ou mais passaram de {antes} para {depois} de cada 100 desde {anoAntes}. E **as cidades mais velhas votam um pouco diferente das mais jovens**.",
    },
    contexto: "Nesse período, o voto para deputado federal nos seis estados mudou pouco.",
    cartao: {
      "contexto-esquerda": "Nesse período, o voto para deputado federal nos seis estados foi {movimento} (de {antes} para {depois}), o contrário do que se esperaria se a idade puxasse o voto para a direita.",
      "contexto-direita": "Nesse período, o voto para deputado federal nos seis estados foi {movimento} (de {antes} para {depois}).",
      "contexto-parado": "Nesse período, o voto para deputado federal nos seis estados ficou {movimento} (de {antes} para {depois}).",
      titulo: "O que pesa mais: a idade ou o lugar?",
      idade: "Pela idade",
      "idade-sub": "Cinco grupos de cidades do mesmo tamanho, da mais jovem à mais velha",
      "idade-cabeca": "Eleitores com 60 anos ou mais",
      "idade-jovens": "cidades mais jovens",
      "idade-velhas": "cidades mais velhas",
      "lugar-cabeca": "Estado",
      lugar: "Pelo estado",
      "lugar-sub": "A média das cidades de cada estado",
      "comparacao-padrao": "Entre as cidades mais jovens e as mais velhas, o voto muda cerca de **{idade}**; entre os estados, **{lugar}**. Onde a cidade fica diz mais sobre o voto do que a idade de quem mora nela.",
      "comparacao-parecido": "Entre as cidades mais jovens e as mais velhas, o voto muda cerca de **{idade}**; entre os estados, **{lugar}**.",
      ressalva: "O viés é dos partidos votados em cada município, não de cada eleitor; comparar cidades não mostra como cada pessoa vota.",
    },
  },

  p7: {
    id: "p7",
    resposta: "O viés político dos votos de cada município, estado ou dos seis estados juntos, de 2018 a 2026: a média do score dos partidos (−100 esquerda, +100 direita), ponderada pelos votos de cada partido. No mapa, a eleição escolhida; no painel, a linha do tempo.",
    formula: { resultado: "viés do município", parcelas: ["Σ votos do partido × score do partido", "votos em partidos com score"], operador: "÷" },
    ondeVer: [{ rotulo: "Ver a resposta no mapa", href: "/mapa?ver=vies" }],
    anos: "2018–2026",
    cargos: "Um de cada vez: presidente, deputado federal (padrão nos anos gerais), deputado estadual, senador, governador, vereador (padrão nos municipais) ou prefeito",
    turno: "1º turno",
    dados: [
      "vies_partido: score de cada partido em cada eleição, da pesquisa BLS com parlamentares (Brazilian Legislative Surveys), de −100 a +100",
      "votos_partido_municipio (nominais + legenda), eleicao, cargo e municipio",
      "votos_candidatura_municipio e candidatura (presidente, que não está nos votos por partido)",
    ],
    recorte: ["Eleições ordinárias, 1º turno", "Votos válidos dados a partidos (sem brancos e nulos)", UFS],
    calculo: [
      "Viés do município = soma, em todos os partidos, de (votos do partido × score do partido) ÷ votos em partidos com score. O score é o da eleição daquele ano.",
      "Para um estado ou os seis juntos, as somas dos municípios são somadas antes da divisão: o resultado é ponderado pelos votos.",
      "A linha do tempo compara só eleições do mesmo cargo: deputado federal em 2018, 2022 e 2026; vereador em 2020 e 2024; e assim por diante. O padrão é o deputado federal nos anos gerais e o vereador nos municipais, os cargos proporcionais, em que quase todo partido concorre e o voto é mais partidário.",
      "Presidente: os votos de cada candidato no município, 1º turno, contam para o partido dele (não para a coligação).",
      "As cores do mapa são nove faixas fixas, iguais em todos os anos e cargos: de −45 ou menos (vermelho) a +45 ou mais (azul), com o centro entre −5 e +5. As faixas são mais finas perto do centro porque a média de muitos partidos puxa para o meio.",
      "O nome da faixa (Esquerda, Centro-esquerda, Centro, Centro-direita, Direita) segue os cortes do Legislativo: ±20 e ±60.",
      "Na página inicial, as barras mostram a parte dos votos para deputado federal dos seis estados que foi para partidos de cada faixa, pela nota do partido no ano, em 2018, 2022 e 2026. A régua dos cargos mostra a média ponderada pelos votos de presidente, senador, governador e deputado federal no mesmo ano.",
    ],
    limites: [
      "É o viés dos partidos votados, não do eleitor: quem vota num candidato pode não concordar com o partido dele.",
      "A linha do tempo mexe por dois motivos: o eleitor mudou de partido ou o partido mudou de posição na pesquisa daquela eleição.",
      "A média ponderada puxa para o centro: um município dividido entre esquerda e direita aparece no centro.",
      "Parte dos scores vem de fontes complementares (fusão de partidos, onda vizinha da pesquisa ou classificação editorial) quando a pesquisa não mediu o partido; votos em partido sem score ficam fora da média, e o painel avisa quanto.",
      "Nos cargos majoritários, o voto pesa a pessoa mais que o partido: o viés de presidente, governador ou senador diz mais sobre os candidatos fortes do lugar. Em presidente, o score é o do partido do candidato, mesmo quando a coligação é ampla.",
      "Cada cargo tem só os anos em que foi disputado: três pontos nos cargos das eleições gerais (2018, 2022, 2026) e dois nos municipais (2020, 2024).",
      "Parte da troca entre faixas de 2018 para 2022 vem dos partidos, não do eleitor: o PSL (nota de +80 em 2018), partido mais votado para deputado federal naquele ano, se fundiu ao DEM no União Brasil, e muitos dos seus eleitos foram para o PL, com nota de centro-direita.",
      "Para senador, em 2018 e 2026 cada eleitor votou em dois candidatos (duas vagas) e em 2022 em um: os dois votos contam, e a média de um ano com duas vagas não é igual à de um ano com uma.",
    ],
    sql: ["api/app/analises/q7_vies.sql", "api/app/analises/vies.sql"],
    manchete: {
      padrao: "Desde {anoAntes}, {perderam} {verbo} espaço nos votos para deputado federal: **{maior} foi de {maiorAntes} para {maiorDepois} de cada 100**, e {segunda}, de {segundaAntes} para {segundaDepois}.",
      "uma-ganhou": "Desde {anoAntes}, {perderam} {verbo} espaço nos votos para deputado federal: **{maior} foi de {maiorAntes} para {maiorDepois} de cada 100**.",
      media: "Nos votos para deputado federal dos seis estados, o viés foi de {antes} em {anoAntes} a **{depois} em {ano}**, numa escala de −100 (esquerda) a +100 (direita).",
    },
    contexto: "É o viés dos partidos votados, não o de cada eleitor.",
    cartao: {
      "contexto-centro": "Na média, o viés foi de {antes} para {depois}, mais perto do centro, mesmo com o centro perdendo espaço: a média esconde para onde os votos foram.",
      contexto: "Na média, o viés foi de {antes} para {depois}, numa escala de −100 (esquerda) a +100 (direita).",
      legenda: "Parte dos votos para deputado federal em partidos de cada faixa, pela nota do partido",
      cargos: "E nos outros cargos?",
      "cargos-sub": "A média dos votos de cada cargo, nos mesmos seis estados",
      "cargos-cabeca": "Cargo",
      comparacao: "Em {ano}, o voto para presidente ficou em {pres} e o para deputado federal em {dep}: **{distancia} de distância**, nos mesmos seis estados.",
      ressalva: "Presidente, senador e governador têm poucos candidatos e alianças entre partidos: a nota é a do partido de cada candidato, e o resultado diz mais sobre quem eram os candidatos fortes do que sobre o eleitor.",
    },
  },

  p5: {
    id: "p5",
    resposta: "Quantidade e proporção dos votos de legenda de cada partido nas eleições para deputado e vereador, de 2018 a 2026, com as fusões e renomeações marcadas.",
    formula: { resultado: "proporção de legenda", parcelas: ["votos de legenda", "votos de legenda + votos nominais"], operador: "÷" },
    ondeVer: [{ rotulo: "Ver a resposta no mapa", href: "/mapa?ver=legenda#mapa" }],
    anos: "2018–2026",
    cargos: "Deputado federal, deputado estadual e vereador",
    turno: "1º turno",
    dados: ["votos_partido_municipio", "partido, eleicao, cargo e municipio", "vw_eleito_efetivo (eleitos por partido)", "candidatura, resultado_candidatura, rotulo_resultado e vagas (quem puxou quem)", "TSE, consulta_coligacao: coligações de 2018 e federações de 2022 e 2026"],
    recorte: ["Cargos proporcionais", "1º turno", "Eleições ordinárias", UFS],
    calculo: [
      "Siglas renomeadas aparecem com o nome atual (PRB → REPUBLICANOS, PR → PL, PPS → CIDADANIA, PTC → AGIR, PMN → MOBILIZA).",
      "Com “Juntar partidos que se fundiram”, os votos dos antigos passam para o atual: DEM e PSL → UNIÃO; PTB, PATRIOTA e PRP → PRD; PSC e PHS → PODEMOS; PROS → SOLIDARIEDADE; PPL → PCdoB.",
      "Datas das mudanças: ano da aprovação pelo TSE.",
      "Página inicial: um recorte só, deputado federal (1º turno, eleições ordinárias de 2018, 2022 e 2026), na manchete, nas barras e no cartão; a linha do tempo junta o vereador de 2020 e 2024. Proporção = votos de legenda ÷ (legenda + nominais), somados antes da divisão.",
      "Barras: os cinco partidos com a maior fatia do total de votos de legenda do ano (votos de legenda do partido ÷ votos de legenda de todos os partidos), com a proporção do próprio partido ao lado. Cartão: o partido com a maior proporção na penúltima eleição geral, entre os de pelo menos 1% dos votos, que caiu na última e não estava sinalizado.",
      "Exclusão automática: UF × ano × cargo sem nenhum voto nominal na base sai de todas as contas e é listada na seção (em 2026, o Amapá para deputado federal). Sinalização: partido × UF × ano com mais votos de legenda que nominais ganha um asterisco, sem sair da conta.",
      "Quem puxou quem (mapa, deputados de 2018, 2022 e 2026, com um estado escolhido): a lista que disputa as cadeiras é a coligação (2018), a federação (2022 em diante) ou o partido sozinho, segundo o TSE (dados abertos, consulta_coligacao). Quociente eleitoral = votos válidos (nominais + legenda) ÷ vagas, desprezada a fração igual ou menor que meio. Cada lista leva uma cadeira por quociente completo; as que sobram vão para as maiores médias. Quem foi eleito, e se pelo quociente ou pelas sobras, é o resultado do TSE.",
      "Puxador = quem teve votos para mais de um quociente e, sem esses votos, a lista perderia cadeiras além da dele. As cadeiras puxadas são as últimas da lista pelo quociente, que ficaram com os eleitos menos votados por quociente, de qualquer partido da lista.",
    ],
    limites: [
      "A proporção é do partido, não do eleitor: a seção mostra em que partidos o voto de legenda pesa mais, não quem é o eleitor que o dá.",
      "UF sem voto nominal na base fica fora da conta, por regra automática. Legenda acima dos votos nominais é sinalizada e está em verificação: pode refletir candidaturas barradas.",
      "O voto de legenda só existe nos cargos proporcionais; prefeito, governador, senador e presidente ficam de fora.",
      "No mapa, o voto de legenda é mostrado por estado; por município ainda não.",
      "Quem puxou quem: vereadores ainda não. Amapá em 2026 ainda sem resultado na base.",
      "A conta do puxador olha só a fase do quociente: sem os votos dele, as sobras também mudariam, mas dependem das outras listas.",
    ],
    sql: ["api/app/analises/q5_legenda.sql", "api/app/analises/q5.sql", "api/app/analises/cadeiras.sql"],
    manchete: {
      padrao: "Em {ano}, **{depois} de cada 100 votos** para deputado federal foram só para o partido, contra {antes} em {anoAntes}.",
    },
    contexto: "Voto de legenda é digitar na urna só os dois números do partido e confirmar, sem escolher um candidato.",
    cartao: {
      barras: "A quem vai o voto de legenda: a fatia de cada partido no total de votos só no partido, para deputado federal",
      soma: "Juntos, os cinco ficaram com **{soma} de cada 100** votos de legenda. Ao lado de cada fatia, a parte dos votos do próprio partido que foi só para a legenda.",
      sinalizados: "Mais votos na legenda que nos candidatos em {lista}: pode refletir candidaturas barradas; em verificação.",
      exclusao: "{lista} sem votos nominais na base em {ano}: fora da conta.",
      destaque: "O {partido} teve o maior voto de legenda de {anoRef}: **{p} de cada 100**. Em {anoDepois}, foram {q}.",
    },
    fonte: "Fonte: TSE, dados abertos; banco do projeto BDR. Cargos proporcionais, 1º turno, eleições ordinárias, em AP, ES, MG, PE, RJ e RR.",
  },

  p9: {
    id: "p9",
    resposta: "No mapa, quanto as campanhas de cada cargo contrataram em propaganda, cidade por cidade ou no estado (presidente: o país inteiro, porque a campanha é nacional), dividido em impresso e de rua, rádio, TV e vídeo, e internet, com as peças de maior valor, de todos os candidatos ou só dos eleitos. No perfil de cada candidato, a mesma divisão para uma campanha, ao lado da campanha típica do mesmo cargo, ano e estado.",
    ondeVer: [
      { rotulo: "Ver a resposta no mapa", href: "/mapa?ver=dinheiro&pintar=propaganda#mapa" },
      { rotulo: "A propaganda de um candidato, no perfil", href: "/candidatos" },
    ],
    anos: "2018–2026",
    cargos: "Todos os cargos titulares",
    dados: ["despesa_campanha e categoria_despesa (categorias de publicidade)", "candidatura, eleicao, cargo e rotulo_resultado", "As descrições das despesas de propaganda, transformadas em peças (santinho, adesivo, Facebook...) pelo dicionário de api/app/nuvem.py"],
    recorte: ["No mapa: todas as campanhas do cargo na cidade, no estado ou nos seis estados, ou só as dos eleitos; presidente, só no país inteiro", "No perfil: uma campanha por vez", "Prestação final", "Sem transferências", "Valor contratado"],
    calculo: [
      "Os valores são o que foi contratado e declarado ao TSE na prestação de contas final, não necessariamente o que foi pago. Não há correção pela inflação, e as doações a outros candidatos ficam de fora.",
      "Impresso e de rua reúne impressos, adesivos, jornais e carros de som; rádio, TV e vídeo reúne programas, vídeos e jingles; internet reúne impulsionamento e páginas. Os tipos e as categorias são oficiais. As peças são estimadas a partir da descrição de cada despesa.",
      "Material recebido pronto do partido, como programas de rádio e TV, não entra nesta conta. Gastar mais não diz quantas pessoas a propaganda alcançou nem se ajudou a eleger.",
      "Na página inicial, as barras dividem só o dinheiro de propaganda (de cada R$ 100 gastos com propaganda, somando as campanhas do cargo), e a coluna ao lado diz quanto a propaganda pesou em todas as despesas dessas campanhas. Cada cargo aparece na sua eleição mais recente com os seis estados; presidente é a campanha nacional. A campanha típica é a mediana da parte de cada tipo entre as campanhas.",
    ],
    limites: [
      "Gastar mais não diz quantas pessoas a propaganda alcançou nem se ajudou a eleger.",
      "Material recebido pronto do partido não aparece.",
      "Com poucas campanhas (presidente), a soma pode ser puxada por uma ou duas campanhas grandes; a campanha típica confirma, ou não, a tendência.",
    ],
    sql: ["api/app/queries/pecas_geral.sql", "api/app/queries/pecas_eleitos.sql", "api/app/queries/pecas_municipio.sql", "api/app/queries/propaganda_totais.sql", "api/app/queries/propaganda_categorias.sql", "api/app/analises/q9.sql"],
    manchete: {
      pecas: "Nas campanhas a {cargos}, **{pecas} levam {faixa} de cada R$ 100 da propaganda**. Na de presidente, a internet leva R$ {internet}, e {peca}, {resto}.",
      tipos: "Nas campanhas a {cargos}, **{tipo} fica com {faixa} de cada R$ 100 da propaganda**. Na de presidente, {tipoPres} fica com R$ {valorPres}.",
      simples: "Em {ano}, as campanhas a {cargo} puseram **R$ {valor} de cada R$ 100 da propaganda {tipo}**.",
    },
    contexto: "Cada cargo aparece na sua eleição mais recente com dados dos seis estados.",
    cartao: {
      troca: "Na campanha a {cargo}, **a internet tomou o lugar de rádio, TV e vídeo**: de R$ {dIni} em {anoIni} para R$ {dFim} em {anoFim}, de cada R$ 100 da propaganda.",
      subida: "Na campanha a {cargo}, a internet foi de **R$ {dIni} em {anoIni} para R$ {dFim} em {anoFim}** de cada R$ 100 da propaganda.",
      tipica: "Na campanha típica, a internet foi de R$ {dIni} para R$ {dFim}, e rádio, TV e vídeo, de R$ {avIni} para R$ {avFim}.",
      impulsionamento: "{ano} foi a primeira eleição com impulsionamento pago na internet.",
      cruzamento: "entre {de} e {ate}, a internet passa rádio, TV e vídeo",
      cabeca: "{cargo}: de cada R$ 100 gastos com propaganda",
    },
  },

  p10: {
    id: "p10",
    resposta: "O que acontece com quem se elege: na eleição seguinte para o mesmo cargo, de cada 100 eleitos, quantos se reelegeram, se elegeram para outro cargo, perderam ou nem disputaram. E, no perfil de cada candidato, a carreira de 1998 a 2026 numa linha do tempo.",
    ondeVer: [
      { rotulo: "Ver a resposta na página inicial", href: "/#p10" },
      { rotulo: "Ver a carreira de um candidato", href: "/candidatos" },
    ],
    anos: "1998–2026",
    cargos: "Vereador, prefeito, deputado estadual e deputado federal (o destino); todos os cargos titulares (a carreira)",
    dados: ["candidato e candidatura (vw_candidatura)", "eleicao, cargo e rotulo_resultado", "resultado_candidatura (votos do 1º turno, só para o desempate)"],
    recorte: ["Titulares", "Eleições ordinárias", "Quem de fato disputou (candidatura que chegou à urna)", UFS],
    calculo: [
      "A carreira de uma pessoa é seguida por um identificador interno, mesmo quando ela troca de partido, de cargo ou de cidade. No mesmo ano, vale a candidatura disputada, eleita e mais votada.",
      "Destino de um mandato: o que a pessoa eleita fez na eleição seguinte para o mesmo cargo, 4 anos depois. Reeleito = eleito de novo para o mesmo cargo no mesmo lugar; outro cargo = eleito para outro cargo, inclusive no meio do mandato (um vereador eleito deputado dois anos depois); perdeu = disputou e não se elegeu; não disputou = nenhuma candidatura na eleição seguinte.",
      "Prefeito eleito pela segunda vez seguida no mesmo município que não disputou nada depois fica num grupo à parte: a lei não deixava tentar o terceiro mandato.",
      "Taxa de quem tentou a reeleição = reeleitos ÷ (reeleitos + quem tentou o mesmo cargo e perdeu).",
      "Uma vitória só: entre as pessoas que venceram a primeira eleição da base até 2010 (16 anos ou mais para continuar), a parte que não venceu nenhuma outra até 2026.",
      "Os extremos: quem mais disputou sem nunca se eleger e quem mais se elegeu, com todos os empatados. O critério está no SQL; os nomes não são escolhidos à mão.",
      "Na linha do tempo do perfil, cada ponto é uma eleição, na altura do cargo (de vereador a presidente); ponto cheio é eleito, ponto vazado é não eleito. Trocas de partido no perfil são uma comparação simples das siglas entre candidaturas seguidas.",
    ],
    limites: [
      "Quem estreou em 1998 pode ter tido carreira antes: a base começa nesse ano.",
      "Uma UF sem nenhum eleito na base na eleição seguinte fica fora daquele ciclo (em 2026, o Amapá, sem resultado de deputado).",
      "Não disputar não diz o motivo: aposentadoria, cargo de secretário, inelegibilidade ou morte entram juntos.",
      "No perfil, uma fusão de partidos ainda aparece como troca de sigla.",
    ],
    sql: ["api/app/analises/q10_carreira.sql", "api/app/queries/candidato_carreira.sql", "api/app/analises/q10.sql"],
    manchete: {
      padrao: "De cada 100 {quem} eleitos em {ano}, **{reeleitos} se reelegeram em {seguinte}**; {perderam} disputaram e perderam, e {fora} nem disputaram.",
      limite: "De cada 100 {quem} eleitos em {ano}, **{reeleitos} se reelegeram em {seguinte}**; {limite} estavam no 2º mandato seguido e não podiam tentar, e {perderam} disputaram e perderam.",
    },
    contexto: "Não disputar não diz o motivo: aposentadoria, cargo de secretário, inelegibilidade ou morte entram juntos.",
    cartao: {
      vitorias: "Carreira longa é exceção: de quem venceu a primeira eleição da base até {ate}, **{umaVez} de cada 100 nunca mais venceram outra** até {fim}.",
      tentaram: "Entre os {quem} que tentaram a reeleição em {seguinte}, **{taxa} de cada 100 venceram**.",
      "tentaram-maior": "Entre os {quem} que tentaram a reeleição em {seguinte}, **{taxa} de cada 100 venceram**: a maior taxa da série, que começa em {desde} (a menor foi {menor}, em {anoMenor}).",
      "tentaram-menor": "Entre os {quem} que tentaram a reeleição em {seguinte}, **{taxa} de cada 100 venceram**: a menor taxa da série, que começa em {desde}.",
      "sem-vitoria": "**{n} pessoas** disputaram as {eleicoes} eleições de {de} a {ate} e não venceram nenhuma.",
      "sem-vitoria-um": "**Uma pessoa** disputou as {eleicoes} eleições de {de} a {ate} e não venceu nenhuma.",
      "sem-vitoria-parcial": "**{n} pessoas** disputaram {disputas} das {eleicoes} eleições de {de} a {ate} e não venceram nenhuma.",
      recorde: "No outro extremo, {nome} ({uf}) venceu **{mandatos} das {disputas} eleições** que disputou, para {cargos}.",
      ressalva: "Disputar = candidatura de titular que chegou à urna. A base começa em 1998: quem estreou nesse ano pode ter carreira antes.",
    },
  },

  candidato: {
    id: "candidato",
    resposta: "Escolhido um nome, o mapa pinta cada município pela parte dos votos válidos do cargo que foi para essa candidatura. Para prefeito e vereador, destaca o município da disputa.",
    formula: { resultado: "parte no município", parcelas: ["votos da candidatura", "votos válidos do cargo no município"], operador: "÷" },
    ondeVer: [{ rotulo: "Abrir a visão Candidato", href: "/mapa?ver=candidato" }],
    anos: "1998–2026",
    cargos: "Titulares, de vereador a presidente",
    turno: "1º e 2º turno, separados",
    dados: ["votos_candidatura_municipio", "votos_partido_municipio (votos de legenda)", "candidatura, eleicao e municipio"],
    recorte: ["Deputados, senador e governador: os municípios da UF da candidatura", "Presidente: os seis estados do projeto", "Prefeito e vereador: o município da disputa, em destaque no estado"],
    calculo: [
      "Válidos do cargo = votos nominais de todas as candidaturas da mesma disputa + votos de legenda. Antes de 2018 o TSE não publica o voto de legenda por município: a parte de cada município é calculada só sobre os votos nominais.",
      "Cores em quintos dos municípios. Um deputado costuma ter quase 0% na maior parte do estado: se um quinto ou mais dos municípios fica abaixo de 0,5%, essa vira a primeira faixa e as outras quatro dividem o resto.",
      "Com 2º turno, cada turno tem o seu mapa; a variação é a diferença, em pontos, da parte dos válidos entre os dois.",
      "Prefeito e vereador disputam num município só, e não há votos por bairro ou seção: o mapa destaca o município da disputa, sem pintar uma proporção.",
    ],
    limites: [
      "Para presidente, o mapa cobre só os seis estados do projeto, não o país.",
      "Para prefeito e vereador, o mapa não mostra onde, dentro do município, vieram os votos.",
      "Mostra onde a candidatura teve votos, não por quê.",
    ],
    sql: ["api/app/queries/votos_municipio.sql", "api/app/queries/candidato_mapa.sql"],
  },
  legislativo: {
    id: "legislativo",
    resposta: "Quem ocupa as cadeiras do Senado, da Câmara e das Assembleias dos seis estados em 2018, 2022 e 2026: o viés ideológico de cada partido, o que as campanhas gastaram por cadeira e quantos eleitos já tinham mandato.",
    formula: { resultado: "custo da cadeira", parcelas: ["gasto de todas as campanhas ao cargo", "cadeiras em disputa"], operador: "÷" },
    ondeVer: [{ rotulo: "Ver o Legislativo", href: "/legislativo" }],
    anos: "2018, 2022 e 2026",
    cargos: "Senador, deputado federal e deputado estadual",
    dados: [
      "vies_partido: viés de cada partido por eleição, da pesquisa com parlamentares (Brazilian Legislative Surveys), de −100 a +100",
      "candidatura, eleicao, rotulo_resultado, partido e vagas",
      "vw_despesa_candidatura (sobre despesa_campanha), como na pergunta 1",
    ],
    recorte: ["Eleitos titulares", "Eleições ordinárias", `Só ${UFS}: da Câmara, 150 das 513 cadeiras; do Senado, 18 das 81`],
    calculo: [
      "Cada cadeira é um eleito. Câmara e Assembleias: os eleitos do ano. Senado: a composição da legislatura, com os eleitos no ano e os eleitos quatro anos antes (o mandato é de oito anos).",
      "Viés: o do partido pelo qual a pessoa foi eleita, na eleição em que foi eleita, de −100 (esquerda) a +100 (direita), com o erro padrão da pesquisa. Os senadores eleitos em 2014, antes da pesquisa, levam o viés de 2018 do mesmo partido (o PMDB, que virou MDB em 2017, leva o do MDB). O viés médio da casa é a média das cadeiras, cada uma pesando igual. Partido que só mudou de nome (PMDB → MDB, PRB → Republicanos, PR → PL, PPS → Cidadania, PTC → Agir) aparece com o nome em vigor no ano da composição; fusões e incorporações ficam separadas.",
      "Faixas do viés, cinco de 40 pontos cada: esquerda (abaixo de −60), centro-esquerda (−60 a −20), centro (−20 a +20), centro-direita (+20 a +60) e direita (acima de +60). As cores seguem a convenção usual, do vermelho (esquerda) ao azul (direita); são as faixas do score, não uma classificação oficial dos partidos.",
      "As cadeiras ficam em ordem de viés, da esquerda para a direita. Na leitura Renovação, elas se agrupam em blocos (reeleitos, já eleitos e estreantes, cada bloco na ordem do viés); na leitura Custo, podem ser ordenadas do maior para o menor gasto (ou o contrário) e filtradas por faixa do viés, que apaga as cadeiras das outras faixas. Na leitura Partido, as cores são aproximações da identidade visual de cada partido, escolhidas pelo projeto (não vêm dos dados).",
      "Custo da cadeira (pergunta 1): gasto de todas as campanhas ao cargo, inclusive as derrotadas e as que não chegaram a disputar, ÷ cadeiras em disputa no ano. Por partido, o gasto das campanhas do partido ÷ cadeiras que ele ganhou. Na cadeira, o gasto do próprio eleito, colorido pelo quarto da casa em que ele está.",
      "Renovação: reeleito venceu para a mesma casa e estado na eleição anterior (no Senado, oito anos antes); já eleito venceu outra eleição na base, para qualquer cargo, desde 1998; estreante não tem vitória na base.",
    ],
    limites: [
      "Só seis estados: o plenário inteiro da Câmara e do Senado mostra as outras cadeiras em contorno, sem partido.",
      "O viés é do partido, não de cada parlamentar; e nem todo partido foi medido em toda onda da pesquisa (a ficha de cada cadeira avisa quando o valor vem de outra onda, de fusão ou de um partido de referência).",
      "Quem assumiu como suplente não aparece: a cadeira é de quem foi eleito.",
      "Estreante quer dizer sem vitória na base (desde 1998 e só nestes seis estados), não sem carreira política.",
      "Valores de campanha sem correção pela inflação; não há despesas antes de 2018.",
    ],
    sql: ["api/app/analises/legislativo.sql"],
    manchete: {
      caindo: "Cada vez menos gente nova: na Câmara, os estreantes eram {antes} de cada 100 eleitos dos seis estados em {anoAntes}; **em {ano}, {depois}**.",
      padrao: "Na Câmara, os estreantes eram {antes} de cada 100 eleitos dos seis estados em {anoAntes}; **em {ano}, {depois}**.",
    },
    contexto: "Estreante é quem não tinha nenhuma vitória na base, de 1998 em diante e nestes seis estados.",
  },
};

/** As dez perguntas de pesquisa, no texto do dossiê. Sem `id`, a plataforma ainda não responde: a /sobre diz "Em breve". */
/**
 * O "Como calculamos" da camada Dinheiro do mapa (VisaoDinheiro): além da regra da análise, as medidas e os blocos que só
 * o mapa mostra (gasto por eleitor, cada cadeira, quartis, quem mais gastou...). A /sobre usa METODOLOGIA.dinheiro.
 */
export const CALCULO_MAPA_DINHEIRO: string[] = [
      "Gasto por vaga: soma dos gastos declarados por todas as campanhas ao cargo, inclusive as derrotadas, ÷ número de vagas. Não é salário nem o custo do mandato. Cidades de porte semelhante: a mediana das cidades com eleitorado parecido; estado: soma de todos os gastos ÷ soma de todas as vagas.",
      "Gasto por eleitor: a mesma soma de gastos ÷ eleitores aptos do lugar no 1º turno. Parte pública: dinheiro dos fundos Eleitoral e Partidário ÷ tudo o que as campanhas ao cargo receberam. No mapa, os estados ficam em três faixas (terços dos seis) e as cidades em faixas fixas, iguais em todos os estados e anos.",
      "Cobertura: junto do número vai quantas candidaturas têm prestação de contas final na base. Quem não tem entra com zero nas somas (o valor é desconhecido, e o total pode estar incompleto). “Na base” não quer dizer contas aprovadas pela Justiça Eleitoral.",
      "Onde o dinheiro foi gasto: as despesas em grupos de categoria do TSE (propaganda impressa e de rua, internet, rádio e TV, militância e eventos, pessoal, serviços, transporte, estrutura, outros). São valores contratados, não pagos, e o município é o da candidatura, não o do fornecedor.",
      "Todo o dinheiro de campanha (P2): o maior valor entre receitas e despesas declaradas, para considerar também campanhas que receberam material. Só o dinheiro público (P8): o que veio do Fundo Eleitoral e do Fundo Partidário, inclusive por meio de outro candidato.",
      "Prefeito, governador e senador: se quem teve o maior gasto declarado venceu. Ficam de fora disputas com um só candidato, prestação de contas incompleta, sem gasto ou com empate no maior gasto.",
      "Teste estatístico: comparação de duas proporções com 95% de confiança; o projeto só destaca diferenças de pelo menos 20% (regra do projeto). Sem diferença estatística não quer dizer sem relação; com diferença, não quer dizer causa.",
      "Fonte: TSE (prestação de contas final ou regularização). Só titulares, eleições ordinárias e quem disputou; dinheiro de 2018 em diante. Quem não tem a prestação final na base aparece como “Não informado”. Campanhas que não chegaram a disputar entram no gasto, como na Pergunta 1 (o custo da cadeira soma o gasto delas), e o painel diz quanto é e quantas são quando há alguma.",
      "Eleição anterior: a variação é nominal, sem correção pela inflação, e só entre eleições do mesmo tipo (vereador 2020 × 2024; deputado 2018 × 2022).",
      "Quanto cada partido gastou: a soma dos gastos declarados pelas campanhas do partido ao cargo, no mesmo recorte do número (cidade, porte, estado ou os seis). Quanto custou um voto: esse gasto ÷ votos nominais no 1º turno (o voto só na legenda não entra).",
      "Quartis: os candidatos que entregaram as contas e declararam algum gasto, em quatro grupos de tamanho aproximado, do que menos ao que mais gastou, comparando cada um com os do mesmo recorte (valores iguais ficam no mesmo grupo). Quem não declarou gasto e quem não entregou as contas aparecem à parte. Numa cidade, só com pelo menos 8 candidatos com gasto (não vale para prefeito).",
      "Ano a ano: o mesmo cargo nas eleições com dados de dinheiro, no mesmo lugar; valores da época, e as partes (parte pública, fatia dos 25% que mais gastaram) comparadas em pontos percentuais.",
      "Quem mais gastou: as 10 campanhas de maior gasto declarado no recorte, entre todos os que disputaram ou só entre os eleitos; a parte pública é o que veio do Fundo Eleitoral e do Fundo Partidário no que a campanha recebeu.",
      "Cada cadeira: gasto de todas as campanhas ao cargo, inclusive as que não chegaram a disputar, ÷ cadeiras em disputa no recorte; o eleito típico é a mediana do gasto dos eleitos que entregaram as contas.",
      "Dependeu do dinheiro público: mais da metade do que a campanha recebeu veio do Fundo Eleitoral e do Fundo Partidário. “De cada 100” arredonda pelos maiores restos para somar 100; com menos de 20 pessoas, mostra a conta de verdade (ex.: 2 de 3).",
];

/** O "Como calculamos" da pergunta 9 no mapa (tela Propaganda da camada Dinheiro: parte do gasto, barra, nuvem e peças). */
export const CALCULO_P9_MAPA: string[] = [
  "Parte do gasto: as despesas de propaganda (impressos e rua; rádio, TV e vídeo; internet) ÷ todas as despesas declaradas pelas campanhas ao cargo no recorte (cidade, estado ou os seis estados), pelos grupos de categoria do TSE.",
  "De cada R$ 100 em propaganda: as despesas de propaganda viram peças (santinho, adesivo, Facebook...) pelo dicionário da pergunta 9 (api/app/nuvem.py), e o valor de cada peça é somado no tipo dela; o que não se encaixa em nenhum tipo fica em “Outra propaganda”. O tamanho da palavra na nuvem e a lista das maiores peças usam o mesmo valor.",
  "Todos os candidatos ou só os eleitos: a escolha vale para a barra, a nuvem e as maiores peças. O filtro de porte de cidade não se aplica à propaganda.",
  "Os valores são o que foi contratado e declarado ao TSE na prestação de contas, não necessariamente o que foi pago, sem correção pela inflação.",
  "Material recebido pronto do partido, como programas de rádio e TV, não entra. Gastar mais não diz quantas pessoas a propaganda alcançou nem se ajudou a eleger.",
  "Para uma campanha só, ao lado da campanha típica do mesmo cargo, ano e estado, veja o perfil do candidato.",
];

/** O "Como calculamos" da pergunta 8 no mapa (eleitos × não eleitos, no público e no privado: PublicoPrivado). */
export const CALCULO_P8_MAPA: string[] = [
  "De onde veio: as somas de cada grupo (eleitos e não eleitos), sem os repasses entre candidatos, para o mesmo real não contar duas vezes. Fundos públicos = Fundo Eleitoral + Fundo Partidário.",
  "Candidato típico: a mediana do total recebido em cada grupo, contando o que cada um recebeu, inclusive de outros candidatos. A divisão entre público e privado está nas barras, que usam as somas de cada grupo.",
  "Maioria pública: mais da metade do que o candidato recebeu veio dos fundos. Quem não recebeu nada conta no total do grupo.",
  "Parte pública ao longo do tempo: valores da época, sem correção pela inflação; a diferença é em pontos percentuais (p.p.).",
  `Prefeito e vereador, com uma cidade escolhida: as contas são só dos candidatos daquela cidade. Com menos de ${MINIMO_CADA_100} pessoas num grupo, mostramos a contagem (ex.: 2 de 3) em vez de "de cada 100".`,
  "Na cidade, 'quem recebeu mais dinheiro público' compara cada candidato só com os concorrentes daquela cidade. Para vereador, em quatro grupos de quem recebeu (com poucos candidatos, mostramos a contagem); para prefeito, se quem mais recebeu venceu, só quando todos entregaram as contas e não há empate.",
  "Andar junto não prova que o dinheiro faz ganhar: os partidos mandam mais dinheiro para quem já tem mais chance.",
];

export const PERGUNTAS: { n: number; texto: string; id?: IdMetodologia }[] = [
  { n: 1, texto: "Qual é o custo por cadeira conquistada?", id: "p1" },
  { n: 2, texto: "Existe relação entre o patrimônio do candidato e a taxa de sucesso eleitoral?", id: "p2" },
  { n: 3, texto: "Como as características socioeconômicas dos municípios se relacionam com votação partidária e abstenção?", id: "p3" },
  { n: 4, texto: "Grau de instrução dos candidatos versus o da população?", id: "p4" },
  { n: 5, texto: "Qual é a quantidade e a proporção de votos de legenda recebidos por cada partido?", id: "p5" },
  { n: 6, texto: "Qual a relação entre a idade da população do município com o viés político?", id: "p6" },
  { n: 7, texto: "Qual o viés político do município/região na linha do tempo?", id: "p7" },
  { n: 8, texto: "Candidatos eleitos e não eleitos apresentam diferenças no uso de recursos públicos e privados?", id: "p8" },
  { n: 9, texto: "Onde o candidato investe em propaganda?", id: "p9" },
  { n: 10, texto: "Como ocorre a permanência e a trajetória dos políticos na carreira eleitoral ao longo do tempo?", id: "p10" },
];

/** Fora das dez perguntas, mas com metodologia própria na /sobre. */
export const TAMBEM: { texto: string; id: IdMetodologia; icone: "mapa" | "plenario" }[] = [
  { texto: "Onde se falta mais, município a município, e como a abstenção anda com renda e escolaridade?", id: "mapa", icone: "mapa" },
  { texto: "Onde um candidato teve votos, município a município?", id: "candidato", icone: "mapa" },
  { texto: "Quem ocupa as cadeiras do Legislativo, com que viés e a que custo?", id: "legislativo", icone: "plenario" },
];

/** Regras que valem para todas as análises (antes "Como lemos os dados" na /sobre). */
export const REGRAS_GERAIS: string[] = [
  "Só entram eleições ordinárias e candidaturas de titulares nas análises; vices e suplentes só têm resultado a partir de 2022.",
  "Em 2024 o TSE não divulgou a situação do registro; usamos o resultado para saber quem disputou.",
  "Gastos: prestação final (ou regularização da omissão), sem transferências para outros candidatos ou partidos.",
  "A carreira de uma pessoa é seguida por um identificador interno; a turma de 1998 inclui quem já tinha carreira antes.",
  "“Eleito” é o resultado divulgado pelo TSE, inclusive por média ou quociente partidário.",
  "Valores em reais da época, sem correção pela inflação.",
];

// ---------- Escopo de relance: o que existe em cada ano ----------

/** dado: existe naquele ano; censo: a eleição daquele ano é comparada com o Censo da linha. */
export type Cobertura = "dado" | "censo";

export interface LinhaEscopo { dado: string; nota: string; anos: Partial<Record<number, Cobertura>> }

/** Anos de eleição ordinária da base: 1998 a 2026, de dois em dois. */
export const ANOS_ELEICAO = Array.from({ length: 15 }, (_, i) => 1998 + 2 * i);

const de = (a0: number, a1: number, c: Cobertura) =>
  Object.fromEntries(ANOS_ELEICAO.filter((a) => a >= a0 && a <= a1).map((a) => [a, c])) as Partial<Record<number, Cobertura>>;

export const ESCOPO: LinhaEscopo[] = [
  { dado: "Candidaturas e votação", nota: "carreira e perfil", anos: de(1998, 2026, "dado") },
  { dado: "Participação e abstenção", nota: "o mapa (pergunta 3)", anos: de(2008, 2026, "dado") },
  { dado: "Censo 2010", nota: "Atlas do Desenvolvimento Humano", anos: de(2008, 2012, "censo") },
  { dado: "Censo 2022", nota: "IBGE", anos: de(2020, 2024, "censo") },
  { dado: "Instrução dos eleitos × população", nota: "pergunta 4, com o Censo 2022", anos: { 2020: "censo", 2024: "censo" } },
  { dado: "Voto de legenda", nota: "pergunta 5", anos: de(2018, 2026, "dado") },
  { dado: "Receitas e despesas", nota: "perguntas 1, 2, 8 e 9", anos: de(2018, 2026, "dado") },
  { dado: "Fotos dos candidatos", nota: "banco à parte (bdr_fotos)", anos: de(2018, 2026, "dado") },
];

/** Anos em trechos contínuos (de dois em dois), por escrito: [2008, 2010, 2018] → "2008–2010 e 2018". */
export function trechosDeAnos(anos: number[]): string {
  const ord = [...new Set(anos)].sort((a, b) => a - b);
  const trechos: [number, number][] = [];
  for (const a of ord) {
    const ult = trechos[trechos.length - 1];
    if (ult && a - ult[1] === 2) ult[1] = a;
    else trechos.push([a, a]);
  }
  const txt = trechos.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`));
  return txt.length > 1 ? `${txt.slice(0, -1).join(", ")} e ${txt[txt.length - 1]}` : txt[0] ?? "";
}

/** Uma linha da matriz em palavras, para o celular e para leitores de tela. */
export function escopoEmTexto(l: LinhaEscopo): string {
  const anos = Object.keys(l.anos).map(Number).sort((a, b) => a - b);
  if (!Object.values(l.anos).includes("censo")) return trechosDeAnos(anos);
  // o Censo vale para anos soltos, um a um: "comparado com 2008, 2010 e 2012"
  return `comparado com ${anos.slice(0, -1).join(", ")} e ${anos[anos.length - 1]}`;
}

/** O "Como calculamos" de cada tela da camada Dinheiro: a 8 e a 9 têm texto próprio; a 1 usa o geral da camada. */
export const calculoMapaDinheiro = (tela: Tela): string[] =>
  tela === "propaganda" ? CALCULO_P9_MAPA : tela === "publico" ? CALCULO_P8_MAPA : CALCULO_MAPA_DINHEIRO;
