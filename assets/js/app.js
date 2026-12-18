/* ==========================================================
   app.js — painel lateral, tooltip e inicialização
   ========================================================== */

const drawer = document.getElementById("drawer");
const overlay = document.getElementById("overlay");
const tooltipEl = document.getElementById("tooltip");
let ultimoFoco = null;

function showTooltip(e, texto) {
  if (!tooltipEl) return;
  tooltipEl.textContent = texto;
  tooltipEl.classList.add("show");
  moveTooltip(e);
}

function moveTooltip(e) {
  if (!tooltipEl) return;
  tooltipEl.style.left = Math.min(e.clientX + 12, window.innerWidth - 280) + "px";
  tooltipEl.style.top = Math.max(8, e.clientY - 38) + "px";
}

function hideTooltip() {
  if (tooltipEl) tooltipEl.classList.remove("show");
}

function linhaCampo(c) {
  return `<li>
    <span class="f-label"><span class="ind ${indicadorCls(c.s)}"></span>${c.label}</span>
    <span class="f-value">${c.valor}</span>
  </li>`;
}

function blocoGrupo(titulo, itens) {
  return `<div class="dgrupo">
    <h4 class="dgrupo-titulo">${titulo}</h4>
    <ul class="field-list">${itens.map(linhaCampo).join("")}</ul>
  </div>`;
}

function abrirDrawer(idx) {
  const u = obterUnidadesFiltradas()[idx];
  if (!u) return;

  ultimoFoco = document.activeElement;
  const status = statusDerivado(u);
  const dl = diasLetivos(u);
  const etapas = Array.isArray(u.etapas) ? u.etapas : [];

  document.getElementById("drawerTitle").textContent = u.nome;
  document.getElementById("drawerSub").innerHTML = `
    <span class="sigla-badge">${u.sigla}</span>
    ${badgeStatus(status)}
    <span>Ano letivo ${typeof ANO_LETIVO !== "undefined" ? ANO_LETIVO : 2027}</span>`;

  /* --- Período letivo --- */
  const gPeriodo = [
    { label: "Início", valor: fmtDataLonga(u.inicio), s: statusCampo(u, "inicio") },
    { label: "Fim", valor: fmtDataLonga(u.fim), s: statusCampo(u, "fim") },
    { label: "Semana Pedagógica", valor: fmtPeriodo(u.semPedagogica), s: statusCampo(u, "semPedagogica") },
    { label: "Dias Letivos", valor: dl === null ? "não calculável" : `${dl} (mín. ${MIN_LEGAL})`, s: statusCampo(u, "diasLetivos") }
  ];

  /* --- Etapas em três colunas --- */
  const colunas = [0, 1, 2].map(i => {
    const e = etapas[i] || {};
    const nome = e.nome || `${i + 1}ª`;
    const ini = paraISO(e.ini);
    const fim = paraISO(e.fim);
    const cheia = !!(ini && fim && fim >= ini);

    return `<div class="etapa-col e${i + 1}${cheia ? "" : " vazia"}">
        <span class="etapa-nome">${nome}</span>
        <span class="etapa-data">${cheia ? `${fmtData(ini)}–${fmtData(fim)}` : "sem datas"}</span>
      </div>`;
  }).join("");

  const gEtapas = `<div class="dgrupo">
      <h4 class="dgrupo-titulo">Etapas</h4>
      <div class="etapas-strip">${colunas}</div>
    </div>`;

  /* --- Recesso e eventos --- */
  const gEventos = [
    { label: "Férias de Julho", valor: fmtPeriodo(u.feriasJulho), s: statusCampo(u, "feriasJulho") },
    { label: "Festa da Família", valor: fmtLista(u.festaFamilia), s: statusCampo(u, "festaFamilia") },
    { label: "Festa Junina", valor: fmtLista(u.festaJunina), s: statusCampo(u, "festaJunina") }
  ];

  /* --- Fechamento --- */
  const gFechamento = [
    { label: "Conselho Final", valor: fmtDataLonga(u.conselhoFinal), s: statusCampo(u, "conselhoFinal") },
    { label: "Entrega de Resultado", valor: fmtDataLonga(u.entregaResultado), s: statusCampo(u, "entregaResultado") }
  ];

  /* --- Pendências e observações --- */
  const pend = pendenciasUnidade(u);
  const notas = Array.isArray(u.obs) ? u.obs : [];

  const pendGrupos = CATS_PENDENCIA.map(cat => {
    const itens = pend.filter(x => x.cat === cat);
    if (!itens.length) return "";
    return `<strong style="margin-top:8px">${cat}</strong>
      <ul>${itens.map(x => `<li>${escapeHtml(x.texto)}</li>`).join("")}</ul>`;
  }).join("");

  const blocoPend = pend.length ? pendGrupos : `<p>Nenhuma pendência automática.</p>`;
  const blocoNotas = notas.length
    ? `<strong style="margin-top:10px">Observações</strong>
       <ul>${notas.map(o => `<li>${escapeHtml(o)}</li>`).join("")}</ul>`
    : "";

  document.getElementById("drawerBody").innerHTML = `
    ${blocoGrupo("Período letivo", gPeriodo)}
    ${gEtapas}
    ${blocoGrupo("Recesso e eventos", gEventos)}
    ${blocoGrupo("Fechamento", gFechamento)}
    <div class="drawer-notas">
      <strong>Pendências automáticas</strong>
      ${blocoPend}
      ${blocoNotas}
    </div>`;

  overlay.classList.add("open");
  drawer.classList.add("open");
  document.body.style.overflow = "hidden";
  setTimeout(() => drawer.focus(), 50);
}

function abrirDrawerEtapa(idxUnidade, idxEtapa) {
  const u = obterUnidadesFiltradas()[idxUnidade];
  if (!u) return;
  const e = (u.etapas || [])[idxEtapa];
  if (!e) return;

  const ini = paraISO(e.ini);
  const fim = paraISO(e.fim);

  document.getElementById("drawerTitle").textContent = `${u.nome} — ${e.nome || (idxEtapa + 1) + "ª"} Etapa`;
  document.getElementById("drawerSub").innerHTML = `
    <span class="sigla-badge">${u.sigla}</span>
    <span>Ano letivo ${typeof ANO_LETIVO !== "undefined" ? ANO_LETIVO : 2027}</span>`;

  const ev = e.eventos || null;

  const eventos = ev
    ? `<div class="field-list" style="border:1px solid #e5e9ee;border-radius:9px;padding:4px 12px">
         <li><span class="f-label">Ciclos Evolucional</span><span class="f-value">${escapeHtml(ev.ciclos || "—")}</span></li>
         <li><span class="f-label">Olimpíadas</span><span class="f-value">${escapeHtml(ev.olimpiadas || "—")}</span></li>
         <li><span class="f-label">Festas</span><span class="f-value">${escapeHtml(ev.festas || "—")}</span></li>
       </div>`
    : `<p style="font-size:12.5px;color:#7c8798">Nenhum evento cadastrado para esta etapa.</p>`;

  document.getElementById("drawerBody").innerHTML = `
    ${blocoGrupo("Período", [
      { label: "Início", valor: ini ? fmtDataLonga(ini) : "—", s: ini ? "ok" : "crit" },
      { label: "Fim", valor: fim ? fmtDataLonga(fim) : "—", s: fim ? "ok" : "crit" },
      { label: "Duração", valor: (ini && fim) ? fmtPeriodoCurto({ ini, fim }) : "—", s: "ok" }
    ])}
    <div class="dgrupo">
      <h4 class="dgrupo-titulo">Eventos da etapa</h4>
      ${eventos}
    </div>`;

  overlay.classList.add("open");
  drawer.classList.add("open");
  document.body.style.overflow = "hidden";
  setTimeout(() => drawer.focus(), 50);
}

function fecharDrawer() {
  drawer.classList.remove("open");
  overlay.classList.remove("open");
  document.body.style.overflow = "";
  if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
}

document.addEventListener("DOMContentLoaded", () => {
  const ano = typeof ANO_LETIVO !== "undefined" ? ANO_LETIVO : 2027;
  const subUnidades = document.getElementById("subUnidades");
  const subAno = document.getElementById("subAno");
  if (subUnidades) subUnidades.textContent = UNIDADES.length;
  if (subAno) subAno.textContent = ano;

  function renderTudo() {
    renderKPIs();
    renderTimeline();
    renderMatriz();
    renderPendencias();
    renderCards();
  }

  renderLegenda();
  renderTudo();

  const footer = document.getElementById("footer");
  if (footer) {
    footer.textContent = `Painel de calendários ${ano} — Setor de Escolas · ISJB · Gerado em ${dataAtual()}`;
  }

  document.getElementById("closeDrawer").addEventListener("click", fecharDrawer);
  overlay.addEventListener("click", fecharDrawer);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && drawer.classList.contains("open")) fecharDrawer();
  });
  document.getElementById("btnExport").addEventListener("click", () => window.print());

  document.getElementById("inputBusca")?.addEventListener("input", renderTudo);
  document.getElementById("filtroStatus")?.addEventListener("change", renderTudo);
});
