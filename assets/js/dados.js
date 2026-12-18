/* ==========================================================
   dados.js — fonte única de verdade
   Todas as datas no formato MM-DD (mês-dia), sem ano.
   O ano vem de ANO_LETIVO e é aplicado no utils.js.
   Períodos aceitam: "01-26"  ou  { ini: "02-01", fim: "02-05" }
   Listas aceitam:   ["03-20", "07-08"]
   diasLetivos e status são CALCULADOS, não digitados.
   ========================================================== */

const ANO_LETIVO = 2027;

const FERIADOS_NACIONAIS = [
  "01-01", // Confraternização Universal
  "02-09", // Carnaval
  "03-26", // Sexta-feira Santa
  "04-21", // Tiradentes
  "05-01", // Dia do Trabalho
  "05-27", // Corpus Christi (Páscoa 28/03 + 60 dias)
  "09-07", // Independência do Brasil
  "10-12", // Nossa Senhora Aparecida
  "11-02", // Finados
  "11-15", // Proclamação da República
  "11-20", // Consciência Negra
  "12-25"  // Natal
];

const UNIDADES = [
  {
    nome: "Araxá", sigla: "CDBA",
    inicio: "02-02", fim: "12-11",
    semPedagogica: "01-26",
    etapas: [
      { nome: "1ª", ini: "02-02", fim: "04-17" },
      { nome: "2ª", ini: "04-20", fim: "08-14" },
      { nome: "3ª", ini: "08-17", fim: "11-27" }
    ],
    conselhoFinal: "12-04", entregaResultado: "12-11",
    feriasJulho: { ini: "07-13", fim: "07-24" },
    festaFamilia: "06-06", festaJunina: "06-20",
    feriados: ["08-15"],
    obs: ["Entrega de resultados aguardando assinatura da direção.", "Festa Junina remarcada para 20/06."]
  },
  {
    nome: "Belo Horizonte", sigla: "CSBH",
    inicio: "02-03", fim: "12-10",
    semPedagogica: "01-29",
    etapas: [
      { nome: "1ª", ini: "02-03", fim: "04-10" },
      { nome: "2ª", ini: "04-13", fim: "07-03" },
      { nome: "3ª", ini: "08-03", fim: "11-20" }
    ],
    conselhoFinal: "12-03", entregaResultado: "12-10",
    feriasJulho: { ini: "07-06", fim: "07-31" },
    festaFamilia: "05-16", festaJunina: "06-26",
    feriados: ["08-15"],
    obs: ["2ª etapa mais curta que as demais — conferir carga horária."]
  },
  {
    nome: "Núcleo Bandeirante", sigla: "CSNB",
    inicio: "02-10", fim: "12-15",
    semPedagogica: "02-02",
    etapas: [
      { nome: "1ª", ini: "02-10", fim: "04-24" },
      { nome: "2ª", ini: "04-27", fim: "08-21" },
      { nome: "3ª", ini: "08-24", fim: "12-02" }
    ],
    conselhoFinal: "12-09", entregaResultado: null,
    feriasJulho: { ini: "07-20", fim: "07-31" },
    festaFamilia: "08-29", festaJunina: "06-12",
    feriados: ["11-30"],
    obs: ["Data de entrega de resultado não definida."]
  },
  {
    nome: "Goiânia", sigla: "CSG",
    inicio: "02-02", fim: "12-08",
    semPedagogica: "01-28",
    etapas: [
      { nome: "1ª", ini: "02-02", fim: "04-17" },
      { nome: "2ª", ini: "04-20", fim: "08-07" },
      { nome: "3ª", ini: "08-10", fim: "11-27" }
    ],
    conselhoFinal: "12-02", entregaResultado: "12-08",
    feriasJulho: { ini: "07-13", fim: "07-24" },
    festaFamilia: "06-13", festaJunina: "06-19",
    feriados: ["10-24"],
    obs: ["Calendário completo e conforme."]
  },
  {
    nome: "Campos dos Goytacazes", sigla: "CSCG",
    inicio: "02-04", fim: "12-11",
    semPedagogica: "01-30",
    etapas: [
      { nome: "1ª", ini: "02-04", fim: "04-18" },
      { nome: "2ª", ini: "04-21", fim: "08-14" },
      { nome: "3ª", ini: "08-17", fim: "11-27" }
    ],
    conselhoFinal: "12-04", entregaResultado: "12-11",
    feriasJulho: { ini: "07-06", fim: "07-17" },
    festaFamilia: "06-27", festaJunina: "06-13",
    feriados: ["05-28", "08-15"],
    obs: ["20/11 é feriado nacional e já consta na lista geral."]
  },
  {
    nome: "Jacarezinho", sigla: "CSJ",
    inicio: "02-02", fim: null,
    semPedagogica: "01-26",
    etapas: [
      { nome: "1ª", ini: "02-02", fim: "04-17" },
      { nome: "2ª", ini: "04-20", fim: "08-14" },
      { nome: "3ª", ini: null, fim: null }
    ],
    conselhoFinal: null, entregaResultado: null,
    feriasJulho: { ini: "07-13", fim: "07-24" },
    festaFamilia: "07-18", festaJunina: "06-19",
    feriados: ["11-15"],
    obs: ["3ª etapa sem datas cadastradas.", "Fim do ano letivo e conselho final pendentes."]
  },
  {
    nome: "Santa Rosa", sigla: "CSSR",
    inicio: "02-03", fim: "12-14",
    semPedagogica: "01-27",
    etapas: [
      { nome: "1ª", ini: "02-03", fim: "05-17" },
      { nome: "2ª", ini: "05-17", fim: "09-08" },
      { nome: "3ª", ini: "09-08", fim: "12-14" }
    ],
    conselhoFinal: "12-02", entregaResultado: "12-09",
    feriasJulho: { ini: "07-19", fim: "07-30" },
    festaFamilia: ["03-20", "07-08"], festaJunina: "06-05",
    feriados: ["07-08"],
    obs: ["Calendário validado na última revisão."]
  },
  {
    nome: "Região Oceânica", sigla: "CSRO",
    inicio: "02-10", fim: "12-16",
    semPedagogica: "02-03",
    etapas: [
      { nome: "1ª", ini: "02-10", fim: "04-24" },
      { nome: "2ª", ini: "04-27", fim: "08-21" },
      { nome: "3ª", ini: "08-24", fim: "12-09" }
    ],
    conselhoFinal: "12-10", entregaResultado: "12-16",
    feriasJulho: { ini: "07-20", fim: "07-31" },
    festaFamilia: "09-19", festaJunina: "06-26",
    feriados: ["04-23"],
    obs: ["Cronograma completo. Festa da Família agendada para setembro."]
  },
  {
    nome: "Resende", sigla: "CSR",
    inicio: "02-04", fim: "12-11",
    semPedagogica: { ini: "02-01", fim: "02-05" },
    etapas: [
      { nome: "1ª", ini: "02-04", fim: "04-17" },
      { nome: "2ª", ini: "04-20", fim: "08-07" },
      { nome: "3ª", ini: "08-10", fim: "11-27" }
    ],
    conselhoFinal: "12-04", entregaResultado: "12-11",
    feriasJulho: { ini: "07-06", fim: "07-17" },
    festaFamilia: "06-13", festaJunina: "06-12",
    feriados: ["09-29"],
    obs: []
  },
  {
    nome: "Nossa Senhora da Vitória", sigla: "CSNSV",
    inicio: "02-03", fim: "12-10",
    semPedagogica: "01-29",
    etapas: [
      { nome: "1ª", ini: "02-03", fim: "04-17" },
      { nome: "2ª", ini: "04-20", fim: "08-14" },
      { nome: "3ª", ini: "08-17", fim: "11-27" }
    ],
    conselhoFinal: "12-03", entregaResultado: "12-10",
    feriasJulho: { ini: "07-13", fim: "07-24" },
    festaFamilia: "06-06", festaJunina: "06-19",
    feriados: ["04-24", "09-08"],
    obs: ["Calendário validado."]
  },
  {
    nome: "Jardim Camburi", sigla: "CSJC",
    inicio: "02-02", fim: "12-11",
    semPedagogica: null,
    etapas: [
      { nome: "1ª", ini: "02-02", fim: "04-17" },
      { nome: "2ª", ini: "04-20", fim: "08-14" },
      { nome: "3ª", ini: "08-17", fim: "11-27" }
    ],
    conselhoFinal: "12-04", entregaResultado: "12-11",
    feriasJulho: { ini: "07-13", fim: "07-24" },
    festaFamilia: null, festaJunina: "06-26",
    feriados: ["09-08"],
    obs: ["Semana Pedagógica sem data cadastrada.", "Festa da Família ainda não definida."]
  }
];
