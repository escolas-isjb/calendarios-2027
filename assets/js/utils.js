/* ==========================================================
   utils.js — datas (MM-DD), períodos, cálculos, status
   O ano nunca é digitado: vem de ANO_LETIVO (dados.js).
   Depende de: dados.js (ANO_LETIVO, FERIADOS_NACIONAIS, UNIDADES)
   ========================================================== */

const MESES = ["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"];
const MIN_LEGAL = 200;
const ANO_BASE = (typeof ANO_LETIVO !== "undefined") ? ANO_LETIVO : 2027;

const CURTA_RE = /^\d{2}-\d{2}$/;
const COMPLETA_RE = /^\d{4}-\d{2}-\d{2}$/;

/* ---------------- conversão de data ---------------- */

function isoDe(d) {
  const a = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${a}-${m}-${dia}`;
}

function ehDataCurta(v) {
  if (typeof v !== "string" || !CURTA_RE.test(v)) return false;
  const d = new Date(`${ANO_BASE}-${v}T00:00:00`);
  if (isNaN(d.getTime())) return false;
  return isoDe(d).slice(5) === v;
}

function ehDataCompleta(v) {
  if (typeof v !== "string" || !COMPLETA_RE.test(v)) return false;
  if (v.slice(0, 4) !== String(ANO_BASE)) return false;
  const d = new Date(v + "T00:00:00");
  if (isNaN(d.getTime())) return false;
  return isoDe(d) === v;
}

function ehDataValida(v) {
  return ehDataCurta(v) || ehDataCompleta(v);
}

function paraISO(v) {
  if (ehDataCompleta(v)) return v;
  if (ehDataCurta(v)) return `${ANO_BASE}-${v}`;
  return null;
}

/* ---------------- períodos (data única ou intervalo) ---------------- */

function normalizaPeriodo(v) {
  if (v === null || v === undefined || v === "") return null;

  if (typeof v === "string") {
    const iso = paraISO(v);
    return iso ? { ini: iso, fim: null, invalido: false } : null;
  }

  if (typeof v === "object") {
    const ini = paraISO(v.ini);
    if (!ini) return null;

    if (v.fim === null || v.fim === undefined || v.fim === "") {
      return { ini, fim: null, invalido: false };
    }

    const fim = paraISO(v.fim);
    if (!fim) return { ini, fim: null, invalido: true };
    return { ini, fim, invalido: false };
  }

  return null;
}

function periodoValido(v) {
  const p = normalizaPeriodo(v);
  if (!p || p.invalido) return false;
  if (p.fim && p.fim < p.ini) return false;
  return true;
}

/* ---------------- listas de datas (festas, feriados) ---------------- */

function normalizaLista(v) {
  if (v === null || v === undefined || v === "") return [];
  if (Array.isArray(v)) return v.filter(x => x !== null && x !== undefined && x !== "");
  return [v];
}

function listaValida(v) {
  const l = normalizaLista(v);
  if (!l.length) return false;
  return l.every(x => paraISO(x) !== null);
}

/* ---------------- formatação ---------------- */

function fmtData(v) {
  const txt = (v && typeof v === "object") ? v.ini : v;
  const iso = paraISO(txt);
  if (!iso) return "—";
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/* Mantida por compatibilidade: app.js e render.js ainda chamam este nome.
   Devolve o mesmo que fmtData, ou seja, dd/mm — sem ano. */
function fmtDataLonga(v) {
  return fmtData(v);
}

function fmtPeriodo(v) {
  const p = normalizaPeriodo(v);
  if (!p) return "—";
  if (!periodoValido(v)) return "⚠ data inválida";
  if (!p.fim || p.fim === p.ini) return fmtData(p.ini);
  return `${fmtData(p.ini)} a ${fmtData(p.fim)}`;
}

function fmtPeriodoCurto(v) {
  const p = normalizaPeriodo(v);
  if (!periodoValido(v)) return "—";
  if (!p.fim || p.fim === p.ini) return fmtData(p.ini);
  return `${fmtData(p.ini)} – ${fmtData(p.fim)}`;
}

function fmtLista(v) {
  const l = normalizaLista(v);
  if (!l.length) return "—";
  if (!listaValida(v)) return "⚠ data inválida";
  return l.map(fmtData).join(" · ");
}

/* ---------------- posição na timeline ---------------- */

function fracaoAno(v) {
  const txt = (v && typeof v === "object") ? v.ini : v;
  const iso = paraISO(txt);
  if (!iso) return 0;
  const d = new Date(iso + "T00:00:00");
  const ini = new Date(d.getFullYear(), 0, 1);
  return Math.floor((d - ini) / 86400000) / 365;
}

/* ---------------- texto e data de geração ---------------- */

function escapeHtml(s) {
  if (s && typeof s === "object") s = s.ini ? fmtPeriodo(s) : String(s.nome || "");
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function dataAtual() {
  return new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

/* ---------------- feriados ---------------- */

function feriadosDaUnidade(u) {
  const nacionais = (typeof FERIADOS_NACIONAIS !== "undefined" ? FERIADOS_NACIONAIS : [])
    .map(paraISO).filter(Boolean);
  const municipais = normalizaLista(u.feriados).map(paraISO).filter(Boolean);
  return [...new Set([...nacionais, ...municipais])];
}

/* ---------------- dias letivos (calculado) ---------------- */

function diasLetivos(u) {
  const ini = paraISO(u.inicio);
  const fim = paraISO(u.fim);
  if (!ini || !fim || fim < ini) return null;

  const feriados = new Set(feriadosDaUnidade(u));
  const ferias = periodoValido(u.feriasJulho) ? normalizaPeriodo(u.feriasJulho) : null;

  let total = 0;
  const cursor = new Date(ini + "T00:00:00");
  const limite = new Date(fim + "T00:00:00");

  while (cursor <= limite) {
    const dow = cursor.getDay();
    const iso = isoDe(cursor);
    const fimDeSemana = dow === 0 || dow === 6;
    const feriado = feriados.has(iso);
    const emFerias = ferias && iso >= ferias.ini && iso <= (ferias.fim || ferias.ini);

    if (!fimDeSemana && !feriado && !emFerias) total++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return total;
}

/* ---------------- pendências ---------------- */

const CATS_PENDENCIA = ["Datas ausentes", "Inconsistências", "Dias letivos"];

function pendenciasUnidade(u) {
  const p = [];
  const add = (texto, nivel, cat) => p.push({ texto, nivel, cat });
  const etapas = Array.isArray(u.etapas) ? u.etapas : [];

  const AUSENTE = "Datas ausentes";
  const INCONS  = "Inconsistências";
  const DIAS    = "Dias letivos";

  if (!paraISO(u.inicio)) add("Início do ano letivo não definido.", "crit", AUSENTE);
  if (!paraISO(u.fim))    add("Fim do ano letivo não definido.", "crit", AUSENTE);

  [0, 1, 2].forEach(i => {
    const e = etapas[i];
    const nome = (e && e.nome) ? e.nome : `${i + 1}ª`;
    if (!e || !paraISO(e.ini) || !paraISO(e.fim)) {
      add(`${nome} etapa sem datas completas.`, "crit", AUSENTE);
    } else if (paraISO(e.fim) < paraISO(e.ini)) {
      add(`${nome} etapa com fim anterior ao início.`, "crit", INCONS);
    }
  });

  const statusPeriodo = v => {
    if (v === null || v === undefined || v === "") return "vazio";
    return periodoValido(v) ? "ok" : "invalido";
  };

  const semPed = statusPeriodo(u.semPedagogica);
  if (semPed === "vazio") add("Semana pedagógica não definida.", "warn", AUSENTE);
  if (semPed === "invalido") add("Semana pedagógica com data inválida.", "crit", INCONS);

  const ferias = statusPeriodo(u.feriasJulho);
  if (ferias === "vazio") add("Férias de julho não definidas.", "warn", AUSENTE);
  if (ferias === "invalido") add("Férias de julho com data inválida.", "crit", INCONS);

  if (!paraISO(u.conselhoFinal))    add("Conselho final não definido.", "warn", AUSENTE);
  if (!paraISO(u.entregaResultado)) add("Entrega de resultado não definida.", "warn", AUSENTE);

  const festaFam = normalizaLista(u.festaFamilia);
  if (!festaFam.length) add("Festa da Família não definida.", "warn", AUSENTE);
  else if (!listaValida(u.festaFamilia)) add("Festa da Família com data inválida.", "crit", INCONS);

  const festaJun = normalizaLista(u.festaJunina);
  if (!festaJun.length) add("Festa Junina não definida.", "warn", AUSENTE);
  else if (!listaValida(u.festaJunina)) add("Festa Junina com data inválida.", "crit", INCONS);

  const iniAno = paraISO(u.inicio);
  const fimAno = paraISO(u.fim);

  if (iniAno && etapas[0] && paraISO(etapas[0].ini) && paraISO(etapas[0].ini) < iniAno) {
    add("1ª etapa começa antes do início do ano letivo.", "crit", INCONS);
  }

  const ultima = etapas[etapas.length - 1];
  if (fimAno && ultima && paraISO(ultima.fim) && paraISO(ultima.fim) > fimAno) {
    add("Última etapa termina depois do fim do ano letivo.", "crit", INCONS);
  }

  const entrega = paraISO(u.entregaResultado);
  if (fimAno && entrega && entrega < fimAno) {
    add("Entrega de resultado anterior ao fim do ano letivo.", "warn", INCONS);
  }

  const dl = diasLetivos(u);
  if (dl !== null && dl < MIN_LEGAL) {
    add(`Dias letivos abaixo do mínimo (${dl} < ${MIN_LEGAL}).`, "crit", DIAS);
  }

  return p;
}

function statusDerivado(u) {
  const p = pendenciasUnidade(u);
  if (p.some(x => x.nivel === "crit")) return "erro";
  if (p.length) return "incompleta";
  return "validada";
}

/* ---------------- matriz: grupos e campos ---------------- */

const GRUPOS_MATRIZ = [
  { label: "Período letivo",    keys: ["inicio", "fim", "semPedagogica", "diasLetivos"] },
  { label: "Etapas",            keys: ["e1", "e2", "e3"] },
  { label: "Recesso e eventos", keys: ["feriasJulho", "festaFamilia", "festaJunina"] },
  { label: "Fechamento",        keys: ["conselhoFinal", "entregaResultado"] }
];

const LABELS_CAMPO = {
  inicio: "Início",
  fim: "Fim",
  semPedagogica: "Sem. Pedagógica",
  diasLetivos: "Dias Letivos",
  e1: "1ª Etapa",
  e2: "2ª Etapa",
  e3: "3ª Etapa",
  feriasJulho: "Férias Julho",
  festaFamilia: "Festa Família",
  festaJunina: "Festa Junina",
  conselhoFinal: "Cons. Final",
  entregaResultado: "Entrega Result."
};

const CAMPOS_MATRIZ = GRUPOS_MATRIZ.flatMap(g =>
  g.keys.map(k => ({ key: k, label: LABELS_CAMPO[k] }))
);

const INICIOS_GRUPO = (() => {
  let acc = 0;
  return GRUPOS_MATRIZ.map(g => { const i = acc; acc += g.keys.length; return i; });
})();

/* ---------------- status por campo ---------------- */

function statusCampo(u, campo) {
  const e = i => (Array.isArray(u.etapas) && u.etapas[i]) || {};
  const etapaOk = i => {
    const ini = paraISO(e(i).ini);
    const fim = paraISO(e(i).fim);
    return !!ini && !!fim && fim >= ini;
  };

  switch (campo) {
    case "inicio":           return paraISO(u.inicio) ? "ok" : "warn";
    case "fim":              return paraISO(u.fim) ? "ok" : "warn";
    case "semPedagogica":    return periodoValido(u.semPedagogica) ? "ok" : (u.semPedagogica ? "crit" : "warn");
    case "e1":               return etapaOk(0) ? "ok" : "crit";
    case "e2":               return etapaOk(1) ? "ok" : "crit";
    case "e3":               return etapaOk(2) ? "ok" : "crit";
    case "conselhoFinal":    return paraISO(u.conselhoFinal) ? "ok" : "warn";
    case "entregaResultado": return paraISO(u.entregaResultado) ? "ok" : "warn";
    case "feriasJulho":      return periodoValido(u.feriasJulho) ? "ok" : (u.feriasJulho ? "crit" : "warn");
    case "festaFamilia": {
      const l = normalizaLista(u.festaFamilia);
      if (!l.length) return "warn";
      return listaValida(u.festaFamilia) ? "ok" : "crit";
    }
    case "festaJunina": {
      const l = normalizaLista(u.festaJunina);
      if (!l.length) return "warn";
      return listaValida(u.festaJunina) ? "ok" : "crit";
    }
    case "diasLetivos": {
      const dl = diasLetivos(u);
      if (dl === null) return "crit";
      return dl >= MIN_LEGAL ? "ok" : "crit";
    }
  }
  return "ok";
}

function valorCampo(u, key) {
  const e = i => (Array.isArray(u.etapas) && u.etapas[i]) || {};

  switch (key) {
    case "inicio":           return fmtData(u.inicio);
    case "fim":              return fmtData(u.fim);
    case "semPedagogica":    return fmtPeriodoCurto(u.semPedagogica);
    case "e1":               return fmtPeriodoCurto({ ini: e(0).ini, fim: e(0).fim });
    case "e2":               return fmtPeriodoCurto({ ini: e(1).ini, fim: e(1).fim });
    case "e3":               return fmtPeriodoCurto({ ini: e(2).ini, fim: e(2).fim });
    case "conselhoFinal":    return fmtData(u.conselhoFinal);
    case "entregaResultado": return fmtData(u.entregaResultado);
    case "feriasJulho":      return fmtPeriodoCurto(u.feriasJulho);
    case "festaFamilia":     return fmtLista(u.festaFamilia);
    case "festaJunina":      return fmtLista(u.festaJunina);
    case "diasLetivos": {
      const dl = diasLetivos(u);
      return dl === null ? "—" : String(dl);
    }
  }
  return "—";
}

/* ---------------- badges, classes e filtros ---------------- */

function badgeStatus(status) {
  if (status === "validada") return '<span class="badge-status badge-validada">Validada</span>';
  if (status === "incompleta") return '<span class="badge-status badge-incompleta">Incompleta</span>';
  return '<span class="badge-status badge-erro">Erro crítico</span>';
}

function classeStatusCelula(s) {
  return s === "ok" ? "cell-ok" : s === "warn" ? "cell-warn" : "cell-crit";
}

function indicadorCls(s) {
  return s === "ok" ? "ind-ok" : s === "warn" ? "ind-warn" : "ind-crit";
}

function obterUnidadesFiltradas() {
  const busca = (document.getElementById("inputBusca")?.value || "").toLowerCase().trim();
  const statusFiltro = document.getElementById("filtroStatus")?.value || "todos";

  return UNIDADES.filter(u => {
    const alvo = `${u.nome} ${u.sigla}`.toLowerCase();
    const matchNome = !busca || alvo.includes(busca);
    const matchStatus = statusFiltro === "todos" || statusDerivado(u) === statusFiltro;
    return matchNome && matchStatus;
  });
}
