/* ==========================================================
   render.js — desenho das seções
   ========================================================== */

function renderLegenda() {
  const el = document.getElementById("legenda");
  if (!el) return;
  const itens = [
    { cor: "var(--etapa1)", txt: "1ª Etapa" },
    { cor: "var(--etapa2)", txt: "2ª Etapa" },
    { cor: "var(--etapa3)", txt: "3ª Etapa" },
    { cor: "var(--ferias)", txt: "Férias" },
    { cor: "var(--feriado)", txt: "Feriado", redondo: true }
  ];
  el.innerHTML = itens.map(i =>
    `<span class="legend-item"><span class="swatch" style="background:${i.cor};${i.redondo ? "border-radius:50%" : ""}"></span>${i.txt}</span>`
  ).join("");
}

function renderKPIs() {
  const grid = document.getElementById("kpiGrid");
  if (!grid) return;

  const lista = obterUnidadesFiltradas();
  const total = lista.length;

  if (!total) {
    grid.innerHTML = `<p style="color:#7c8798;font-size:12.5px">Nenhuma unidade encontrada com este filtro.</p>`;
    return;
  }

  const conta = st => lista.filter(u => statusDerivado(u) === st).length;
  const dias = lista.map(diasLetivos).filter(d => d !== null);
  const media = dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : "—";

  const cards = [
    { label: "Unidades", value: total, caption: "Rede ISJB", cls: "info" },
    { label: "Validadas", value: conta("validada"), caption: "sem pendências", cls: "ok" },
    { label: "Incompletas", value: conta("incompleta"), caption: "dados ausentes", cls: "warn" },
    { label: "Com erro crítico", value: conta("erro"), caption: "requer correção", cls: "crit" },
    { label: "Média de dias letivos", value: media, caption: `mín. legal: ${MIN_LEGAL}`, cls: "info" }
  ];

  grid.innerHTML = cards.map(c => `
    <div class="kpi-card ${c.cls}">
      <div class="kpi-label">${c.label}</div>
      <div class="kpi-value">${c.value}</div>
      <div class="kpi-caption">${c.caption}</div>
    </div>`).join("");
}

function renderTimeline() {
  const tl = document.getElementById("timeline");
  if (!tl) return;

  const meses = MESES.map((m, i) =>
    `<div class="tl-month" style="left:${(i / 12) * 100}%">${m}</div>`).join("");

  let html = `<div class="tl-axis">
      <div class="tl-axis-label-spacer">Unidade</div>
      <div class="tl-axis-track">${meses}</div>
    </div>`;

  obterUnidadesFiltradas().forEach((u, idx) => {
    const bars = [];
    const iniAno = paraISO(u.inicio);
    const fimAno = paraISO(u.fim);

    (u.etapas || []).forEach((e, i) => {
      const ini = paraISO(e.ini);
      const fim = paraISO(e.fim);
      if (!ini || !fim || fim < ini) return;

      const left = fracaoAno(ini) * 100;
      const width = Math.max(0.5, (fracaoAno(fim) - fracaoAno(ini)) * 100);
      const cor = ["var(--etapa1)", "var(--etapa2)", "var(--etapa3)"][i] || "var(--etapa3)";

      bars.push(`<div class="tl-bar" style="left:${left}%;width:${width}%;background:${cor}"
        data-tip="${e.nome} etapa: ${fmtPeriodoCurto({ ini, fim })}"
        data-unidade="${idx}" data-etapa="${i}"></div>`);
    });

    if (periodoValido(u.feriasJulho)) {
      const f = normalizaPeriodo(u.feriasJulho);
      const left = fracaoAno(f.ini) * 100;
      const width = Math.max(0.5, (fracaoAno(f.fim || f.ini) - fracaoAno(f.ini)) * 100);
      bars.push(`<div class="tl-bar tl-bar-ferias" style="left:${left}%;width:${width}%"
        data-tip="Férias de julho: ${fmtPeriodoCurto(u.feriasJulho)}"></div>`);
    }

    const marcados = feriadosDaUnidade(u)
      .filter(f => (!iniAno || f >= iniAno) && (!fimAno || f <= fimAno))
      .map(f => ({ f, x: fracaoAno(f) * 100 }))
      .sort((a, b) => a.x - b.x);

    let ultimoX = -99;
    let nivel = 0;
    marcados.forEach(p => {
      nivel = (p.x - ultimoX < 1.5) ? (nivel === 0 ? 1 : 0) : 0;
      p.nivel = nivel;
      ultimoX = p.x;
    });

    const dots = marcados.map(p =>
      `<div class="tl-dot" style="left:${p.x}%;top:${12 + p.nivel * 5}px"
        data-tip="Feriado: ${fmtDataLonga(p.f)}"></div>`).join("");

    html += `
      <div class="tl-row">
        <button type="button" class="tl-name" data-idx="${idx}" title="${escapeHtml(u.nome)}">
          <span class="tl-name-city">${escapeHtml(u.nome)}</span>
          <span class="sigla-badge">${u.sigla}</span>
        </button>
        <div class="tl-track-wrap">
          <div class="tl-track">${bars.join("")}${dots}</div>
        </div>
      </div>`;
  });

  tl.innerHTML = html;

  tl.querySelectorAll(".tl-name").forEach(btn =>
    btn.addEventListener("click", () => abrirDrawer(Number(btn.dataset.idx))));

  tl.querySelectorAll(".tl-bar[data-etapa]").forEach(bar =>
    bar.addEventListener("click", () => abrirDrawerEtapa(Number(bar.dataset.unidade), Number(bar.dataset.etapa))));

  tl.querySelectorAll("[data-tip]").forEach(el => {
    el.addEventListener("mouseenter", e => showTooltip(e, el.dataset.tip));
    el.addEventListener("mousemove", moveTooltip);
    el.addEventListener("mouseleave", hideTooltip);
  });
}

function renderMatriz() {
  const tbl = document.getElementById("matrix");
  if (!tbl) return;

  const starts = new Set(INICIOS_GRUPO);

  /* Larguras em px: Unidade + 12 campos + Status.
     Total 1288px — cabe no contêiner de 1300px sem rolagem. */
  const LARGURAS = [180, 66, 66, 90, 70, 96, 96, 96, 92, 96, 84, 72, 86, 98];

  const colgroup =
    "<colgroup>" +
    LARGURAS.map(w => `<col style="width:${w}px">`).join("") +
    "</colgroup>";

  const gruposTh = GRUPOS_MATRIZ.map((g, gi) =>
    `<th colspan="${g.keys.length}" class="grp-th${gi > 0 ? " grp-start" : ""}">${g.label}</th>`
  ).join("");

  const camposTh = CAMPOS_MATRIZ.map((c, i) =>
    `<th class="${i > 0 && starts.has(i) ? "grp-start" : ""}">${c.label}</th>`
  ).join("");

  const head = `<thead>
      <tr class="grp-row">
        <th rowspan="2">Unidade</th>
        ${gruposTh}
        <th rowspan="2" class="cell-status">Status</th>
      </tr>
      <tr class="sub-row">${camposTh}</tr>
    </thead>`;

  const body = obterUnidadesFiltradas().map((u, idx) => {
    const celulas = CAMPOS_MATRIZ.map((c, i) => {
      const s = statusCampo(u, c.key);
      const sep = i > 0 && starts.has(i) ? " grp-start" : "";
      return `<td class="${classeStatusCelula(s)}${sep}">${valorCampo(u, c.key)}</td>`;
    }).join("");

    return `<tr class="row-btn" data-idx="${idx}">
      <td>${escapeHtml(u.nome)} <span class="sigla-badge">${u.sigla}</span></td>
      ${celulas}
      <td class="cell-status">${badgeStatus(statusDerivado(u))}</td>
    </tr>`;
  }).join("");

  tbl.innerHTML = colgroup + head + `<tbody>${body}</tbody>`;

  tbl.querySelectorAll("tr.row-btn").forEach(tr =>
    tr.addEventListener("click", () => abrirDrawer(Number(tr.dataset.idx))));
}

function renderPendencias() {
  const el = document.getElementById("pendenciasList");
  if (!el) return;

  /* Usa CATS_PENDENCIA se existir; senão cai na lista local.
     Assim a seção nunca quebra por falta da variável. */
  const CATS = (typeof CATS_PENDENCIA !== "undefined" && Array.isArray(CATS_PENDENCIA))
    ? CATS_PENDENCIA
    : ["Datas ausentes", "Inconsistências", "Dias letivos"];

  const blocos = [];

  obterUnidadesFiltradas().forEach((u, idx) => {
    const p = pendenciasUnidade(u);
    if (!p || !p.length) return;

    const crit = p.some(x => x.nivel === "crit");

    const grupos = CATS.map(cat => {
      const itens = p.filter(x => x.cat === cat);
      if (!itens.length) return "";

      const linhas = itens.map(x => `
        <div style="position:relative;padding-left:13px;font-size:11.5px;line-height:1.45;color:#475467;margin-bottom:5px">
          <span style="position:absolute;left:0;top:5px;width:5px;height:5px;border-radius:50%;background:${x.nivel === "crit" ? "#dc2626" : "#d97706"}"></span>
          ${escapeHtml(x.texto)}
        </div>`).join("");

      return `
        <div style="margin-top:10px">
          <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#a8b2c0;margin-bottom:5px">
            ${cat} · ${itens.length}
          </div>
          ${linhas}
        </div>`;
    }).join("");

    blocos.push(`
      <div style="padding:13px 15px 16px;background:#fff;border:1px solid #e5e9ee;border-left:3px solid ${crit ? "#b91c1c" : "#b45309"};border-radius:10px">
        <button type="button" class="pend-head" data-idx="${idx}"
          style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%;padding:0 0 8px;margin:0;border:0;border-bottom:1px solid #f1f4f8;background:none;text-align:left;cursor:pointer;font:inherit">
          <span style="font-size:13px;font-weight:700;color:#101828">${escapeHtml(u.nome)}</span>
          <span class="sigla-badge">${u.sigla}</span>
          <span style="margin-left:auto;padding:2px 7px;border-radius:999px;background:#f1f5f9;color:#7c8798;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;white-space:nowrap">${p.length} pendência${p.length > 1 ? "s" : ""}</span>
        </button>
        ${grupos}
      </div>`);
  });

  /* Grade definida aqui, não no CSS */
  el.style.display = "grid";
  el.style.gridTemplateColumns = "repeat(auto-fill, minmax(320px, 1fr))";
  el.style.gap = "12px";

  if (!blocos.length) {
    el.innerHTML = `<div style="padding:13px 16px;border:1px solid #bbf7d0;border-radius:10px;background:#f0fdf4;color:#14532d;font-size:12.5px">Nenhuma pendência nas unidades exibidas.</div>`;
    return;
  }

  el.innerHTML = blocos.join("");

  el.querySelectorAll(".pend-head").forEach(btn =>
    btn.addEventListener("click", () => abrirDrawer(Number(btn.dataset.idx))));
}

function renderCards() {
  const grid = document.getElementById("unitGrid");
  if (!grid) return;

  const html = obterUnidadesFiltradas().map((u, idx) => {
    const dl = diasLetivos(u);
    const pct = dl === null ? 0 : Math.min(100, Math.round((dl / MIN_LEGAL) * 100));
    const ok = dl !== null && dl >= MIN_LEGAL;
    const cor = dl === null || !ok ? "#dc2626" : "#15803d";
    const status = statusDerivado(u);
    const cls = status === "validada" ? "card-ok" : status === "incompleta" ? "card-warn" : "card-crit";

    return `
      <button type="button" class="unit-card ${cls}" data-idx="${idx}">
        <div class="unit-card-head">
          <div>
            <div class="unit-card-name">${escapeHtml(u.nome)}</div>
            <span class="sigla-badge">${u.sigla}</span>
          </div>
          ${badgeStatus(status)}
        </div>
        <div class="unit-meta">
          <span>Dias letivos: <strong>${dl ?? "—"}</strong></span>
          <span>${dl === null ? "sem cálculo" : ok ? "≥ mínimo" : "< mínimo"}</span>
        </div>
        <div class="progress"><div class="progress-fill" style="width:${pct}%;background:${cor}"></div></div>
      </button>`;
  }).join("");

  grid.innerHTML = html || `<p style="color:#7c8798;font-size:12.5px;grid-column:1/-1">Nenhuma unidade encontrada.</p>`;

  grid.querySelectorAll(".unit-card").forEach(btn =>
    btn.addEventListener("click", () => abrirDrawer(Number(btn.dataset.idx))));
}
