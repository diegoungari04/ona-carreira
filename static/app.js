/* Onã · Gestão de carreira. SPA sem dependências. */
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid8 = () => Math.random().toString(36).slice(2, 12);
const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const fmtDate = (s) => { if (!s) return ""; const d = new Date(s.length === 10 ? s + "T12:00:00" : s + (s.endsWith("Z") ? "" : "Z")); return isNaN(d) ? s : d.toLocaleDateString("pt-BR"); };
const first = (n) => String(n || "").split(" ")[0];

const S = { me: null, meta: null, cur: null };

async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" });
  let data = null;
  try { data = await r.json(); } catch (e) { /* sem corpo */ }
  if (!r.ok) {
    const msg = (data && (typeof data.detail === "string" ? data.detail : "Confira os campos e tente de novo.")) || "Erro inesperado.";
    if (r.status === 401 && !location.hash.startsWith("#/login")) { S.me = null; location.hash = "#/login"; }
    throw new Error(msg);
  }
  return data;
}

function toast(msg, err) {
  const t = $("#toast");
  t.textContent = msg; t.className = "on" + (err ? " err" : "");
  clearTimeout(t._h); t._h = setTimeout(() => (t.className = ""), 3200);
}

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "html") el.innerHTML = v;
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

function modal(content) {
  const bg = h("div", { class: "modal-bg" });
  const box = h("div", { class: "modal", role: "dialog", "aria-modal": "true" });
  if (typeof content === "string") box.innerHTML = content; else box.append(content);
  bg.append(box);
  const close = () => { bg.remove(); document.removeEventListener("keydown", onk); };
  const onk = (e) => { if (e.key === "Escape") close(); };
  bg.addEventListener("click", (e) => { if (e.target === bg) close(); });
  document.addEventListener("keydown", onk);
  document.body.append(bg);
  box.close = close;
  return box;
}

function copyBox(link) {
  const inp = h("input", { value: link, readonly: true });
  return h("div", { class: "copybox" }, inp, h("button", { class: "sm", onclick: () => { inp.select(); navigator.clipboard.writeText(link).then(() => toast("Link copiado")); } }, "Copiar"));
}

/* ─── Arte geométrica (vocabulário do design system: blocos, bolinhas, linhas) ─── */
function geoArt(seed = 0, dark = true) {
  const g = dark ? { a: "#2D7A5A", b: "#F7D96E", c: "#A8D5BE", d: "#ffffff" } : { a: "#1D4E3A", b: "#F7D96E", c: "#A8D5BE", d: "#1D4E3A" };
  let dots = "";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) dots += `<circle cx="${250 + c * 22}" cy="${60 + r * 22}" r="6" fill="${r < 2 ? g.b : g.d}" opacity="${r < 2 ? 1 : 0.85}"/>`;
  const s = seed % 3;
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <rect x="${s === 1 ? 120 : 160}" y="0" width="90" height="300" fill="${g.a}"/>
    <rect x="232" y="40" width="150" height="130" fill="${g.c}" opacity=".18"/>
    ${dots}
    <rect x="${s === 2 ? 90 : 120}" y="${s === 1 ? 190 : 210}" width="110" height="50" fill="${g.b}"/>
    <line x1="0" y1="270" x2="400" y2="270" stroke="${g.c}" stroke-width="1" opacity=".5"/>
    <line x1="0" y1="282" x2="400" y2="282" stroke="${g.c}" stroke-width="1" opacity=".3"/>
    <rect x="300" y="190" width="60" height="60" fill="none" stroke="${g.b}" stroke-width="3"/>
    <rect x="315" y="205" width="30" height="30" fill="none" stroke="${g.b}" stroke-width="3"/>
  </svg>`;
}

/* ─── Shell ─── */
const MENTEE_TABS = [
  ["inicio", "Início"], ["jornada", "Jornada"], ["bussola", "Bússola"], ["canvas", "Canvas"], ["metas", "Metas"],
  ["rotina", "Rotina"], ["sessoes", "Sessões"], ["registros", "Registros"], ["perfil", "Perfil"], ["livro", "Meu livro"],
];

function shell(active) {
  $("#topbar").classList.remove("hidden");
  $("#whoName").textContent = S.me.name;
  const nav = $("#nav");
  let links;
  if (S.me.role === "mentor") {
    links = [["#/mentor", "Mentorados", "mentor"], ["#/mentor/pedidos", "Pedidos" + (S.me.pending_requests ? ` <span class="badge">${S.me.pending_requests}</span>` : ""), "pedidos"]];
    if (S.me.is_master) links.push(["#/mentor/metodo", "Método", "metodo"]);
    links.push(["#/conta", "Minha conta", "conta"]);
  } else {
    links = MENTEE_TABS.map(([k, l]) => ["#/" + k, l, k]).concat([["#/conta", "Minha conta", "conta"]]);
  }
  nav.innerHTML = links.map(([href, l, k]) => `<a href="${href}" class="${k === active ? "on" : ""}">${l}</a>`).join("");
}

function subbar(uid, active) {
  const sb = $("#subbar");
  if (!uid || uid === "me") { sb.classList.add("hidden"); return; }
  sb.classList.remove("hidden");
  const u = S.cur.user;
  sb.innerHTML = `<div class="in"><a href="#/mentor" class="btn ghost sm">← Mentorados</a>
    <strong>${esc(u.name)}</strong><span class="pill ${u.status === "alumni" ? "broto" : "sol"}">${u.status === "alumni" ? "Alumni" : "Em programa"}</span>
    <nav class="tabs">${MENTEE_TABS.concat([["conta", "Dados"]]).map(([k, l]) => `<a href="#/m/${uid}/${k}" class="${k === active ? "on" : ""}">${l}</a>`).join("")}</nav></div>`;
}

function setApp(...nodes) { const a = $("#app"); a.innerHTML = ""; a.append(...nodes); window.scrollTo(0, 0); }

/* ─── Estado do plano ─── */
const U = () => (S.cur.user.id === S.me.id ? "me" : S.cur.user.id);
const base = () => (U() === "me" ? "#/" : `#/m/${U()}/`);
const isMentor = () => S.me.role === "mentor";

async function loadPlan(uid) {
  S.cur = await api("GET", `/api/plan/${uid}`);
  return S.cur;
}

const saveTimers = {};
function saveSec(sec, delay = 600) {
  clearTimeout(saveTimers[sec]);
  return new Promise((res) => {
    saveTimers[sec] = setTimeout(async () => {
      try { await api("PUT", `/api/plan/${U()}/${sec}`, { value: S.cur.plan[sec] }); flashSaved(); res(true); }
      catch (e) { toast(e.message, true); res(false); }
    }, delay);
  });
}
function flashSaved() { const s = $("#savedFlag"); if (s) { s.classList.add("on"); clearTimeout(s._h); s._h = setTimeout(() => s.classList.remove("on"), 1400); } }

/* Lista editável: itens {id, texto, ...}. Salva a seção inteira. */
function listEl(items, sec, opts = {}) {
  const ul = h("ul", { class: "elist" });
  const draw = () => {
    ul.innerHTML = "";
    items.forEach((it, i) => {
      const t = h("div", { class: "t", contenteditable: opts.readonly ? null : "true", role: "textbox", "aria-label": opts.ph || "Item" }, it.texto || "");
      t.addEventListener("input", () => { it.texto = t.textContent; saveSec(sec, 900); });
      t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); t.blur(); } });
      const li = h("li", { class: it.feito ? "done" : "" });
      if (opts.check) {
        li.append(h("input", { type: "checkbox", checked: it.feito ? true : null, "aria-label": "Concluído", onchange: (e) => { it.feito = e.target.checked; li.classList.toggle("done", it.feito); saveSec(sec, 100); opts.onChange && opts.onChange(); } }));
      } else li.append(h("span", { class: "dot" }));
      li.append(t);
      if (opts.extra) li.append(opts.extra(it));
      if (!opts.readonly) li.append(h("button", { class: "icon", title: "Remover", "aria-label": "Remover", onclick: () => { items.splice(i, 1); draw(); saveSec(sec, 100); opts.onChange && opts.onChange(); } }, "×"));
      ul.append(li);
    });
    if (!opts.readonly) {
      const inp = h("input", { placeholder: opts.ph || "Adicionar item" });
      const add = () => { const v = inp.value.trim(); if (!v) return; const it = { id: uid8(), texto: v }; if (opts.check) it.feito = false; if (opts.defaults) Object.assign(it, opts.defaults()); items.push(it); draw(); saveSec(sec, 100); opts.onChange && opts.onChange(); setTimeout(() => $("input:not([type=checkbox])", ul.lastChild).focus(), 0); };
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
      ul.append(h("div", { class: "add" }, inp, h("button", { class: "sm", onclick: add }, "Adicionar")));
    }
  };
  draw();
  return ul;
}

/* Campo de texto que salva sozinho */
function fieldEl(label, obj, key, sec, opts = {}) {
  const tag = opts.area ? "textarea" : "input";
  const inp = h(tag, { value: obj[key] == null ? "" : obj[key], placeholder: opts.ph || "", type: opts.type || null, rows: opts.rows || null });
  inp.addEventListener("input", () => { obj[key] = inp.value; saveSec(sec, 800); });
  return h("div", { class: "field" }, label ? h("label", {}, label) : null, opts.hint ? h("p", { class: "hint" }, opts.hint) : null, inp);
}

function secHead(over, title, text, right) {
  return h("div", { class: "sec-head" },
    h("div", {}, h("span", { class: "over" }, over), h("h1", { html: title }), text ? h("p", { class: "muted" }, text) : null),
    h("div", { class: "row" }, h("span", { class: "saved", id: "savedFlag" }, "Salvo ✓"), right || null));
}

function card(title, body, cls = "", sub) {
  return h("section", { class: "card " + cls }, title ? h("h3", {}, title) : null, sub ? h("p", { class: "hint" }, sub) : null, ...(Array.isArray(body) ? body : [body]));
}

const entries = (kind) => S.cur.entries.filter((e) => e.kind === kind);
const stageName = (k) => (S.meta.stages.find((s) => s.key === k) || {}).name || k || "";

/* ═══════════════ PÁGINAS DO MENTORADO ═══════════════ */

function pageInicio() {
  const p = S.cur.plan, st = S.cur.stats, u = S.cur.user;
  const nome = p.profile.apelido || first(u.name);

  const frase = h("div", { class: "frase", contenteditable: "true", "data-ph": "Escreva aqui a sua frase-bússola: o que guia as suas escolhas agora." }, p.compass.frase || "");
  frase.addEventListener("input", () => { p.compass.frase = frase.textContent; saveSec("compass", 900); });
  const hero = h("section", { class: "hero" },
    h("div", { class: "art", html: geoArt(u.id) }),
    h("span", { class: "over" }, p.program.status === "concluído" ? "Onã · sua jornada continua" : "Onã · seu caminho para o equilíbrio"),
    h("h1", { html: `Olá, ${esc(nome)}.<br>Este é o <em class="mt">seu caminho</em>.` }),
    frase);

  const okrs = p.okrs || [];
  const kpis = h("div", { class: "grid g4" },
    kpi(st.okr_progress == null ? "-" : st.okr_progress + "%", "Progresso das metas"),
    kpi(`${st.steps_done}/${st.steps_total}`, "Próximos passos feitos", "s"),
    kpi(st.checkins_30d, "Check-ins em 30 dias", "m"),
    kpi(st.wins, "Vitórias e aprendizados"));

  // Trilha do método
  const stages = S.meta.stages;
  const curIdx = Math.max(0, stages.findIndex((s) => s.key === p.program.etapa));
  const done = p.program.status === "concluído";
  const track = h("div", { class: "track", style: `--n:${stages.length}` });
  stages.forEach((s, i) => {
    const el = h("div", { class: `st ${done || i < curIdx ? "done" : i === curIdx ? "cur" : ""} ${S.cur.can_edit_program ? "click" : ""}`, title: s.desc }, h("b", {}, s.key), h("span", {}, s.name));
    if (S.cur.can_edit_program) el.addEventListener("click", () => { p.program.etapa = s.key; saveSec("program", 50).then(() => route()); });
    track.append(el);
  });
  const trilha = card(null, [
    h("div", { class: "row between" }, h("h3", { style: "margin:0" }, "Sua trilha no método"),
      h("span", { class: "pill " + (done ? "broto" : "sol") }, done ? "Programa concluído · acesso contínuo" : `Etapa atual: ${stageName(p.program.etapa)}`)),
    track,
    h("p", { class: "small muted", style: "margin:8px 0 0" }, (stages[curIdx] || {}).desc || ""),
    S.cur.can_edit_program ? h("p", { class: "tiny muted", style: "margin:4px 0 0" }, "Como mentor, clique numa etapa para mover a pessoa na trilha.") : null,
  ]);

  const foco = card("Foco agora", [
    fieldEl("Foco do mês", p.compass, "foco_mes", "compass", { area: true, rows: 2, ph: "No que você vai colocar energia neste mês?" }),
    fieldEl("Próximo passo possível", p.compass, "proximo_passo", "compass", { ph: "A menor ação que já te move." }),
    fieldEl("Lembrete para mim", p.compass, "lembrete", "compass", { area: true, rows: 2, ph: "Uma frase para reler quando bater a dúvida." }),
  ], "", "Campos seus: edite quando quiser.");
  foco.prepend(h("span", { class: "corner" }));

  const passos = card("Próximos passos", listEl(p.next_steps, "next_steps", { check: true, ph: "Novo passo" }));

  const metas = card("Metas do ciclo", okrs.length ? okrs.map((o) => {
    const vals = (o.krs || []).map((k) => +k.progresso || 0);
    const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    return h("div", { style: "margin-bottom:14px" }, h("div", { class: "row between" }, h("strong", {}, o.objetivo), h("span", { class: "num small" }, avg + "%")), h("div", { class: "bar" }, h("i", { style: `width:${avg}%` })));
  }) : h("p", { class: "muted" }, "Ainda sem metas. Defina na aba Metas."));
  metas.append(h("a", { href: base() + "metas", class: "small" }, "Atualizar metas →"));

  // Hábitos da semana
  const marks = entries("habit_mark").map((e) => e.data);
  const wk = lastDays(7);
  const hab = card("Hábitos desta semana", (p.habits || []).length ? p.habits.map((hb) => {
    const n = marks.filter((m) => m.habit_id === hb.id && wk.includes(m.date)).length;
    const pct = Math.min(100, Math.round((n / (hb.meta_semana || 1)) * 100));
    return h("div", { style: "margin-bottom:12px" }, h("div", { class: "row between small" }, h("span", {}, hb.nome), h("span", { class: "num" }, `${n}/${hb.meta_semana}`)), h("div", { class: "bar sol" }, h("i", { style: `width:${pct}%` })));
  }) : h("p", { class: "muted" }, "Crie hábitos na aba Rotina."));
  hab.append(h("a", { href: base() + "rotina", class: "btn sm ghost" }, "Fazer check-in e marcar hábitos"));

  const perf = p.perfil;
  const perfilCard = perf && perf.archetype && perf.archetype.name
    ? card("Seu perfil", [h("div", { class: "perfil-head" }, h("div", { class: "emo" }, perf.archetype.emoji || "✦"),
        h("div", {}, h("h2", { style: "margin:0" }, perf.archetype.name), h("p", { class: "muted", style: "margin:0" }, perf.archetype.title || ""),
          h("div", { class: "chips", style: "margin-top:6px" }, perf.mbti ? h("span", { class: "pill" }, perf.mbti) : null, perf.enneagram ? h("span", { class: "pill" }, "Eneagrama " + perf.enneagram) : null, perf.bond ? h("span", { class: "pill" }, "Vínculo " + perf.bond) : null))),
        h("a", { href: base() + "perfil", class: "small" }, "Ver perfil completo →")])
    : card("Seu perfil comportamental", [h("p", { class: "muted" }, "Traga o resultado do Teste de Perfil Ungari para cá: ele ajuda a ler as suas escolhas de carreira."),
        h("a", { href: base() + "perfil", class: "btn sm" }, "Importar meu teste")]);

  const livro = card(null, [h("span", { class: "over" }, "Seu livro"), h("h2", {}, "A sua história, para ler offline"),
    h("p", { class: "muted" }, "Tudo o que você registra vira um e-book: ponto de partida, bússola, metas, sessões e vitórias. Baixe em PDF ou guarde uma versão offline."),
    h("a", { href: base() + "livro", class: "btn sol" }, "Abrir meu livro →")], "verde");

  const wins = entries("win").slice(-3).reverse();
  const vit = card("Últimas vitórias e aprendizados", wins.length ? h("div", { class: "timeline" }, wins.map((w) => h("div", { class: "it " + (w.data.tipo === "vitoria" ? "win" : "") }, h("span", { class: "pill " + (w.data.tipo === "vitoria" ? "sol" : "") }, w.data.tipo === "vitoria" ? "Vitória" : "Aprendizado"), h("p", { style: "margin:4px 0 0" }, w.data.texto)))) : h("p", { class: "muted" }, "Registre a primeira na aba Registros."));

  const mentor = p.mentor_info || {};
  const mentorCard = card("Seu mentor", [h("p", { style: "margin:0" }, h("strong", {}, mentor.nome || "")), h("p", { class: "small muted" }, [mentor.email, mentor.telefone].filter(Boolean).join(" · ")),
    h("a", { href: base() + "conta", class: "small" }, "Editar dados →")], "creme");

  setApp(h("span", { class: "saved", id: "savedFlag", style: "position:fixed;right:20px;top:72px;z-index:40;background:#fff;padding:4px 10px" }, "Salvo ✓"),
    hero, kpis, h("div", { style: "height:20px" }), trilha,
    h("div", { class: "grid g2" }, h("div", {}, foco, metas, hab), h("div", {}, passos, perfilCard, vit, mentorCard)), livro);
}

function kpi(v, l, c = "") { return h("div", { class: "kpi " + c }, h("div", { class: "v num" }, String(v)), h("div", { class: "l" }, l)); }
function lastDays(n) { const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)); } return out; }

function pageJornada() {
  const p = S.cur.plan;
  const obstacles = listEl(p.obstacles, "obstacles", { ph: "Novo obstáculo",
    extra: (it) => { const t = h("textarea", { rows: 2, placeholder: "Detalhe (opcional)", value: it.detalhe || "", style: "flex:1;min-height:40px;font-size:.85rem" }); t.addEventListener("input", () => { it.detalhe = t.value; saveSec("obstacles", 800); }); return t; } });
  setApp(
    secHead("Jornada · Realidade e objetivos", "De onde você parte, <em class=\"mt\">para onde vai</em>", "O ponto de partida e a visão de futuro, as duas pontas da travessia. Edite à vontade: a jornada muda com você."),
    h("div", { class: "grid g2" },
      card("Conquistas e repertório", listEl(p.starting_point.conquistas, "starting_point", { ph: "O que você já construiu" }), "", "O terreno fértil que você já tem."),
      card("Situação atual", listEl(p.starting_point.situacao, "starting_point", { ph: "Como as coisas estão hoje" }), "", "Incômodos, dúvidas e o que está funcionando.")),
    h("div", { class: "grid g2" },
      card("Visão de longo prazo", listEl(p.vision.longo_prazo, "vision", { ph: "Como você quer estar daqui a alguns anos" }), "verde"),
      card("Horizonte de 1 ano", listEl(p.vision.um_ano, "vision", { ph: "Onde quero estar em 12 meses" }), "sol")),
    h("div", { class: "grid g2" },
      card("Obstáculos atuais", obstacles, "", "Nomear o que trava já é parte do caminho."),
      card("Estratégias", listEl(p.strategies, "strategies", { check: true, ph: "Nova estratégia" }), "", "Marque as que já estão em prática.")));
}

function ikigaiSVG() {
  const l = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-size="11" font-weight="700" fill="#1D4E3A">${t}</text>`;
  return `<svg class="ikigai-svg" viewBox="0 0 300 300" role="img" aria-label="Diagrama do Ikigai">
    <circle cx="150" cy="95" r="80" fill="#F7D96E" fill-opacity=".55"/><circle cx="95" cy="150" r="80" fill="#A8D5BE" fill-opacity=".6"/>
    <circle cx="205" cy="150" r="80" fill="#2D7A5A" fill-opacity=".35"/><circle cx="150" cy="205" r="80" fill="#1D4E3A" fill-opacity=".25"/>
    ${l(150, 48, "AMO")}${l(52, 154, "SOU BOM")}${l(250, 154, "MUNDO")}${l(150, 262, "PAGO")}
    <rect x="128" y="140" width="44" height="20" fill="#1D4E3A"/><text x="150" y="154" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="12" fill="#F7D96E">IKIGAI</text></svg>`;
}

function pageBussola() {
  const p = S.cur.plan, f = p.fulfillment, ik = p.ikigai;
  const ikCol = (key) => { const def = S.meta.ikigai.find((x) => x.key === key); return card(def.name, listEl(ik[key], "ikigai", { ph: "Adicionar" }), "", def.hint); };
  const sliders = (defs, store, sec, withText) => defs.map((d) => {
    const val = withText ? store[d.key].nota : store[d.key];
    const out = h("span", { class: "num pill sol" }, String(val));
    const r = h("input", { type: "range", min: 0, max: 10, value: val, "aria-label": d.name });
    r.addEventListener("input", () => { out.textContent = r.value; if (withText) store[d.key].nota = +r.value; else store[d.key] = +r.value; saveSec(sec, 700); });
    const wrap = h("div", { class: "field" }, h("div", { class: "row between" }, h("label", { style: "margin:0" }, d.name), out), d.hint ? h("p", { class: "hint" }, d.hint) : null, r);
    if (withText) wrap.append(fieldEl(null, store[d.key], "texto", sec, { area: true, rows: 2, ph: "Por quê?" }));
    return wrap;
  });

  const eus = h("div", { class: "grid g2" });
  const drawEus = () => {
    eus.innerHTML = "";
    f.eus_possiveis.forEach((e, i) => {
      const c = card(null, [
        h("div", { class: "row between" }, h("span", { class: "over", style: "margin:0" }, "Eu possível " + (i + 1)), h("button", { class: "icon", "aria-label": "Remover", onclick: () => { f.eus_possiveis.splice(i, 1); drawEus(); saveSec("fulfillment", 50); } }, "×")),
        fieldEl("Caminho", e, "nome", "fulfillment"),
        (() => { const out = h("span", { class: "pill sol num" }, String(e.atracao ?? 5)); const r = h("input", { type: "range", min: 0, max: 10, value: e.atracao ?? 5, "aria-label": "Atração" }); r.addEventListener("input", () => { e.atracao = +r.value; out.textContent = r.value; saveSec("fulfillment", 700); }); return h("div", { class: "field" }, h("div", { class: "row between" }, h("label", { style: "margin:0" }, "Quanto me atrai"), out), r); })(),
        fieldEl("Evidências que já tenho", e, "evidencias", "fulfillment", { area: true, rows: 2 }),
        fieldEl("Próximo teste para conhecer melhor", e, "proximo_teste", "fulfillment", { area: true, rows: 2 }),
      ]);
      eus.append(c);
    });
  };
  drawEus();

  setApp(
    secHead("Bússola · Caminhos", "O que <em class=\"mt\">move</em> você", "Ikigai e as perguntas de Roman Krznaric (The School of Life) para entender o que dá sentido ao trabalho. Não é teste com resposta certa: é mapa para conversar."),
    h("div", { class: "ikigai-wrap" }, h("div", {}, ikCol("amo"), ikCol("mundo")), h("div", { html: ikigaiSVG() }), h("div", {}, ikCol("bom"), ikCol("pago"))),
    card("Síntese do meu Ikigai", fieldEl(null, ik, "sintese", "ikigai", { area: true, rows: 3, ph: "Onde as quatro esferas se encontram, em uma ou duas frases." }), "sol"),
    h("div", { class: "grid g2" },
      card("Os três essenciais", sliders(S.meta.essentials, f.essenciais, "fulfillment", true), "", "Krznaric: trabalho realizador combina sentido, fluxo e liberdade. Dê uma nota de 0 a 10 para como está hoje."),
      h("div", {}, card("Por que trabalho?", sliders(S.meta.motives, f.motivos, "fulfillment", false), "", "Os cinco motivos clássicos de escolha de carreira. Quanto pesa cada um para você hoje?"),
        card("Meus valores", listEl(f.valores, "fulfillment", { ph: "Um valor inegociável" })))),
    h("div", { class: "sec-head" }, h("div", {}, h("span", { class: "over" }, "Eus possíveis"), h("h2", {}, "Carreiras que poderiam ser suas"), h("p", { class: "muted" }, "Em vez de escolher uma única vocação, liste os caminhos possíveis e compare com evidências reais. Agir antes de decidir.")),
      h("button", { onclick: () => { f.eus_possiveis.push({ id: uid8(), nome: "", atracao: 5, evidencias: "", proximo_teste: "" }); drawEus(); saveSec("fulfillment", 50); } }, "+ Novo caminho")),
    eus);
}

function pageCanvas() {
  const p = S.cur.plan;
  const cv = h("div", { class: "canvas" });
  S.meta.canvas.forEach((c) => {
    const ta = h("textarea", { value: p.canvas[c.key] || "", "aria-label": c.name });
    ta.addEventListener("input", () => { p.canvas[c.key] = ta.value; saveSec("canvas", 800); });
    cv.append(h("div", { class: "cv cv-" + c.key }, h("h4", {}, c.name), h("p", { class: "hint" }, c.hint), ta));
  });

  const exps = h("div", { class: "grid g2" });
  const STATUS = ["planejado", "em andamento", "concluído"];
  const drawExps = () => {
    exps.innerHTML = "";
    const list = entries("experiment");
    if (!list.length) exps.append(h("p", { class: "muted" }, "Nenhum experimento ainda."));
    list.slice().reverse().forEach((e) => {
      const d = e.data;
      const save = () => api("PUT", `/api/entries/${e.id}`, { data: d }).then(flashSaved).catch((er) => toast(er.message, true));
      let t;
      const fld = (lab, key, area) => { const i = h(area ? "textarea" : "input", { value: d[key] || "", rows: 2 }); i.addEventListener("input", () => { d[key] = i.value; clearTimeout(t); t = setTimeout(save, 800); }); return h("div", { class: "field" }, h("label", {}, lab), i); };
      const sel = h("select", { "aria-label": "Status" }, STATUS.map((s) => h("option", { value: s, selected: d.status === s ? true : null }, s)));
      sel.addEventListener("change", () => { d.status = sel.value; save(); });
      exps.append(card(null, [h("div", { class: "row between" }, h("span", { class: "pill " + (d.status === "concluído" ? "verde" : d.status === "em andamento" ? "sol" : "") }, d.status || "planejado"),
        h("button", { class: "icon", "aria-label": "Excluir", onclick: async () => { if (!confirm("Excluir este experimento?")) return; await api("DELETE", `/api/entries/${e.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== e.id); drawExps(); } }, "×")),
        fld("Possibilidade", "possibilidade"), fld("Hipótese", "hipotese", true), fld("Ação", "acao", true), fld("Métrica", "metrica"), fld("Aprendizado", "aprendizado", true), h("div", { class: "field" }, h("label", {}, "Status"), sel)]));
    });
  };
  drawExps();
  const addExp = async () => {
    const e = await api("POST", `/api/plan/${U()}/entries`, { kind: "experiment", data: { possibilidade: "", hipotese: "", acao: "", metrica: "", aprendizado: "", status: "planejado" } });
    S.cur.entries.push(e); drawExps();
  };

  setApp(
    secHead("Canvas · Conhecimento", "Seu <em class=\"mt\">canvas</em> de carreira", "Inspirado no Lean Growth Canvas: olhe para a sua carreira como um projeto que cresce por ciclos de hipótese, teste e aprendizado."),
    cv,
    h("div", { class: "sec-head", style: "margin-top:36px" }, h("div", {}, h("span", { class: "over" }, "Experimentos"), h("h2", {}, "Testar antes de decidir"), h("p", { class: "muted" }, "Cada experimento é pequeno: uma hipótese, uma ação, uma métrica e o que você aprendeu.")),
      h("button", { onclick: addExp }, "+ Novo experimento")),
    exps);
}

function pageMetas() {
  const p = S.cur.plan;
  const wrap = h("div", {});
  const draw = () => {
    wrap.innerHTML = "";
    if (!p.okrs.length) wrap.append(h("p", { class: "muted" }, "Nenhum objetivo ainda."));
    p.okrs.forEach((o, i) => {
      const krs = h("div", {});
      const drawKrs = () => {
        krs.innerHTML = "";
        (o.krs || []).forEach((k, j) => {
          const out = h("span", { class: "num pill sol" }, (k.progresso || 0) + "%");
          const r = h("input", { type: "range", min: 0, max: 100, step: 5, value: k.progresso || 0, "aria-label": "Progresso" });
          r.addEventListener("input", () => { k.progresso = +r.value; out.textContent = r.value + "%"; saveSec("okrs", 700); });
          const tx = h("input", { value: k.texto, placeholder: "Resultado-chave mensurável" });
          tx.addEventListener("input", () => { k.texto = tx.value; saveSec("okrs", 800); });
          krs.append(h("div", { class: "field", style: "border-left:4px solid var(--broto);padding-left:12px" },
            h("div", { class: "row", style: "flex-wrap:nowrap" }, tx, out, h("button", { class: "icon", "aria-label": "Remover", onclick: () => { o.krs.splice(j, 1); drawKrs(); saveSec("okrs", 50); } }, "×")), r));
        });
        krs.append(h("button", { class: "sm ghost", onclick: () => { (o.krs = o.krs || []).push({ id: uid8(), texto: "", progresso: 0 }); drawKrs(); } }, "+ Resultado-chave"));
      };
      drawKrs();
      wrap.append(card(null, [h("div", { class: "row between" }, h("span", { class: "over", style: "margin:0" }, "Objetivo " + (i + 1)),
        h("button", { class: "icon", "aria-label": "Remover objetivo", onclick: () => { if (!confirm("Remover este objetivo?")) return; p.okrs.splice(i, 1); draw(); saveSec("okrs", 50); } }, "×")),
        fieldEl("Objetivo", o, "objetivo", "okrs"), fieldEl("Por que importa", o, "descricao", "okrs", { area: true, rows: 2 }), h("label", {}, "Resultados-chave"), krs]));
    });
  };
  draw();
  setApp(
    secHead("Metas & OKRs · Objetivos", "Metas que <em class=\"mt\">cabem na vida</em>", "Objetivos do ciclo com resultados-chave. Revise uma vez por semana, sem transformar acompanhamento em cobrança.",
      h("button", { onclick: () => { p.okrs.push({ id: uid8(), objetivo: "", descricao: "", krs: [] }); draw(); saveSec("okrs", 50); } }, "+ Objetivo")),
    h("div", { class: "grid g2" }, wrap, h("div", {},
      card("Próximos passos", listEl(p.next_steps, "next_steps", { check: true, ph: "Novo passo",
        extra: (it) => { const d = h("input", { type: "date", value: it.prazo || "", style: "width:150px", "aria-label": "Prazo" }); d.addEventListener("change", () => { it.prazo = d.value; saveSec("next_steps", 100); }); return d; } }), "sol"))));
}

function pageRotina() {
  const p = S.cur.plan;
  const days = lastDays(14);
  const wd = ["D", "S", "T", "Q", "Q", "S", "S"];
  const tbl = h("table", { class: "habits" });
  const drawTbl = () => {
    const marks = entries("habit_mark");
    tbl.innerHTML = "";
    tbl.append(h("tr", {}, h("th", {}, "Hábito"), days.map((d) => h("th", { class: "tiny muted" }, wd[new Date(d + "T12:00").getDay()], h("br"), d.slice(8))), h("th", { class: "tiny" }, "Semana")));
    p.habits.forEach((hb) => {
      const tr = h("tr", {}, h("td", {}, hb.nome));
      days.forEach((d) => {
        const on = marks.some((m) => m.data.habit_id === hb.id && m.data.date === d);
        tr.append(h("td", {}, h("button", { class: `cell ${on ? "on" : ""} ${d === todayISO() ? "today" : ""}`, "aria-label": `${hb.nome} em ${fmtDate(d)}`, "aria-pressed": on ? "true" : "false",
          onclick: async () => { const r = await api("POST", `/api/plan/${U()}/entries`, { kind: "habit_mark", data: { habit_id: hb.id, date: d } }); if (r.removed) S.cur.entries = S.cur.entries.filter((x) => x.id !== r.removed); else S.cur.entries.push(r); drawTbl(); } })));
      });
      const n = marks.filter((m) => m.data.habit_id === hb.id && days.slice(-7).includes(m.data.date)).length;
      tr.append(h("td", { class: "num small" }, `${n}/${hb.meta_semana}`));
      tbl.append(tr);
    });
  };
  drawTbl();
  const habList = listEl(p.habits, "habits", { ph: "Novo hábito", onChange: drawTbl, defaults: () => ({ meta_semana: 3 }),
    extra: (it) => { it.nome = it.nome || it.texto; const n = h("input", { type: "number", min: 1, max: 7, value: it.meta_semana || 3, style: "width:70px", title: "Vezes por semana", "aria-label": "Vezes por semana" }); n.addEventListener("input", () => { it.meta_semana = +n.value || 1; saveSec("habits", 600); drawTbl(); }); return n; } });
  // hábitos usam "nome"; a lista edita "texto": mantemos os dois em sincronia
  p.habits.forEach((x) => { if (x.texto == null) x.texto = x.nome; });
  habList.addEventListener("input", () => { p.habits.forEach((x) => (x.nome = x.texto)); drawTbl(); });
  habList.addEventListener("click", () => setTimeout(() => { p.habits.forEach((x) => (x.nome = x.texto || x.nome)); drawTbl(); }, 0));

  // Check-in
  const ck = { data: todayISO(), energia: 3, clareza: 3, avancei: "", travou: "", proximo: "" };
  const scale = (key, lab) => { const out = h("span", { class: "pill sol num" }, "3"); const r = h("input", { type: "range", min: 1, max: 5, value: 3, "aria-label": lab }); r.addEventListener("input", () => { ck[key] = +r.value; out.textContent = r.value; }); return h("div", { class: "field" }, h("div", { class: "row between" }, h("label", { style: "margin:0" }, lab), out), r); };
  const txt = (key, lab) => { const t = h("textarea", { rows: 2 }); t.addEventListener("input", () => (ck[key] = t.value)); return h("div", { class: "field" }, h("label", {}, lab), t); };
  const form = card("Check-in", [h("p", { class: "hint" }, "Breve, antes ou depois de cada sessão, ou quando quiser."),
    h("div", { class: "grid g2" }, scale("energia", "Energia (1 a 5)"), scale("clareza", "Clareza de direção (1 a 5)")),
    txt("avancei", "O que avancei"), txt("travou", "O que travou"), txt("proximo", "Meu próximo passo"),
    h("button", { onclick: async (ev) => { ev.target.disabled = true; try { const e = await api("POST", `/api/plan/${U()}/entries`, { kind: "checkin", data: { ...ck } }); S.cur.entries.push(e); toast("Check-in registrado"); route(); } catch (er) { toast(er.message, true); ev.target.disabled = false; } } }, "Registrar check-in")], "sol");

  const cks = entries("checkin").slice().reverse();
  const hist = card("Histórico", cks.length ? [sparkline(cks.slice(0, 20).reverse()), h("div", { class: "timeline", style: "margin-top:16px" }, cks.slice(0, 12).map((c) =>
    h("div", { class: "it" }, h("div", { class: "row between" }, h("strong", { class: "small" }, fmtDate(c.data.data || c.created_at)), h("span", { class: "tiny muted" }, `energia ${c.data.energia} · clareza ${c.data.clareza}`),
      h("button", { class: "icon", "aria-label": "Excluir", onclick: async () => { if (!confirm("Excluir este check-in?")) return; await api("DELETE", `/api/entries/${c.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== c.id); route(); } }, "×")),
      c.data.avancei ? h("p", { class: "small", style: "margin:2px 0" }, "✓ " + c.data.avancei) : null,
      c.data.travou ? h("p", { class: "small muted", style: "margin:2px 0" }, "⚑ " + c.data.travou) : null,
      c.data.proximo ? h("p", { class: "small", style: "margin:2px 0" }, "→ " + c.data.proximo) : null)))]
    : h("p", { class: "muted" }, "Seus check-ins aparecem aqui."));

  setApp(
    secHead("Rotina · Hábitos e check-ins", "Pequenos passos, <em class=\"mt\">todo dia</em>", "Marque os hábitos nos dias em que eles aconteceram. Clique de novo para desmarcar."),
    card("Marcações dos últimos 14 dias", h("div", { class: "scroll-x" }, tbl)),
    h("div", { class: "grid g2" }, h("div", {}, form, card("Meus hábitos", habList, "", "Nome e quantas vezes por semana.")), hist));
}

function sparkline(list) {
  const W = 520, H = 90, n = list.length;
  if (n < 2) return h("p", { class: "tiny muted" }, "O gráfico aparece a partir do segundo check-in.");
  const x = (i) => 10 + (i * (W - 20)) / (n - 1), y = (v) => H - 10 - ((v - 1) / 4) * (H - 20);
  const path = (k) => list.map((c, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(+c.data[k] || 1).toFixed(1)}`).join(" ");
  return h("div", { html: `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Energia e clareza nos últimos check-ins">
    <line x1="10" x2="${W - 10}" y1="${y(3)}" y2="${y(3)}" stroke="#dedbd3" stroke-dasharray="3 3"/>
    <path d="${path("energia")}" fill="none" stroke="#2D7A5A" stroke-width="2.5"/><path d="${path("clareza")}" fill="none" stroke="#e0b93a" stroke-width="2.5"/>
    </svg><div class="row tiny muted"><span><b style="color:#2D7A5A">━</b> energia</span><span><b style="color:#e0b93a">━</b> clareza</span></div>` });
}

function pageSessoes() {
  const list = entries("session").slice().sort((a, b) => (a.data.numero || 0) - (b.data.numero || 0) || a.id - b.id);
  const mentor = isMentor();
  const box = h("div", {});
  list.forEach((s) => {
    const d = s.data;
    const note = h("textarea", { rows: 3, value: d.mentee_note || "", placeholder: "O que ficou para mim desta sessão?" });
    let t; note.addEventListener("input", () => { d.mentee_note = note.value; clearTimeout(t); t = setTimeout(() => api("PUT", `/api/entries/${s.id}`, { data: d }).then(flashSaved).catch((e) => toast(e.message, true)), 800); });
    box.append(card(null, [
      h("div", { class: "row between" }, h("div", { class: "row" }, h("span", { class: "pill verde" }, "Sessão " + (d.numero || "")), d.etapa ? h("span", { class: "pill sol" }, `${d.etapa} · ${stageName(d.etapa)}`) : null, d.data ? h("span", { class: "tiny muted" }, fmtDate(d.data)) : null),
        mentor ? h("div", { class: "row" }, h("button", { class: "sm ghost", onclick: () => sessionForm(s) }, "Editar"), h("button", { class: "sm danger", onclick: async () => { if (!confirm("Excluir esta sessão?")) return; await api("DELETE", `/api/entries/${s.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== s.id); route(); } }, "Excluir")) : null),
      h("h2", { style: "margin-top:10px" }, d.titulo || ""),
      d.foco ? h("p", {}, h("strong", {}, "Foco: "), d.foco) : null,
      d.notas ? h("p", {}, h("strong", {}, "Registro: "), d.notas) : null,
      d.combinados ? h("p", {}, h("strong", {}, "Combinados: "), d.combinados) : null,
      d.avaliacao != null && d.avaliacao !== "" ? h("p", { class: "small" }, h("strong", {}, "Avaliação da sessão: "), d.avaliacao + "/10") : null,
      h("div", { class: "field", style: "margin-top:10px" }, h("label", {}, mentor ? "Reflexão do mentorado" : "Minha reflexão"), note)]));
  });
  if (!list.length) box.append(h("p", { class: "muted" }, mentor ? "Nenhuma sessão registrada ainda." : "Seu mentor registra aqui cada encontro. Você pode deixar a sua reflexão em cada um."));
  setApp(secHead("Sessões · Mentoria", "Registro das <em class=\"mt\">sessões</em>", "O que foi conversado, o foco de cada encontro e os combinados.", mentor ? h("button", { onclick: () => sessionForm(null) }, "+ Registrar sessão") : null), box);
}

function sessionForm(s) {
  const d = s ? { ...s.data } : { numero: entries("session").length + 1, etapa: S.cur.plan.program.etapa, titulo: "", data: todayISO(), foco: "", notas: "", combinados: "", avaliacao: "", mentee_note: "" };
  const f = (lab, key, type, area) => { const i = h(area ? "textarea" : "input", { type: type || null, value: d[key] == null ? "" : d[key], rows: 3 }); i.addEventListener("input", () => (d[key] = type === "number" ? (i.value === "" ? null : +i.value) : i.value)); return h("div", { class: "field" }, h("label", {}, lab), i); };
  const et = h("select", {}, S.meta.stages.map((st) => h("option", { value: st.key, selected: st.key === d.etapa ? true : null }, `${st.key} · ${st.name}`)));
  et.addEventListener("change", () => (d.etapa = et.value));
  const box = h("div", {}, h("h2", {}, s ? "Editar sessão" : "Registrar sessão"),
    h("div", { class: "grid g3" }, f("Número", "numero", "number"), h("div", { class: "field" }, h("label", {}, "Etapa"), et), f("Data", "data", "date")),
    f("Título", "titulo"), f("Foco", "foco", null, true), f("Registro da conversa", "notas", null, true), f("Combinados", "combinados", null, true), f("Avaliação da sessão (0 a 10)", "avaliacao", "number"),
    h("div", { class: "row" }, h("button", { onclick: async () => {
      try {
        if (s) { const r = await api("PUT", `/api/entries/${s.id}`, { data: d }); Object.assign(s, r); }
        else S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "session", data: d }));
        m.close(); route();
      } catch (e) { toast(e.message, true); }
    } }, "Salvar"), h("button", { class: "ghost", onclick: () => m.close() }, "Cancelar")));
  const m = modal(box);
}

function pageRegistros() {
  // Vitórias e aprendizados
  const w = { tipo: "vitoria", texto: "", data: todayISO() };
  const sel = h("select", {}, h("option", { value: "vitoria" }, "Vitória"), h("option", { value: "aprendizado" }, "Aprendizado"));
  sel.addEventListener("change", () => (w.tipo = sel.value));
  const tx = h("textarea", { rows: 2, placeholder: "Uma conquista, uma conversa boa, algo que você entendeu sobre si." });
  tx.addEventListener("input", () => (w.texto = tx.value));
  const dt = h("input", { type: "date", value: w.data }); dt.addEventListener("change", () => (w.data = dt.value));
  const add = h("button", { onclick: async () => { if (!w.texto.trim()) return toast("Escreva o registro.", true); S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "win", data: { ...w } })); route(); } }, "Registrar");
  const wins = entries("win").slice().reverse();
  const vit = card("Vitórias & aprendizados", [h("div", { class: "grid g3" }, h("div", { class: "field" }, h("label", {}, "Tipo"), sel), h("div", { class: "field" }, h("label", {}, "Data"), dt), h("div", {})), tx, h("div", { style: "margin:10px 0 20px" }, add),
    wins.length ? h("div", { class: "timeline" }, wins.map((e) => h("div", { class: "it " + (e.data.tipo === "vitoria" ? "win" : "") },
      h("div", { class: "row between" }, h("div", { class: "row" }, h("span", { class: "pill " + (e.data.tipo === "vitoria" ? "sol" : "") }, e.data.tipo === "vitoria" ? "Vitória" : "Aprendizado"), h("span", { class: "tiny muted" }, fmtDate(e.data.data || e.created_at))),
        h("button", { class: "icon", "aria-label": "Excluir", onclick: async () => { if (!confirm("Excluir este registro?")) return; await api("DELETE", `/api/entries/${e.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== e.id); route(); } }, "×")),
      h("p", { style: "margin:4px 0 0" }, e.data.texto)))) : h("p", { class: "muted" }, "Nenhum registro ainda.")]);

  // Biblioteca
  const STATUS = ["quero ler", "lendo", "concluído"];
  const b = { titulo: "", tipo: "livro", link: "", status: "quero ler", nota: "" };
  const bi = (k, ph, type) => { const i = h("input", { placeholder: ph, type: type || null }); i.addEventListener("input", () => (b[k] = i.value)); return i; };
  const tsel = h("select", {}, ["livro", "artigo", "vídeo", "podcast", "curso", "vaga", "outro"].map((t) => h("option", { value: t }, t)));
  tsel.addEventListener("change", () => (b.tipo = tsel.value));
  const lib = entries("library").slice().reverse();
  const table = h("table", { class: "t" }, h("tr", {}, h("th", {}, "Título"), h("th", {}, "Tipo"), h("th", {}, "Status"), h("th", {}, "")),
    lib.map((e) => { const s = h("select", { "aria-label": "Status" }, STATUS.map((x) => h("option", { value: x, selected: e.data.status === x ? true : null }, x))); s.addEventListener("change", () => { e.data.status = s.value; api("PUT", `/api/entries/${e.id}`, { data: e.data }).then(flashSaved); });
      return h("tr", {}, h("td", {}, e.data.link ? h("a", { href: /^https?:\/\//.test(e.data.link) ? e.data.link : "#", target: "_blank", rel: "noopener" }, e.data.titulo) : e.data.titulo, e.data.nota ? h("div", { class: "tiny muted" }, e.data.nota) : null), h("td", {}, h("span", { class: "pill" }, e.data.tipo)), h("td", {}, s),
        h("td", {}, h("button", { class: "icon", "aria-label": "Excluir", onclick: async () => { await api("DELETE", `/api/entries/${e.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== e.id); route(); } }, "×"))); }));
  const bib = card("Biblioteca", [h("div", { class: "grid g2" }, bi("titulo", "Título"), bi("link", "Link (opcional)", "url")), h("div", { class: "grid g2", style: "margin-top:8px" }, tsel, bi("nota", "Por que guardar (opcional)")),
    h("div", { style: "margin:10px 0 16px" }, h("button", { onclick: async () => { if (!b.titulo.trim()) return toast("Informe o título.", true); S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "library", data: { ...b } })); route(); } }, "Adicionar")),
    lib.length ? h("div", { class: "scroll-x" }, table) : h("p", { class: "muted" }, "Livros, artigos, vagas e referências que você quer guardar.")]);

  setApp(secHead("Registros", "Evidências do <em class=\"mt\">caminho</em>", "Vitórias, aprendizados e referências. É daqui que sai a melhor parte do seu livro."), h("div", { class: "grid g2" }, vit, bib));
}

function pagePerfil() {
  const p = S.cur.plan, pf = p.perfil;
  const meta = S.meta;
  const view = [];
  if (pf && pf.archetype && pf.archetype.name) {
    const bars = (obj, labels) => Object.entries(obj).map(([k, v]) => { const max = Math.max(...Object.values(obj), 1); const pct = Math.round((v / max) * 100); return h("div", { style: "margin-bottom:8px" }, h("div", { class: "row between small" }, h("span", {}, labels ? labels[k] || k : k), h("span", { class: "num tiny muted" }, pct + "%")), h("div", { class: "bar" }, h("i", { style: `width:${pct}%` }))); });
    const lst = (title, arr) => arr && arr.length ? card(title, h("ul", { class: "elist" }, arr.map((x) => h("li", {}, h("span", { class: "dot" }), h("div", { class: "t" }, x))))) : null;
    view.push(card(null, [h("div", { class: "perfil-head" }, h("div", { class: "emo" }, pf.archetype.emoji || "✦"), h("div", {}, h("span", { class: "over" }, "Arquétipo"), h("h1", { style: "margin:0" }, pf.archetype.name), h("p", { class: "muted", style: "margin:0" }, [pf.archetype.title, pf.archetype.subtitle].filter(Boolean).join(" · ")))),
      h("div", { class: "chips", style: "margin-top:14px" }, pf.mbti ? h("span", { class: "pill sol" }, "MBTI " + pf.mbti) : null, pf.enneagram ? h("span", { class: "pill sol" }, "Eneagrama tipo " + pf.enneagram) : null, pf.bond ? h("span", { class: "pill sol" }, "Vínculo " + pf.bond) : null),
      h("p", { class: "tiny muted", style: "margin-top:10px" }, `Fonte: ${pf.source || ""} · importado em ${fmtDate(pf.imported_at)}`)]));
    const g = h("div", { class: "grid g2" });
    if (pf.disc) g.append(card("DISC", bars(pf.disc, { D: "Dominância", I: "Influência", S: "Estabilidade", C: "Conformidade" })));
    if (pf.bonds) g.append(card("Vínculos com o trabalho", bars(pf.bonds)));
    [lst("Pontos fortes", pf.strengths), lst("Desafios", pf.challenges), lst("Caminhos de carreira", pf.career_paths), lst("Chaves de desbloqueio", pf.unlock_keys)].forEach((c) => c && g.append(c));
    view.push(g);
    if (pf.report) view.push(card("Leitura do perfil", pf.report.split(/\n+/).filter(Boolean).map((t) => h("p", {}, t))));
  }

  // Importação
  const tabsBox = h("div", {});
  const mk = (which) => {
    tabsBox.innerHTML = "";
    if (which === "link") {
      const i = h("input", { placeholder: meta.perfil_url + "/compartilhar/..." });
      tabsBox.append(h("p", { class: "small" }, "No resultado do teste, clique em ", h("strong", {}, "Compartilhar → Copiar link"), " e cole aqui. Também vale o endereço da página do resultado (/resultado/...)."), h("div", { class: "row", style: "flex-wrap:nowrap" }, i, h("button", { onclick: () => doImport({ url: i.value }) }, "Importar")));
    } else if (which === "texto") {
      const t = h("textarea", { rows: 6, placeholder: "Cole aqui o texto do botão Copiar diagnóstico." });
      tabsBox.append(h("p", { class: "small" }, "No resultado, use ", h("strong", {}, "Copiar diagnóstico"), " e cole o texto. A plataforma identifica o arquétipo e o MBTI quando aparecem."), t, h("div", { style: "margin-top:8px" }, h("button", { onclick: () => doImport({ text: t.value }) }, "Importar texto")));
    } else {
      const mm = { archetype_id: "", mbti: "", enneagram: "", bond: "", strengths: ["", "", ""], challenges: ["", ""], report: "" };
      const a = h("select", {}, h("option", { value: "" }, "Escolha o arquétipo"), meta.archetypes.map((x) => h("option", { value: x.id }, `${x.emoji} ${x.name}`)));
      a.addEventListener("change", () => (mm.archetype_id = a.value));
      const inp = (k, ph) => { const i = h("input", { placeholder: ph }); i.addEventListener("input", () => (mm[k] = i.value)); return i; };
      const bond = h("select", {}, ["", "Afetivo", "Racional", "Oportunístico", "Prescritivo"].map((x) => h("option", { value: x }, x || "Vínculo principal")));
      bond.addEventListener("change", () => (mm.bond = bond.value));
      const arr = (k, i, ph) => { const x = h("input", { placeholder: ph }); x.addEventListener("input", () => (mm[k][i] = x.value)); return x; };
      tabsBox.append(h("div", { class: "grid g2" }, a, bond, inp("mbti", "MBTI (ex.: INFP)"), inp("enneagram", "Eneagrama (ex.: 4)")),
        h("label", { style: "margin-top:12px" }, "Pontos fortes"), h("div", { class: "grid g3" }, [0, 1, 2].map((i) => arr("strengths", i, "Ponto forte"))),
        h("label", { style: "margin-top:12px" }, "Desafios"), h("div", { class: "grid g2" }, [0, 1].map((i) => arr("challenges", i, "Desafio"))),
        h("div", { style: "margin-top:12px" }, h("button", { onclick: () => doImport({ manual: mm }) }, "Salvar perfil")));
    }
    $$(".imp-tabs a").forEach((x) => x.classList.toggle("on", x.dataset.t === which));
  };
  const doImport = async (body) => {
    try { S.cur.plan.perfil = await api("POST", `/api/plan/${U()}/perfil`, body); toast("Perfil importado"); route(); }
    catch (e) { toast(e.message, true); }
  };
  const imp = card(pf ? "Atualizar perfil" : "Trazer meu Teste de Perfil Ungari", [
    h("p", { class: "muted" }, "35 perguntas, cerca de 8 minutos. O resultado mostra seu arquétipo da mitologia brasileira, MBTI, Eneagrama, DISC e vínculos com o trabalho. ",
      h("a", { href: meta.perfil_url, target: "_blank", rel: "noopener" }, "Fazer o teste →")),
    h("nav", { class: "tabs imp-tabs", style: "margin-bottom:14px" }, [["link", "Pelo link do resultado"], ["texto", "Colando o texto"], ["manual", "Preenchendo à mão"]].map(([k, l]) => h("a", { href: "javascript:void 0", "data-t": k, onclick: () => mk(k) }, l))),
    tabsBox], pf ? "creme" : "sol");

  let pend = null; try { pend = sessionStorage.getItem("ona-perfil"); } catch (e) { /* sem storage */ }
  if (pend && U() === "me") { try { sessionStorage.removeItem("ona-perfil"); } catch (e) { /* ok */ } setTimeout(() => doImport({ url: pend }), 0); }
  setApp(secHead("Perfil comportamental", "Quem você é <em class=\"mt\">no trabalho</em>", "Integração com o Teste de Perfil Ungari. O perfil não define o caminho: ajuda a ler as escolhas."), ...view, imp);
  mk("link");
}

function pageLivro() {
  const p = S.cur.plan;
  if (!p.book.titulo) p.book.titulo = `Jornada de ${p.profile.apelido || first(S.cur.user.name)}`;
  const tools = h("div", { class: "book-tools" },
    h("div", { class: "row between" },
      h("div", {}, h("span", { class: "over", style: "margin:0" }, "Meu livro"), h("strong", {}, "Sua história, do jeito que você registrou")),
      h("div", { class: "row" },
        h("button", { class: "ghost sm", onclick: () => $("#bookEdit").classList.toggle("hidden") }, "Personalizar"),
        h("button", { class: "sm", onclick: () => window.print() }, "Salvar em PDF"),
        h("button", { class: "sol sm", onclick: () => window.OnaBook.downloadHTML(S.cur, S.meta) }, "Baixar para ler offline"),
        h("button", { class: "ghost sm", onclick: () => window.OnaBook.downloadJSON(S.cur) }, "Exportar dados"))),
    h("div", { id: "bookEdit", class: "hidden", style: "margin-top:12px" }, h("div", { class: "grid g3" },
      fieldEl("Título do livro", p.book, "titulo", "book"), fieldEl("Dedicatória", p.book, "dedicatoria", "book", { area: true, rows: 2 }), fieldEl("Epílogo", p.book, "epilogo", "book", { area: true, rows: 2 })),
      h("button", { class: "sm", onclick: () => route() }, "Atualizar prévia")));
  const book = h("div", { class: "book", html: window.OnaBook.build(S.cur, S.meta) });
  setApp(h("span", { class: "saved", id: "savedFlag", style: "position:fixed;right:20px;top:72px;z-index:40;background:#fff;padding:4px 10px" }, "Salvo ✓"), tools, book,
    h("p", { class: "tiny muted noprint", style: "text-align:center;margin-top:16px" }, "Dica: em Salvar em PDF, escolha \"Salvar como PDF\" e ative \"Gráficos de fundo\" para manter as cores."));
}

function pageContaMentee() {
  const p = S.cur.plan, u = S.cur.user;
  const self = U() === "me";
  const nm = h("input", { value: u.name }), em = h("input", { value: u.email, type: "email" }), cp = h("input", { type: "password", placeholder: "Só para trocar o e-mail" });
  const saveUser = async () => {
    try {
      if (self) { S.me = await api("PUT", "/api/me", { name: nm.value, email: em.value, current_password: cp.value || null }); }
      else { await api("PUT", `/api/people/${u.id}`, { name: nm.value, email: em.value }); }
      toast("Dados salvos"); await loadPlan(U()); route();
    } catch (e) { toast(e.message, true); }
  };
  setApp(secHead(self ? "Minha conta" : "Dados do mentorado", "Dados <em class=\"mt\">pessoais</em>", null),
    h("div", { class: "grid g2" },
      h("div", {},
        card("Acesso", [h("div", { class: "field" }, h("label", {}, "Nome completo"), nm), h("div", { class: "field" }, h("label", {}, "E-mail de acesso"), em), self ? h("div", { class: "field" }, h("label", {}, "Senha atual"), cp) : null, h("button", { onclick: saveUser }, "Salvar")]),
        card("Sobre mim", [h("div", { class: "grid g2" }, fieldEl("Como prefere ser chamada(o)", p.profile, "apelido", "profile"), fieldEl("Telefone", p.profile, "telefone", "profile"),
          fieldEl("Cidade", p.profile, "cidade", "profile"), fieldEl("LinkedIn", p.profile, "linkedin", "profile"), fieldEl("Cargo atual", p.profile, "cargo_atual", "profile"), fieldEl("Área", p.profile, "area", "profile")),
          fieldEl("Resumo da trajetória", p.profile, "sobre", "profile", { area: true, rows: 4 })])),
      h("div", {},
        card("Meu mentor", [fieldEl("Nome", p.mentor_info, "nome", "mentor_info"), fieldEl("E-mail", p.mentor_info, "email", "mentor_info"), fieldEl("Telefone", p.mentor_info, "telefone", "mentor_info"),
          fieldEl("Observações", p.mentor_info, "observacoes", "mentor_info", { area: true, rows: 2, ph: "Horários, combinados, outro mentor depois do programa..." })], "creme", "Mantenha atualizado, inclusive depois do programa."),
        isMentor() ? programCard() : null,
        self ? passwordCard() : null)));
}

function programCard() {
  const pr = S.cur.plan.program;
  const st = h("select", {}, ["em andamento", "concluído"].map((x) => h("option", { value: x, selected: pr.status === x ? true : null }, x)));
  st.addEventListener("change", () => { pr.status = st.value; saveSec("program", 50); });
  return card("Programa (mentor)", [fieldEl("Nome do programa", pr, "nome", "program"), h("div", { class: "grid g2" }, fieldEl("Início", pr, "inicio", "program", { type: "date" }), fieldEl("Fim", pr, "fim", "program", { type: "date" })),
    h("div", { class: "grid g2" }, fieldEl("Sessões previstas", pr, "sessoes_previstas", "program", { type: "number" }), h("div", { class: "field" }, h("label", {}, "Status do programa"), st)),
    fieldEl("Mensagem de boas-vindas", pr, "boas_vindas", "program", { area: true, rows: 3 })], "sol", "Só o mentor edita esta parte.");
}

function passwordCard() {
  const a = h("input", { type: "password", autocomplete: "current-password" }), b = h("input", { type: "password", autocomplete: "new-password" });
  return card("Trocar senha", [h("div", { class: "field" }, h("label", {}, "Senha atual"), a), h("div", { class: "field" }, h("label", {}, "Nova senha (mín. 8)"), b),
    h("button", { onclick: async () => { try { await api("POST", "/api/me/password", { current: a.value, new: b.value }); toast("Senha alterada"); a.value = b.value = ""; } catch (e) { toast(e.message, true); } } }, "Alterar senha")]);
}

/* ═══════════════ MENTOR ═══════════════ */

async function pageMentor() {
  const [ov, people] = await Promise.all([api("GET", "/api/overview"), api("GET", "/api/people")]);
  const mentors = people.filter((p) => p.role === "mentor");
  const mentees = people.filter((p) => p.role === "mentorado");
  let filtro = "todos";
  const tbody = h("tbody", {});
  const draw = () => {
    tbody.innerHTML = "";
    mentees.filter((p) => filtro === "todos" || p.status === filtro).forEach((p) => {
      const mentor = mentors.find((m) => m.id === p.mentor_id);
      tbody.append(h("tr", {},
        h("td", {}, h("a", { href: `#/m/${p.id}/inicio` }, h("strong", {}, p.name)), h("div", { class: "tiny muted" }, p.email), p.archetype ? h("div", { class: "tiny" }, "Perfil: " + p.archetype) : null),
        h("td", {}, h("span", { class: "pill " + (p.status === "alumni" ? "broto" : "sol") }, p.status === "alumni" ? "Alumni" : "Em programa"), !p.active ? h("div", { class: "tiny", style: "color:var(--perigo)" }, "Desativado") : null, p.pending_invite ? h("div", { class: "tiny muted" }, "Convite pendente") : null),
        h("td", {}, p.stage ? `${p.stage} · ${stageName(p.stage)}` : "-"),
        h("td", { class: "num" }, p.okr_progress == null ? "-" : p.okr_progress + "%", h("div", { class: "bar", style: "width:80px;margin-top:4px" }, h("i", { style: `width:${p.okr_progress || 0}%` }))),
        h("td", { class: "num" }, `${p.steps_done}/${p.steps_total}`),
        h("td", { class: "small" }, p.last_checkin ? fmtDate(p.last_checkin) : h("span", { class: "muted" }, "nunca")),
        S.me.is_master ? h("td", { class: "small" }, mentor ? first(mentor.name) : "-") : null,
        h("td", {}, h("div", { class: "row", style: "gap:4px;flex-wrap:nowrap" },
          h("a", { class: "btn sm", href: `#/m/${p.id}/inicio` }, "Abrir"),
          h("button", { class: "sm ghost", onclick: () => editPerson(p, mentors) }, "Editar"),
          h("button", { class: "sm ghost", title: "Gerar novo link de acesso", onclick: async () => { const r = await api("POST", `/api/people/${p.id}/invite`); inviteResult(p.name, r); } }, "Convite"),
          h("button", { class: "sm danger", onclick: async () => { if (!confirm(`Excluir ${p.name} e TODA a jornada registrada? Não dá para desfazer. Se a ideia é só encerrar o programa, use Editar → Alumni.`)) return; await api("DELETE", `/api/people/${p.id}`); toast("Excluído"); route(); } }, "Excluir")))));
    });
    if (!tbody.children.length) tbody.append(h("tr", {}, h("td", { colspan: 8, class: "muted" }, "Ninguém por aqui ainda.")));
  };
  const filt = h("select", { style: "width:auto" }, [["todos", "Todos"], ["ativo", "Em programa"], ["alumni", "Alumni"]].map(([v, l]) => h("option", { value: v }, l)));
  filt.addEventListener("change", () => { filtro = filt.value; draw(); });
  draw();

  const mentorList = S.me.is_master ? card("Mentores", h("table", { class: "t" }, h("tr", {}, h("th", {}, "Nome"), h("th", {}, "E-mail"), h("th", {}, "Mentorados"), h("th", {}, "")),
    mentors.map((m) => h("tr", {}, h("td", {}, m.name, m.is_master ? h("span", { class: "pill sol", style: "margin-left:6px" }, "Master") : null), h("td", { class: "small" }, m.email, m.pending_invite ? h("div", { class: "tiny muted" }, "Convite pendente") : null),
      h("td", { class: "num" }, String(mentees.filter((x) => x.mentor_id === m.id).length)),
      h("td", {}, m.is_master ? null : h("div", { class: "row", style: "gap:4px" }, h("button", { class: "sm ghost", onclick: async () => inviteResult(m.name, await api("POST", `/api/people/${m.id}/invite`)) }, "Convite"),
        h("button", { class: "sm danger", onclick: async () => { if (!confirm(`Excluir o mentor ${m.name}? Os mentorados dele passam para você.`)) return; await api("DELETE", `/api/people/${m.id}`); route(); } }, "Excluir"))))))) : null;

  setApp(
    secHead("Painel do mentor", "Seus <em class=\"mt\">mentorados</em>", "Acompanhe a jornada de cada pessoa, durante e depois do programa.",
      h("div", { class: "row" }, h("button", { onclick: () => newPerson("mentorado", mentors) }, "+ Convidar mentorado"), S.me.is_master ? h("button", { class: "ghost", onclick: () => newPerson("mentor", mentors) }, "+ Convidar mentor") : null)),
    h("div", { class: "grid g4" }, kpi(ov.mentees, "Mentorados"), kpi(ov.ativos, "Em programa", "s"), kpi(ov.alumni, "Alumni", "m"), kpi(ov.sem_checkin_14d, "Sem check-in há 14 dias")),
    ov.pendentes ? h("div", { class: "card sol", style: "margin-top:20px" }, h("div", { class: "row between" }, h("strong", {}, `${ov.pendentes} pedido(s) de acesso aguardando você`), h("a", { class: "btn sm", href: "#/mentor/pedidos" }, "Ver pedidos"))) : h("div", { style: "height:20px" }),
    card(null, [h("div", { class: "row between", style: "margin-bottom:12px" }, h("h3", { style: "margin:0" }, "Mentorados"), filt),
      h("div", { class: "scroll-x" }, h("table", { class: "t" }, h("thead", {}, h("tr", {}, ["Pessoa", "Status", "Etapa", "Metas", "Passos", "Último check-in"].map((x) => h("th", {}, x)), S.me.is_master ? h("th", {}, "Mentor") : null, h("th", {}, ""))), tbody))]),
    mentorList);
}

function inviteResult(name, r) {
  modal(h("div", {}, h("h2", {}, "Link de acesso"), h("p", {}, r.email_sent ? `Enviamos o convite por e-mail para ${name}. Se preferir, mande também este link pelo WhatsApp:` : `O envio por e-mail não está ligado. Copie o link e mande para ${name} pelo WhatsApp ou e-mail:`),
    copyBox(r.link), h("p", { class: "tiny muted", style: "margin-top:10px" }, "O link leva à criação da senha e só funciona uma vez.")));
}

function newPerson(role, mentors) {
  const d = { name: "", email: "", role, mentor_id: S.me.id, status: "ativo", send_invite: true, template: null };
  const i = (lab, k, type) => { const x = h("input", { type: type || "text" }); x.addEventListener("input", () => (d[k] = x.value)); return h("div", { class: "field" }, h("label", {}, lab), x); };
  const extra = [];
  if (role === "mentorado") {
    if (S.me.is_master) { const s = h("select", {}, mentors.map((m) => h("option", { value: m.id, selected: m.id === S.me.id ? true : null }, m.name))); s.addEventListener("change", () => (d.mentor_id = +s.value)); extra.push(h("div", { class: "field" }, h("label", {}, "Mentor"), s)); }
    const st = h("select", {}, h("option", { value: "ativo" }, "Em programa"), h("option", { value: "alumni" }, "Alumni (programa concluído)")); st.addEventListener("change", () => (d.status = st.value));
    extra.push(h("div", { class: "field" }, h("label", {}, "Situação"), st));
    const tp = h("input", { type: "checkbox" }); tp.addEventListener("change", () => (d.template = tp.checked ? "malu" : null));
    extra.push(h("label", { class: "row", style: "font-weight:500;gap:8px" }, tp, "Começar com a jornada de exemplo da Malu (para testar)"));
  }
  const box = h("div", {}, h("h2", {}, role === "mentor" ? "Convidar mentor" : "Convidar mentorado"), i("Nome completo", "name"), i("E-mail", "email", "email"), ...extra,
    h("div", { class: "row", style: "margin-top:14px" }, h("button", { onclick: async () => { try { const r = await api("POST", "/api/people", d); m.close(); inviteResult(d.name, r.invite); route(); } catch (e) { toast(e.message, true); } } }, "Criar e gerar convite"), h("button", { class: "ghost", onclick: () => m.close() }, "Cancelar")));
  const m = modal(box);
}

function editPerson(p, mentors) {
  const d = { name: p.name, email: p.email, status: p.status, active: !!p.active };
  const i = (lab, k, type) => { const x = h("input", { type: type || "text", value: d[k] }); x.addEventListener("input", () => (d[k] = x.value)); return h("div", { class: "field" }, h("label", {}, lab), x); };
  const st = h("select", {}, h("option", { value: "ativo", selected: d.status === "ativo" ? true : null }, "Em programa"), h("option", { value: "alumni", selected: d.status === "alumni" ? true : null }, "Alumni (programa concluído, segue com acesso)"));
  st.addEventListener("change", () => (d.status = st.value));
  const ac = h("input", { type: "checkbox", checked: d.active ? true : null }); ac.addEventListener("change", () => (d.active = ac.checked));
  const extra = [];
  if (S.me.is_master) { const s = h("select", {}, mentors.map((m) => h("option", { value: m.id, selected: m.id === p.mentor_id ? true : null }, m.name))); s.addEventListener("change", () => (d.mentor_id = +s.value)); extra.push(h("div", { class: "field" }, h("label", {}, "Mentor"), s)); }
  const box = h("div", {}, h("h2", {}, "Editar " + first(p.name)), i("Nome", "name"), i("E-mail", "email", "email"), h("div", { class: "field" }, h("label", {}, "Situação"), st), ...extra,
    h("label", { class: "row", style: "font-weight:500;gap:8px" }, ac, "Acesso ativo (desmarque para bloquear o login sem apagar nada)"),
    h("div", { class: "row", style: "margin-top:14px" }, h("button", { onclick: async () => { try { await api("PUT", `/api/people/${p.id}`, d); m.close(); toast("Salvo"); route(); } catch (e) { toast(e.message, true); } } }, "Salvar"), h("button", { class: "ghost", onclick: () => m.close() }, "Cancelar")));
  const m = modal(box);
}

async function pagePedidos() {
  const reqs = await api("GET", "/api/requests");
  const rows = reqs.map((r) => h("tr", {}, h("td", {}, h("strong", {}, r.name), h("div", { class: "tiny muted" }, r.email), r.phone ? h("div", { class: "tiny muted" }, r.phone) : null), h("td", { class: "small" }, r.message || "-"), h("td", { class: "small" }, fmtDate(r.created_at)),
    h("td", {}, r.status === "pendente" ? h("div", { class: "row", style: "gap:4px;flex-wrap:nowrap" },
      h("button", { class: "sm", onclick: async () => { try { const out = await api("POST", `/api/requests/${r.id}/approve`); inviteResult(r.name, out.invite); S.me = await api("GET", "/api/me"); route(); } catch (e) { toast(e.message, true); } } }, "Aprovar"),
      h("button", { class: "sm ghost", onclick: async () => { await api("POST", `/api/requests/${r.id}/reject`); route(); } }, "Recusar")) : h("span", { class: "pill " + (r.status === "aprovado" ? "broto" : "") }, r.status))));
  setApp(secHead("Pedidos de acesso", "Quem quer <em class=\"mt\">entrar</em>", "Pessoas que pediram um perfil de mentorado pela página de login. Ao aprovar, a pessoa vira sua mentorada e recebe o link para criar a senha."),
    card(null, h("div", { class: "scroll-x" }, h("table", { class: "t" }, h("tr", {}, ["Pessoa", "Mensagem", "Data", ""].map((x) => h("th", {}, x))), rows.length ? rows : h("tr", {}, h("td", { colspan: 4, class: "muted" }, "Nenhum pedido.")))))
  );
}

function pageMetodo() {
  const st = JSON.parse(JSON.stringify(S.meta.stages));
  const box = h("div", {});
  const draw = () => {
    box.innerHTML = "";
    st.forEach((s, i) => {
      const k = h("input", { value: s.key, maxlength: 3, style: "width:70px", "aria-label": "Sigla" }); k.addEventListener("input", () => (s.key = k.value));
      const n = h("input", { value: s.name, "aria-label": "Nome" }); n.addEventListener("input", () => (s.name = n.value));
      const d = h("textarea", { value: s.desc, rows: 2, "aria-label": "Descrição" }); d.addEventListener("input", () => (s.desc = d.value));
      box.append(h("div", { class: "card" }, h("div", { class: "row", style: "flex-wrap:nowrap" }, k, n, h("button", { class: "icon", "aria-label": "Remover", onclick: () => { st.splice(i, 1); draw(); } }, "×")), h("div", { style: "margin-top:8px" }, d)));
    });
  };
  draw();
  setApp(secHead("Método", "Trilha <em class=\"mt\">ROCKET</em>", "As etapas que aparecem na trilha de cada mentorado e no registro das sessões. Ajuste nomes e descrições ao seu jeito de conduzir.",
    h("div", { class: "row" }, h("button", { class: "ghost", onclick: () => { st.push({ key: "", name: "", desc: "" }); draw(); } }, "+ Etapa"),
      h("button", { onclick: async () => { try { const r = await api("PUT", "/api/method", { stages: st }); S.meta.stages = r.stages; toast("Método salvo"); } catch (e) { toast(e.message, true); } } }, "Salvar"))),
    h("div", { class: "grid g2" }, box, h("div", {},
      card("Fontes que inspiram a plataforma", h("ul", { class: "elist" }, [
        ["Trilha ROCKET", "Arco das sessões de mentoria: da realidade à transição."],
        ["Ikigai", "Amo, sou bom, o mundo precisa, posso ser pago."],
        ["The School of Life · Roman Krznaric", "Sentido, fluxo e liberdade; os cinco motivos; eus possíveis; agir antes de refletir."],
        ["Lean Growth Canvas", "Carreira como projeto: canvas e ciclos de experimento."],
        ["Teste de Perfil Ungari", "Arquétipo, MBTI, Eneagrama, DISC e vínculos."],
      ].map(([a, b]) => h("li", {}, h("span", { class: "dot" }), h("div", { class: "t" }, h("strong", {}, a), h("br"), h("span", { class: "small muted" }, b))))), "creme"))));
}

function pageContaMentor() {
  const nm = h("input", { value: S.me.name }), em = h("input", { value: S.me.email, type: "email" }), cp = h("input", { type: "password" });
  setApp(secHead("Minha conta", "Seus <em class=\"mt\">dados</em>", null), h("div", { class: "grid g2" },
    card("Acesso", [h("div", { class: "field" }, h("label", {}, "Nome"), nm), h("div", { class: "field" }, h("label", {}, "E-mail"), em), h("div", { class: "field" }, h("label", {}, "Senha atual (para trocar o e-mail)"), cp),
      h("button", { onclick: async () => { try { S.me = { ...S.me, ...(await api("PUT", "/api/me", { name: nm.value, email: em.value, current_password: cp.value || null })) }; toast("Salvo"); shell("conta"); } catch (e) { toast(e.message, true); } } }, "Salvar")]),
    passwordCard()));
}

/* ═══════════════ PÚBLICO ═══════════════ */

function afterLogin() { try { if (sessionStorage.getItem("ona-perfil")) return "#/perfil"; } catch (e) { /* ok */ } return "#/"; }

function authLayout(title, sub, formNodes) {
  $("#topbar").classList.add("hidden"); $("#subbar").classList.add("hidden");
  const a = $("#app"); a.innerHTML = ""; a.style.maxWidth = "none"; a.style.padding = "0";
  a.append(h("div", { class: "auth" },
    h("div", { class: "side" }, h("img", { class: "logo", src: "/static/img/ona-logo-amarelo.png", alt: "Onã · seu caminho para o equilíbrio" }),
      h("div", {}, h("h1", { html: title }), h("p", {}, sub)), h("p", { class: "tiny" }, "Ungari Mentoria & Consultoria"), h("div", { html: geoArt(1) })),
    h("div", { class: "form" }, ...formNodes)));
}
function resetMain() { const a = $("#app"); a.style.maxWidth = ""; a.style.padding = ""; }

function pageLogin() {
  const e = h("input", { type: "email", autocomplete: "email" }), p = h("input", { type: "password", autocomplete: "current-password" });
  const go = async () => { try { S.me = await api("POST", "/api/login", { email: e.value, password: p.value }); S.me = await api("GET", "/api/me"); location.hash = afterLogin(); } catch (er) { toast(er.message, true); } };
  p.addEventListener("keydown", (ev) => ev.key === "Enter" && go());
  authLayout("Seu caminho, <em class=\"mt\">registrado</em>.", "O espaço onde a sua jornada de carreira fica guardada: o plano, os avanços e a sua história. Durante a mentoria e depois dela.", [
    h("span", { class: "over" }, "Entrar"), h("h2", {}, "Acesse sua jornada"),
    h("div", { class: "field" }, h("label", {}, "E-mail"), e), h("div", { class: "field" }, h("label", {}, "Senha"), p),
    h("div", { class: "row between" }, h("button", { onclick: go }, "Entrar"), h("a", { href: "#/esqueci", class: "small" }, "Esqueci minha senha")),
    h("div", { class: "card creme", style: "margin-top:32px" }, h("strong", {}, "Ainda não tem acesso?"), h("p", { class: "small muted", style: "margin:4px 0 10px" }, "Peça seu perfil de mentorado. O mentor aprova e você recebe o link para criar a senha."), h("a", { href: "#/solicitar", class: "btn sm sol" }, "Solicitar meu acesso"))]);
}

function pageSolicitar() {
  const d = {};
  const i = (lab, k, type, area) => { const x = h(area ? "textarea" : "input", { type: type || null, rows: 3 }); x.addEventListener("input", () => (d[k] = x.value)); return h("div", { class: "field" }, h("label", {}, lab), x); };
  const form = [h("span", { class: "over" }, "Solicitar acesso"), h("h2", {}, "Quero meu perfil de mentorado"),
    i("Nome completo", "name"), i("E-mail", "email", "email"), i("WhatsApp (opcional)", "phone"), i("Conte em uma frase o seu momento (opcional)", "message", null, true),
    h("div", { class: "row between" }, h("button", { onclick: async (ev) => { ev.target.disabled = true; try { await api("POST", "/api/request-access", d);
      $(".auth .form").innerHTML = `<span class="over">Pedido enviado</span><h2>Recebemos seu pedido</h2><p>Assim que o seu mentor aprovar, você recebe o link para criar a sua senha.</p><a class="btn ghost" href="#/login">Voltar ao login</a>`;
    } catch (e) { toast(e.message, true); ev.target.disabled = false; } } }, "Enviar pedido"), h("a", { href: "#/login", class: "small" }, "Já tenho acesso"))];
  authLayout("Comece a <em class=\"mt\">registrar</em> o seu caminho.", "Peça o seu espaço na plataforma de gestão de carreira do Onã.", form);
}

async function pageConvite(tok, reset) {
  let info;
  try { info = await api("GET", reset ? `/api/password/reset/${tok}` : `/api/invite/${tok}`); }
  catch (e) { authLayout("Link <em class=\"mt\">expirado</em>.", "Peça um novo link para o seu mentor ou use Esqueci minha senha.", [h("h2", {}, "Este link não vale mais"), h("p", {}, e.message), h("a", { class: "btn", href: "#/login" }, "Ir para o login")]); return; }
  const a = h("input", { type: "password", autocomplete: "new-password" }), b = h("input", { type: "password", autocomplete: "new-password" });
  const go = async () => { if (a.value !== b.value) return toast("As senhas não conferem.", true); try { await api("POST", reset ? `/api/password/reset/${tok}` : `/api/invite/${tok}`, { password: a.value }); S.me = await api("GET", "/api/me"); location.hash = afterLogin(); } catch (e) { toast(e.message, true); } };
  authLayout(reset ? "Nova <em class=\"mt\">senha</em>." : `Boas-vindas, <em class="mt">${esc(first(info.name))}</em>.`, reset ? "Crie uma senha nova para voltar à sua jornada." : "Crie a sua senha para abrir o seu espaço de gestão de carreira.", [
    h("span", { class: "over" }, reset ? "Redefinir senha" : "Primeiro acesso"), h("h2", {}, info.email),
    h("div", { class: "field" }, h("label", {}, "Senha (mínimo 8 caracteres)"), a), h("div", { class: "field" }, h("label", {}, "Repita a senha"), b), h("button", { onclick: go }, "Criar senha e entrar")]);
}

function pageEsqueci() {
  const e = h("input", { type: "email" });
  authLayout("Acontece com <em class=\"mt\">todo mundo</em>.", "Mandamos um link para você criar uma senha nova.", [h("span", { class: "over" }, "Recuperar acesso"), h("h2", {}, "Esqueci minha senha"),
    h("div", { class: "field" }, h("label", {}, "E-mail"), e),
    h("div", { class: "row between" }, h("button", { onclick: async () => { const r = await api("POST", "/api/password/forgot", { email: e.value }); $(".auth .form").innerHTML = r.email_enabled ? `<h2>Confira seu e-mail</h2><p>Se o endereço estiver cadastrado, o link chega em alguns minutos.</p><a class="btn ghost" href="#/login">Voltar</a>` : `<h2>Fale com seu mentor</h2><p>O envio de e-mail ainda não está ligado. Peça ao seu mentor um novo link de acesso.</p><a class="btn ghost" href="#/login">Voltar</a>`; } }, "Enviar link"), h("a", { href: "#/login", class: "small" }, "Voltar"))]);
}

/* ═══════════════ ROTEADOR ═══════════════ */

const MENTEE_PAGES = { inicio: pageInicio, jornada: pageJornada, bussola: pageBussola, canvas: pageCanvas, metas: pageMetas, rotina: pageRotina, sessoes: pageSessoes, registros: pageRegistros, perfil: pagePerfil, livro: pageLivro, conta: pageContaMentee };

async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [p0, p1, p2] = parts;
  try {
    if (!S.meta) S.meta = await api("GET", "/api/meta");
    if (p0 === "solicitar") return pageSolicitar();
    if (p0 === "convite" && p1) return pageConvite(p1, false);
    if (p0 === "redefinir" && p1) return pageConvite(p1, true);
    if (p0 === "esqueci") return pageEsqueci();
    if (p0 === "importar-perfil" && p1) {
      // Atalho para o Teste de Perfil: #/importar-perfil/<link do resultado codificado>
      try { sessionStorage.setItem("ona-perfil", decodeURIComponent(parts.slice(1).join("/"))); } catch (e) { /* sem storage */ }
      location.hash = "#/perfil"; return;
    }
    if (!S.me) { try { S.me = await api("GET", "/api/me"); } catch (e) { return pageLogin(); } }
    if (p0 === "login") return pageLogin();
    resetMain();
    if (S.me.role === "mentor") {
      if (p0 === "m" && p1) {
        const sec = MENTEE_PAGES[p2] ? p2 : "inicio";
        if (!S.cur || String(S.cur.user.id) !== p1) await loadPlan(p1);
        shell("mentor"); subbar(p1, sec); return MENTEE_PAGES[sec]();
      }
      $("#subbar").classList.add("hidden");
      if (p0 === "conta") { shell("conta"); return pageContaMentor(); }
      if (p0 === "mentor" && p1 === "pedidos") { shell("pedidos"); return pagePedidos(); }
      if (p0 === "mentor" && p1 === "metodo" && S.me.is_master) { shell("metodo"); return pageMetodo(); }
      shell("mentor"); return pageMentor();
    }
    const sec = MENTEE_PAGES[p0] ? p0 : "inicio";
    if (!S.cur || S.cur.user.id !== S.me.id) await loadPlan("me");
    shell(sec); $("#subbar").classList.add("hidden");
    return MENTEE_PAGES[sec]();
  } catch (e) {
    console.error(e);
    if (S.me) setApp(card("Algo deu errado", [h("p", {}, e.message), h("a", { class: "btn", href: "#/" }, "Voltar ao início")]));
  }
}

$("#logoutBtn").addEventListener("click", async () => { await api("POST", "/api/logout").catch(() => {}); S.me = null; S.cur = null; location.hash = "#/login"; });
window.addEventListener("hashchange", route);
route();
