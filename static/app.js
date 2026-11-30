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
  ["inicio", "Início"], ["raiz", "Raiz"], ["rumo", "Rumo"], ["rota", "Rota"], ["ritmo", "Ritmo"],
  ["perfil", "Perfil"], ["sessoes", "Sessões"], ["livro", "Meu livro"],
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

function kpi(v, l, c = "") { return h("div", { class: "kpi " + c }, h("div", { class: "v num" }, String(v)), h("div", { class: "l" }, l)); }
function lastDays(n) { const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)); } return out; }

/* ═══════════════ MAPA ONÃ: RAIZ · RUMO · ROTA · RITMO ═══════════════ */

const lensAvg = (c) => { const v = S.meta.lentes.map((l) => +((c.lentes || {})[l.key] || 0)); return Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10); };
const passos = () => entries("experiment");
const PSTAT = ["a fazer", "fazendo", "feito"];
function mapState() {
  const p = S.cur.plan, st = S.cur.stats;
  const eq = p.rumo.equilibrio, eqKeys = S.meta.equilibrio;
  const eqAvg = eqKeys.reduce((a, e) => a + (+eq[e.key].nota || 0), 0) / eqKeys.length;
  const low = eqKeys.slice().sort((a, b) => eq[a.key].nota - eq[b.key].nota)[0];
  const princ = p.rota.caminhos.find((c) => c.principal);
  const ps = passos();
  const raizN = [p.raiz.repertorio.length, p.raiz.momento.length, (p.raiz.nao_abro_mao || "").trim(), p.ancoras && p.ancoras.resultado].filter(Boolean).length;
  const rumoN = [(p.rumo.visao || "").trim(), (p.rumo.um_ano || "").trim(), (p.compass.frase || "").trim(), eqKeys.some((e) => (eq[e.key].texto || "").trim())].filter(Boolean).length;
  return {
    raiz: { pct: raizN * 25, line: raizN === 4 ? "Raiz mapeada" : `${raizN} de 4 partes preenchidas`, sub: p.ancoras && p.ancoras.resultado ? "Âncora: " + anchorRank(p.ancoras.resultado)[0].name : "Teste de âncoras pendente" },
    rumo: { pct: rumoN * 25, line: `Equilíbrio ${eqAvg.toFixed(1).replace(".", ",")} de 10`, sub: low ? `Ponto de atenção: ${low.name}` : "" },
    rota: { pct: princ ? lensAvg(princ) : 0, line: princ ? princ.nome || "Rota sem nome" : `${p.rota.caminhos.length} caminho(s) em estudo`, sub: princ ? `Aderência ${lensAvg(princ)}%` : "Escolha a rota principal" },
    ritmo: { pct: st.okr_progress || 0, line: `Metas em ${st.okr_progress == null ? 0 : st.okr_progress}%`, sub: `${ps.filter((x) => x.data.status === "feito").length} de ${ps.length} passos feitos` },
  };
}

function mapArt(i) {
  // pequenos grafismos por movimento: raiz (linhas que descem), rumo (círculos), rota (caminhos), ritmo (barras)
  const y = "#F7D96E", g = "#A8D5BE";
  const arts = [
    `<rect x="10" y="10" width="60" height="8" fill="${y}"/><rect x="36" y="18" width="8" height="34" fill="${g}"/><rect x="18" y="34" width="8" height="18" fill="${g}"/><rect x="54" y="30" width="8" height="22" fill="${g}"/>`,
    `<circle cx="40" cy="31" r="22" fill="none" stroke="${g}" stroke-width="4"/><circle cx="40" cy="31" r="10" fill="${y}"/>`,
    `<path d="M8 50 L30 30 L46 40 L72 12" fill="none" stroke="${y}" stroke-width="5"/><circle cx="8" cy="50" r="5" fill="${g}"/><circle cx="72" cy="12" r="5" fill="${g}"/>`,
    `<rect x="10" y="36" width="12" height="16" fill="${g}"/><rect x="28" y="26" width="12" height="26" fill="${g}"/><rect x="46" y="16" width="12" height="36" fill="${g}"/><rect x="64" y="6" width="12" height="46" fill="${y}"/>`,
  ];
  return `<svg viewBox="0 0 80 58" width="80" height="58" aria-hidden="true">${arts[i]}</svg>`;
}

function pageInicio() {
  const p = S.cur.plan, u = S.cur.user;
  const nome = p.profile.apelido || first(u.name);
  const frase = h("div", { class: "frase", contenteditable: "true", "data-ph": "Escreva aqui a sua frase-bússola: o que guia as suas escolhas agora." }, p.compass.frase || "");
  frase.addEventListener("input", () => { p.compass.frase = frase.textContent; saveSec("compass", 900); });
  const hero = h("section", { class: "hero" }, h("div", { class: "art", html: geoArt(u.id) }),
    h("span", { class: "over" }, p.program.status === "concluído" ? "Onã · sua jornada continua" : "Onã · seu caminho para o equilíbrio"),
    h("h1", { html: `Olá, ${esc(nome)}.<br>Este é o seu <em class="mt">mapa</em>.` }), frase);

  const ms = mapState();
  const mapa = h("div", { class: "mapa" }, S.meta.map.map((mv, i) => h("a", { class: "mv", href: base() + mv.key },
    h("div", { class: "row between", style: "align-items:flex-start" }, h("div", {}, h("span", { class: "mv-n" }, String(i + 1).padStart(2, "0")), h("h2", {}, mv.name), h("span", { class: "mv-q" }, mv.q)), h("span", { html: mapArt(i) })),
    h("p", { class: "mv-l" }, ms[mv.key].line), h("div", { class: "bar sol" }, h("i", { style: `width:${ms[mv.key].pct}%` })), h("p", { class: "tiny mv-s" }, ms[mv.key].sub))));

  const ps = passos().filter((x) => x.data.status !== "feito").slice(0, 5);
  const passosCard = card("Próximos passos", [ps.length ? h("ul", { class: "elist" }, ps.map((x) => h("li", {},
    h("input", { type: "checkbox", "aria-label": "Marcar como feito", onchange: async () => { x.data.status = "feito"; await api("PUT", `/api/entries/${x.id}`, { data: x.data }); toast("Passo feito. Boa!"); route(); } }),
    h("div", { class: "t" }, x.data.acao, x.data.status === "fazendo" ? h("span", { class: "pill sol", style: "margin-left:6px" }, "fazendo") : null)))) : h("p", { class: "muted" }, "Nenhum passo em aberto."),
    h("a", { href: base() + "ritmo", class: "small" }, "Ver todos os passos →")]);

  const okrs = p.okrs || [];
  const metas = card("Metas do ciclo", okrs.length ? okrs.map((o) => { const v = (o.krs || []).map((k) => +k.progresso || 0); const avg = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
    return h("div", { style: "margin-bottom:12px" }, h("div", { class: "row between small" }, h("strong", {}, o.objetivo), h("span", { class: "num" }, avg + "%")), h("div", { class: "bar" }, h("i", { style: `width:${avg}%` }))); }) : h("p", { class: "muted" }, "Defina até 3 metas no Ritmo."));

  const pf = p.perfil;
  const perfilCard = pf && pf.archetype && pf.archetype.name
    ? card("Perfil Ungari", [h("div", { class: "perfil-head" }, h("div", { class: "emo", style: "width:64px;height:64px;font-size:2.2rem" }, pf.archetype.emoji || "✦"), h("div", {}, h("strong", {}, pf.archetype.name), h("p", { class: "small muted", style: "margin:0" }, [pf.mbti, pf.enneagram && "Eneagrama " + pf.enneagram].filter(Boolean).join(" · ")))), h("a", { href: base() + "perfil", class: "small" }, "Ver perfil →")], "creme")
    : card("Perfil Ungari", [h("p", { class: "small muted" }, "Traga o resultado do seu Teste de Perfil Ungari."), h("a", { href: base() + "perfil", class: "btn sm" }, "Importar meu teste")], "creme");

  const wins = entries("win").slice(-2).reverse();
  const vit = card("Últimas vitórias", wins.length ? wins.map((w) => h("p", { class: "small", style: "margin:0 0 8px" }, h("span", { class: "pill " + (w.data.tipo === "vitoria" ? "sol" : "") }, w.data.tipo === "vitoria" ? "Vitória" : "Aprendizado"), " ", w.data.texto)) : h("p", { class: "muted small" }, "Registre no Ritmo."));
  const mi = p.mentor_info || {};
  const mentor = card("Seu mentor", [h("strong", {}, mi.nome || ""), h("p", { class: "small muted", style: "margin:0" }, [mi.email, mi.telefone].filter(Boolean).join(" · "))]);
  const livro = card(null, [h("span", { class: "over" }, "Seu livro"), h("h2", {}, "A sua história, para ler offline"), h("p", { class: "muted" }, "Raiz, rumo, rota e ritmo viram um e-book. Baixe em PDF ou guarde a versão offline."), h("a", { href: base() + "livro", class: "btn sol" }, "Abrir meu livro →")], "verde");

  setApp(h("span", { class: "saved", id: "savedFlag", style: "position:fixed;right:20px;top:72px;z-index:40;background:#fff;padding:4px 10px" }, "Salvo ✓"),
    hero, h("div", { class: "row between", style: "margin:4px 0 12px" }, h("span", { class: "over", style: "margin:0" }, "Mapa Onã"), h("a", { href: base() + "ritmo", class: "btn sm ghost" }, "Fazer check-in")), mapa,
    h("div", { class: "grid g2", style: "margin-top:20px" }, h("div", {}, passosCard, metas), h("div", {}, perfilCard, vit, mentor)), livro);
}

function movHead(i, title, text, right) {
  const mv = S.meta.map[i];
  return secHead(`Mapa Onã · ${String(i + 1).padStart(2, "0")} ${mv.name}`, title, text, right);
}

function pageRaiz() {
  const p = S.cur.plan, r = p.raiz, A = p.ancoras;
  const anc = A && A.resultado ? anchorRank(A.resultado) : null;
  if (anc && !(r.nao_abro_mao || "").trim()) { r.nao_abro_mao = `${anc[0].name} (${anc[0].short.toLowerCase()}) e ${anc[1].name} (${anc[1].short.toLowerCase()}).`; saveSec("raiz", 100); }
  const ancCard = card("O que eu não abro mão", [
    anc ? h("div", { class: "chips", style: "margin-bottom:10px" }, h("span", { class: "pill verde" }, "1 · " + anc[0].name), h("span", { class: "pill sol" }, "2 · " + anc[1].name)) : null,
    fieldEl(null, r, "nao_abro_mao", "raiz", { area: true, rows: 3, ph: "Valores e condições que precisam estar presentes em qualquer escolha de carreira." }),
    anc ? h("a", { href: base() + "raiz/ancoras", class: "small" }, "Ver as 8 âncoras ou refazer o teste →")
      : h("div", { class: "card sol", style: "margin:6px 0 0;padding:16px" }, h("strong", {}, "Descubra suas âncoras de carreira"), h("p", { class: "small", style: "margin:4px 0 10px" }, "32 frases, cerca de 6 minutos. O resultado preenche este campo para você."), h("a", { href: base() + "raiz/ancoras", class: "btn sm" }, "Fazer o teste"))], "", "As âncoras de carreira mostram o que pesa nas suas escolhas mesmo quando você não percebe.");
  setApp(movHead(0, "Quem eu <em class=\"mt\">sou</em>", "O terreno de onde você parte: o que já construiu, como está agora e o que não negocia."),
    h("div", { class: "grid g2" },
      card("Meu repertório", listEl(r.repertorio, "raiz", { ph: "Uma conquista, experiência ou competência" }), "", "Experiências, conquistas e competências que você já tem."),
      card("Meu momento", listEl(r.momento, "raiz", { ph: "Como as coisas estão hoje" }), "", "Incômodos, dúvidas e travas de agora. Nomear já é parte do caminho.")),
    ancCard);
}

function pageRumo() {
  const p = S.cur.plan, ru = p.rumo, eq = ru.equilibrio, defs = S.meta.equilibrio;
  const summary = h("div", {});
  const drawSum = () => {
    const avg = defs.reduce((a, e) => a + (+eq[e.key].nota || 0), 0) / defs.length;
    const low = defs.slice().sort((a, b) => eq[a.key].nota - eq[b.key].nota)[0];
    summary.innerHTML = "";
    summary.append(h("div", { class: "row", style: "align-items:flex-end;gap:16px" }, h("div", { class: "display", style: "font-size:4rem;color:var(--sol);line-height:1" }, avg.toFixed(1).replace(".", ",")), h("div", { style: "padding-bottom:8px" }, "de 10", h("br"), h("span", { class: "small", style: "color:var(--broto)" }, "equilíbrio geral"))),
      h("div", { class: "termo" }, defs.map((e) => h("div", { class: "termo-c" }, h("div", { class: "termo-t" }, h("i", { style: `height:${(+eq[e.key].nota || 0) * 10}%;background:${e.key === low.key ? "var(--sol)" : "var(--broto)"}` })), h("span", {}, e.name)))),
      h("p", { class: "small", style: "margin-top:12px;color:#e6f2ec" }, h("strong", {}, "Ponto de atenção: "), `${low.name}. ${low.hint}`));
  };
  drawSum();
  const sliders = defs.map((e) => {
    const out = h("span", { class: "num pill sol" }, String(eq[e.key].nota));
    const r = h("input", { type: "range", min: 0, max: 10, value: eq[e.key].nota, "aria-label": e.name });
    r.addEventListener("input", () => { eq[e.key].nota = +r.value; out.textContent = r.value; drawSum(); saveSec("rumo", 700); });
    return h("div", { class: "field" }, h("div", { class: "row between" }, h("label", { style: "margin:0" }, e.name), out), h("p", { class: "hint" }, e.hint), r, fieldEl(null, eq[e.key], "texto", "rumo", { area: true, rows: 2, ph: "Por quê?" }));
  });
  setApp(movHead(1, "Para onde <em class=\"mt\">vou</em>", "A direção que dá sentido aos passos. Não precisa estar pronta: ela se ajusta com o caminho."),
    card("Frase-bússola", fieldEl(null, p.compass, "frase", "compass", { area: true, rows: 2, ph: "Uma frase que guia as suas escolhas agora." }), "sol"),
    h("div", { class: "grid g2" },
      card("Visão de longo prazo", fieldEl(null, ru, "visao", "rumo", { area: true, rows: 6, ph: "Como você quer viver e trabalhar daqui a alguns anos?" })),
      card("Horizonte de 1 ano", fieldEl(null, ru, "um_ano", "rumo", { area: true, rows: 6, ph: "Onde você quer estar em 12 meses?" }))),
    h("div", { class: "grid g2" },
      card("Termômetro do equilíbrio", sliders, "", "Como está cada parte hoje, de 0 a 10. É ela que mostra o que precisa mudar."),
      h("div", {}, card(null, [h("span", { class: "over" }, "Seu equilíbrio hoje"), summary], "verde"),
        card("Lembrete para mim", fieldEl(null, p.compass, "lembrete", "compass", { area: true, rows: 3, ph: "Uma frase para reler quando bater a dúvida." }), "creme"))));
}

function pageRota() {
  const p = S.cur.plan, ro = p.rota;
  const wrap = h("div", { class: "grid g3" });
  const propBox = h("div", {});
  const drawProp = () => {
    const pr = ro.caminhos.find((c) => c.principal);
    propBox.innerHTML = "";
    propBox.append(card(pr ? `Proposta da rota: ${pr.nome || "sem nome"}` : "Proposta da rota principal", [
      h("div", { class: "grid g3" }, fieldEl("O valor que eu entrego", ro.proposta, "valor", "rota", { area: true, rows: 4, ph: "Em uma frase: o que só você entrega desse jeito." }),
        fieldEl("Para quem", ro.proposta, "para_quem", "rota", { area: true, rows: 4, ph: "Empresas, áreas, pessoas ou causas." }),
        fieldEl("Por quais canais", ro.proposta, "canais", "rota", { area: true, rows: 4, ph: "Como as oportunidades chegam até você." }))], "sol", pr ? null : "Marque um caminho como rota principal."));
  };
  const draw = () => {
    wrap.innerHTML = "";
    ro.caminhos.forEach((c, i) => {
      const ad = h("div", { class: "display", style: "font-size:2.6rem;color:var(--floresta);line-height:1" }, lensAvg(c) + "%");
      const lens = S.meta.lentes.map((l) => {
        const out = h("span", { class: "num tiny" }, String(c.lentes[l.key] ?? 5));
        const r = h("input", { type: "range", min: 0, max: 10, value: c.lentes[l.key] ?? 5, "aria-label": l.name, title: l.hint });
        r.addEventListener("input", () => { c.lentes[l.key] = +r.value; out.textContent = r.value; ad.textContent = lensAvg(c) + "%"; saveSec("rota", 700); });
        return h("div", { style: "margin-bottom:6px" }, h("div", { class: "row between small" }, h("span", { title: l.hint }, l.name), out), r);
      });
      const radio = h("input", { type: "radio", name: "principal", checked: c.principal ? true : null });
      radio.addEventListener("change", () => { ro.caminhos.forEach((x) => (x.principal = x === c)); saveSec("rota", 50); draw(); drawProp(); });
      wrap.append(h("section", { class: "card " + (c.principal ? "rota-on" : "") },
        h("div", { class: "row between" }, h("span", { class: "over", style: "margin:0" }, "Caminho " + (i + 1)), h("button", { class: "icon", "aria-label": "Remover caminho", onclick: () => { if (!confirm("Remover este caminho?")) return; ro.caminhos.splice(i, 1); saveSec("rota", 50); draw(); drawProp(); } }, "×")),
        fieldEl(null, c, "nome", "rota", { ph: "Nome do caminho" }),
        h("div", { class: "row", style: "gap:10px;margin-bottom:10px" }, ad, h("span", { class: "small muted" }, "de aderência")), ...lens,
        fieldEl("Evidências e próximos testes", c, "notas", "rota", { area: true, rows: 3 }),
        h("label", { class: "row", style: "gap:8px;font-weight:700;margin:0" }, radio, "Esta é a minha rota principal")));
    });
    if (ro.caminhos.length < 3) wrap.append(h("button", { class: "card ghost", style: "min-height:200px;justify-content:center;font-size:1rem", onclick: () => { ro.caminhos.push({ id: uid8(), nome: "", lentes: { move: 5, sei: 5, precisa: 5, paga: 5, ancoras: 5 }, notas: "", principal: !ro.caminhos.length }); saveSec("rota", 50); draw(); drawProp(); } }, "+ Novo caminho possível"));
  };
  draw(); drawProp();
  setApp(movHead(2, "Por <em class=\"mt\">onde</em>", "Até 3 caminhos possíveis, comparados pelas mesmas lentes. A aderência ajuda a conversar, não decide por você."),
    h("p", { class: "small muted", style: "margin:-6px 0 16px" }, "Lentes: " + S.meta.lentes.map((l) => `${l.name} (${l.hint.toLowerCase().replace(/\.$/, "")})`).join(" · ") + "."),
    wrap, propBox);
}

function pageRitmo() {
  const p = S.cur.plan;
  const tabs = [["metas", "Metas e passos"], ["rotina", "Hábitos e check-in"], ["vitorias", "Vitórias"]];
  let cur = S._ritmoTab || "metas";
  const body = h("div", {});
  const nav = h("nav", { class: "tabs", style: "margin-bottom:18px;border-bottom:1px solid var(--nevoa)" });
  const go = (k) => { cur = S._ritmoTab = k; nav.innerHTML = ""; tabs.forEach(([t, l]) => nav.append(h("a", { href: "javascript:void 0", class: t === k ? "on" : "", onclick: () => go(t) }, l))); body.innerHTML = ""; body.append(...({ metas: ritmoMetas, rotina: ritmoRotina, vitorias: ritmoVitorias }[k])()); };
  setApp(movHead(3, "Como eu <em class=\"mt\">avanço</em>", "Poucas metas, passos pequenos e uma rotina possível. Sem transformar acompanhamento em cobrança."), nav, body);
  go(cur);
}

function ritmoMetas() {
  const p = S.cur.plan;
  const metas = h("div", { class: "grid g3" });
  const drawM = () => {
    metas.innerHTML = "";
    p.okrs.forEach((o, i) => {
      const krs = h("div", {});
      const drawK = () => { krs.innerHTML = ""; (o.krs || []).forEach((k, j) => {
        const out = h("span", { class: "num pill sol" }, (k.progresso || 0) + "%");
        const r = h("input", { type: "range", min: 0, max: 100, step: 5, value: k.progresso || 0, "aria-label": "Progresso" });
        r.addEventListener("input", () => { k.progresso = +r.value; out.textContent = r.value + "%"; saveSec("okrs", 700); });
        const tx = h("input", { value: k.texto, placeholder: "Como vou medir" }); tx.addEventListener("input", () => { k.texto = tx.value; saveSec("okrs", 800); });
        krs.append(h("div", { class: "field", style: "border-left:4px solid var(--broto);padding-left:10px" }, h("div", { class: "row", style: "flex-wrap:nowrap" }, tx, out, h("button", { class: "icon", "aria-label": "Remover", onclick: () => { o.krs.splice(j, 1); drawK(); saveSec("okrs", 50); } }, "×")), r)); });
        krs.append(h("button", { class: "sm ghost", onclick: () => { (o.krs = o.krs || []).push({ id: uid8(), texto: "", progresso: 0 }); drawK(); } }, "+ Medida")); };
      drawK();
      metas.append(card(null, [h("div", { class: "row between" }, h("span", { class: "over", style: "margin:0" }, "Meta " + (i + 1)), h("button", { class: "icon", "aria-label": "Remover meta", onclick: () => { if (!confirm("Remover esta meta?")) return; p.okrs.splice(i, 1); drawM(); saveSec("okrs", 50); } }, "×")),
        fieldEl(null, o, "objetivo", "okrs", { ph: "O que quero alcançar neste ciclo" }), fieldEl(null, o, "descricao", "okrs", { area: true, rows: 2, ph: "Por que importa" }), krs]));
    });
    if (p.okrs.length < 3) metas.append(h("button", { class: "ghost", onclick: () => { p.okrs.push({ id: uid8(), objetivo: "", descricao: "", krs: [] }); drawM(); saveSec("okrs", 50); } }, "+ Meta (até 3)"));
  };
  drawM();

  const board = h("div", { class: "grid g3" });
  const drawB = () => {
    board.innerHTML = "";
    PSTAT.forEach((stt, si) => {
      const col = h("div", { class: "kcol" }, h("h4", {}, stt === "a fazer" ? "A fazer" : stt === "fazendo" ? "Fazendo" : "Feito"));
      passos().filter((x) => (x.data.status || "a fazer") === stt).forEach((x) => {
        const mv = async (d) => { x.data.status = PSTAT[si + d]; await api("PUT", `/api/entries/${x.id}`, { data: x.data }); if (x.data.status === "feito" && !x.data.aprendizado) passoForm(x, drawB, true); drawB(); };
        col.append(h("div", { class: "kcard" }, h("p", { style: "margin:0 0 4px;font-weight:600" }, x.data.acao || "(sem descrição)"),
          x.data.hipotese ? h("p", { class: "tiny muted", style: "margin:0" }, "Hipótese: " + x.data.hipotese) : null,
          x.data.prazo ? h("p", { class: "tiny muted", style: "margin:0" }, "Até " + fmtDate(x.data.prazo)) : null,
          x.data.aprendizado ? h("p", { class: "tiny", style: "margin:4px 0 0" }, "✦ " + x.data.aprendizado) : null,
          h("div", { class: "row", style: "gap:4px;margin-top:8px" }, si > 0 ? h("button", { class: "sm ghost", "aria-label": "Voltar etapa", onclick: () => mv(-1) }, "←") : null, si < 2 ? h("button", { class: "sm", onclick: () => mv(1) }, si === 0 ? "Começar →" : "Feito ✓") : null,
            h("button", { class: "sm ghost", onclick: () => passoForm(x, drawB) }, "Editar"))));
      });
      board.append(col);
    });
  };
  drawB();
  return [h("div", { class: "row between", style: "margin-bottom:6px" }, h("h3", { style: "margin:0" }, "Passos"), h("button", { class: "sm", onclick: () => passoForm(null, drawB) }, "+ Novo passo")),
    h("p", { class: "small muted" }, "Cada passo é um pequeno experimento: uma ação, o que você espera descobrir e o que aprendeu."), board,
    h("h3", { style: "margin-top:32px" }, "Metas do ciclo"), metas];
}

function passoForm(x, after, onlyLearn) {
  const d = x ? { ...x.data } : { acao: "", hipotese: "", prazo: "", aprendizado: "", status: "a fazer" };
  const f = (lab, k, area, type, ph) => { const i = h(area ? "textarea" : "input", { value: d[k] || "", rows: 3, type: type || null, placeholder: ph || "" }); i.addEventListener("input", () => (d[k] = i.value)); return h("div", { class: "field" }, h("label", {}, lab), i); };
  const box = h("div", {}, h("h2", {}, onlyLearn ? "Passo feito! O que você aprendeu?" : x ? "Editar passo" : "Novo passo"),
    onlyLearn ? null : f("Ação", "acao", false, null, "Ex.: comparar uma vaga com o meu currículo"),
    onlyLearn ? null : f("O que espero descobrir (opcional)", "hipotese", true, null, "Ex.: que já comprovo a maior parte dos requisitos"),
    onlyLearn ? null : f("Prazo (opcional)", "prazo", false, "date"),
    f("O que aprendi", "aprendizado", true),
    h("div", { class: "row" }, h("button", { onclick: async () => {
      if (!d.acao.trim()) return toast("Descreva a ação.", true);
      try { if (x) { const r = await api("PUT", `/api/entries/${x.id}`, { data: d }); Object.assign(x, r); } else S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "experiment", data: d })); m.close(); after(); }
      catch (e) { toast(e.message, true); } } }, "Salvar"),
      h("button", { class: "ghost", onclick: () => m.close() }, onlyLearn ? "Depois" : "Cancelar"),
      x && !onlyLearn ? h("button", { class: "danger", onclick: async () => { if (!confirm("Excluir este passo?")) return; await api("DELETE", `/api/entries/${x.id}`); S.cur.entries = S.cur.entries.filter((e) => e.id !== x.id); m.close(); after(); } }, "Excluir") : null));
  const m = modal(box);
}

function ritmoRotina() {
  const p = S.cur.plan;
  const days = lastDays(7), wd = ["D", "S", "T", "Q", "Q", "S", "S"];
  const tbl = h("table", { class: "habits" });
  const drawT = () => {
    const marks = entries("habit_mark"); tbl.innerHTML = "";
    tbl.append(h("tr", {}, h("th", {}, "Hábito"), days.map((d) => h("th", { class: "tiny muted" }, wd[new Date(d + "T12:00").getDay()], h("br"), d.slice(8))), h("th", { class: "tiny" }, "Semana")));
    p.habits.forEach((hb) => {
      const tr = h("tr", {}, h("td", {}, hb.nome || hb.texto));
      days.forEach((d) => { const on = marks.some((m) => m.data.habit_id === hb.id && m.data.date === d);
        tr.append(h("td", {}, h("button", { class: `cell ${on ? "on" : ""} ${d === todayISO() ? "today" : ""}`, "aria-label": `${hb.nome} em ${fmtDate(d)}`, "aria-pressed": on ? "true" : "false",
          onclick: async () => { const r = await api("POST", `/api/plan/${U()}/entries`, { kind: "habit_mark", data: { habit_id: hb.id, date: d } }); if (r.removed) S.cur.entries = S.cur.entries.filter((x) => x.id !== r.removed); else S.cur.entries.push(r); drawT(); } }))); });
      tr.append(h("td", { class: "num small" }, `${marks.filter((m) => m.data.habit_id === hb.id && days.includes(m.data.date)).length}/${hb.meta_semana}`));
      tbl.append(tr);
    });
  };
  p.habits.forEach((x) => { if (x.texto == null) x.texto = x.nome; });
  drawT();
  const habList = listEl(p.habits, "habits", { ph: "Novo hábito", onChange: drawT, defaults: () => ({ meta_semana: 3 }),
    extra: (it) => { it.nome = it.nome || it.texto; const n = h("input", { type: "number", min: 1, max: 7, value: it.meta_semana || 3, style: "width:64px", title: "Vezes por semana", "aria-label": "Vezes por semana" }); n.addEventListener("input", () => { it.meta_semana = +n.value || 1; saveSec("habits", 600); drawT(); }); return n; } });
  habList.addEventListener("input", () => { p.habits.forEach((x) => (x.nome = x.texto)); drawT(); });

  const ck = { data: todayISO(), energia: 3, clareza: 3, avancei: "", travou: "", proximo: "" };
  const scale = (k, lab) => { const out = h("span", { class: "pill sol num" }, "3"); const r = h("input", { type: "range", min: 1, max: 5, value: 3, "aria-label": lab }); r.addEventListener("input", () => { ck[k] = +r.value; out.textContent = r.value; }); return h("div", { class: "field" }, h("div", { class: "row between" }, h("label", { style: "margin:0" }, lab), out), r); };
  const txt = (k, lab) => { const t = h("textarea", { rows: 2 }); t.addEventListener("input", () => (ck[k] = t.value)); return h("div", { class: "field" }, h("label", {}, lab), t); };
  const cks = entries("checkin").slice().reverse();
  return [card("Hábitos da semana", [h("div", { class: "scroll-x" }, tbl), h("details", { style: "margin-top:12px" }, h("summary", { class: "small", style: "cursor:pointer;font-weight:700" }, "Editar hábitos"), habList)]),
    h("div", { class: "grid g2" },
      card("Check-in", [h("div", { class: "grid g2" }, scale("energia", "Energia (1 a 5)"), scale("clareza", "Clareza (1 a 5)")), txt("avancei", "O que avancei"), txt("travou", "O que travou"), txt("proximo", "Meu próximo passo"),
        h("button", { onclick: async (ev) => { ev.target.disabled = true; try { S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "checkin", data: { ...ck } })); toast("Check-in registrado"); S._ritmoTab = "rotina"; route(); } catch (e) { toast(e.message, true); ev.target.disabled = false; } } }, "Registrar check-in")], "sol"),
      card("Últimos check-ins", cks.length ? [sparkline(cks.slice(0, 20).reverse()), ...cks.slice(0, 5).map((c) => h("p", { class: "small", style: "margin:10px 0 0" }, h("strong", {}, fmtDate(c.data.data || c.created_at) + ": "), c.data.avancei || c.data.proximo || "", " ", h("span", { class: "tiny muted" }, `(energia ${c.data.energia}, clareza ${c.data.clareza})`)))] : h("p", { class: "muted" }, "Seus check-ins aparecem aqui.")))];
}

function ritmoVitorias() {
  const w = { tipo: "vitoria", texto: "", data: todayISO() };
  const sel = h("select", {}, h("option", { value: "vitoria" }, "Vitória"), h("option", { value: "aprendizado" }, "Aprendizado")); sel.addEventListener("change", () => (w.tipo = sel.value));
  const tx = h("textarea", { rows: 2, placeholder: "Uma conquista, uma conversa boa, algo que você entendeu sobre si." }); tx.addEventListener("input", () => (w.texto = tx.value));
  const wins = entries("win").slice().reverse();
  const refs = entries("library").slice().reverse();
  const ref = { titulo: "", link: "", tipo: "referência", status: "guardado", nota: "" };
  const rt = h("input", { placeholder: "Livro, artigo, vaga, curso..." }); rt.addEventListener("input", () => (ref.titulo = rt.value));
  const rl = h("input", { placeholder: "Link (opcional)", type: "url" }); rl.addEventListener("input", () => (ref.link = rl.value));
  return [h("div", { class: "grid g2" },
    card("Vitórias e aprendizados", [h("div", { class: "row", style: "flex-wrap:nowrap" }, sel, h("button", { onclick: async () => { if (!w.texto.trim()) return toast("Escreva o registro.", true); S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "win", data: { ...w } })); S._ritmoTab = "vitorias"; route(); } }, "Registrar")), h("div", { style: "margin:8px 0 18px" }, tx),
      wins.length ? h("div", { class: "timeline" }, wins.map((e) => h("div", { class: "it " + (e.data.tipo === "vitoria" ? "win" : "") }, h("div", { class: "row between" }, h("span", { class: "tiny muted" }, fmtDate(e.data.data || e.created_at)),
        h("button", { class: "icon", "aria-label": "Excluir", onclick: async () => { if (!confirm("Excluir?")) return; await api("DELETE", `/api/entries/${e.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== e.id); S._ritmoTab = "vitorias"; route(); } }, "×")), h("p", { style: "margin:2px 0 0" }, e.data.texto)))) : h("p", { class: "muted" }, "Nenhum registro ainda.")]),
    card("Referências", [h("div", { class: "grid g2" }, rt, rl), h("div", { style: "margin:8px 0 14px" }, h("button", { class: "sm", onclick: async () => { if (!ref.titulo.trim()) return toast("Informe o título.", true); S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "library", data: { ...ref } })); S._ritmoTab = "vitorias"; route(); } }, "Guardar")),
      refs.length ? h("ul", { class: "elist" }, refs.map((e) => h("li", {}, h("span", { class: "dot" }), h("div", { class: "t" }, /^https?:\/\//.test(e.data.link || "") ? h("a", { href: e.data.link, target: "_blank", rel: "noopener" }, e.data.titulo) : e.data.titulo),
        h("button", { class: "icon", "aria-label": "Excluir", onclick: async () => { await api("DELETE", `/api/entries/${e.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== e.id); S._ritmoTab = "vitorias"; route(); } }, "×")))) : h("p", { class: "muted small" }, "O que você quer ler, rever ou guardar.")], "creme"))];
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
      h("div", { class: "row between" }, h("div", { class: "row" }, h("span", { class: "pill verde" }, "Sessão " + (d.numero || "")), mentor && d.etapa ? h("span", { class: "pill sol" }, `${d.etapa} · ${stageName(d.etapa)}`) : null, d.data ? h("span", { class: "tiny muted" }, fmtDate(d.data)) : null),
        mentor ? h("div", { class: "row" }, h("button", { class: "sm ghost", onclick: () => sessionForm(s) }, "Editar"), h("button", { class: "sm danger", onclick: async () => { if (!confirm("Excluir esta sessão?")) return; await api("DELETE", `/api/entries/${s.id}`); S.cur.entries = S.cur.entries.filter((x) => x.id !== s.id); route(); } }, "Excluir")) : null),
      h("h2", { style: "margin-top:10px" }, d.titulo || ""),
      d.foco ? h("p", { style: "white-space:pre-line" }, h("strong", {}, "Foco: "), d.foco) : null,
      d.notas ? h("p", { style: "white-space:pre-line" }, h("strong", {}, "Registro: "), d.notas) : null,
      d.combinados ? h("p", { style: "white-space:pre-line" }, h("strong", {}, "Combinados: "), d.combinados) : null,
      d.avaliacao != null && d.avaliacao !== "" ? h("p", { class: "small" }, h("strong", {}, "Avaliação da sessão: "), d.avaliacao + "/10") : null,
      mentor && d.privado ? h("div", { class: "card creme", style: "padding:12px 14px;margin:8px 0 0;white-space:pre-line" }, h("strong", { class: "small" }, "🔒 Nota privada do mentor (o mentorado não vê): "), h("span", { class: "small" }, d.privado)) : null,
      h("div", { class: "field", style: "margin-top:10px" }, h("label", {}, mentor ? "Reflexão do mentorado" : "Minha reflexão"), note)]));
  });
  if (!list.length) box.append(h("p", { class: "muted" }, mentor ? "Nenhuma sessão registrada ainda." : "Seu mentor registra aqui cada encontro. Você pode deixar a sua reflexão em cada um."));
  let stageBox = null;
  if (mentor) {
    const pr = S.cur.plan.program;
    const et = h("select", { style: "width:auto" }, S.meta.stages.map((st) => h("option", { value: st.key, selected: st.key === pr.etapa ? true : null }, `${st.key} · ${st.name}`)));
    et.addEventListener("change", () => { pr.etapa = et.value; saveSec("program", 50); });
    stageBox = card(null, h("div", { class: "row between" }, h("div", {}, h("strong", {}, "Trilha ROCKET (visível só para mentores)"), h("p", { class: "small muted", style: "margin:0" }, "Em que etapa da condução esta pessoa está.")), et), "creme");
  }
  setApp(secHead("Sessões · Mentoria", "Registro das <em class=\"mt\">sessões</em>", "O que foi conversado, o foco de cada encontro e os combinados.", mentor ? h("button", { onclick: () => sessionForm(null) }, "+ Registrar sessão") : null), stageBox, box);
}

function sessionForm(s) {
  const d = s ? { ...s.data } : { numero: entries("session").length + 1, etapa: S.cur.plan.program.etapa, titulo: "", data: todayISO(), foco: "", notas: "", combinados: "", avaliacao: "", mentee_note: "" };
  const f = (lab, key, type, area) => { const i = h(area ? "textarea" : "input", { type: type || null, value: d[key] == null ? "" : d[key], rows: 3 }); i.addEventListener("input", () => (d[key] = type === "number" ? (i.value === "" ? null : +i.value) : i.value)); return h("div", { class: "field" }, h("label", {}, lab), i); };
  const et = h("select", {}, S.meta.stages.map((st) => h("option", { value: st.key, selected: st.key === d.etapa ? true : null }, `${st.key} · ${st.name}`)));
  et.addEventListener("change", () => (d.etapa = et.value));
  const box = h("div", {}, h("h2", {}, s ? "Editar sessão" : "Registrar sessão"),
    h("div", { class: "grid g3" }, f("Número", "numero", "number"), h("div", { class: "field" }, h("label", {}, "Etapa"), et), f("Data", "data", "date")),
    f("Título", "titulo"), f("Foco", "foco", null, true), f("Registro da conversa", "notas", null, true), f("Combinados", "combinados", null, true), f("Avaliação da sessão (0 a 10)", "avaliacao", "number"), f("🔒 Nota privada do mentor (o mentorado não vê)", "privado", null, true),
    h("div", { class: "row" }, h("button", { onclick: async () => {
      try {
        if (s) { const r = await api("PUT", `/api/entries/${s.id}`, { data: d }); Object.assign(s, r); }
        else S.cur.entries.push(await api("POST", `/api/plan/${U()}/entries`, { kind: "session", data: d }));
        m.close(); route();
      } catch (e) { toast(e.message, true); }
    } }, "Salvar"), h("button", { class: "ghost", onclick: () => m.close() }, "Cancelar")));
  const m = modal(box);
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

/* ─── Âncoras de carreira (Schein) ─── */
const fmtScore = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
function anchorRank(res) { return S.meta.anchors.map((a) => ({ ...a, v: res[a.key] || 0 })).sort((a, b) => b.v - a.v); }

function pageAncoras(forceTest) {
  const A = S.cur.plan.ancoras;
  if (!forceTest && A && A.resultado) return ancorasResultado(A);
  const items = S.meta.anchor_items, scale = S.meta.anchor_scale;
  const ans = {}; let page = 0; const PER = 8, pages = Math.ceil(items.length / PER);
  const wrap = h("div", {});
  const prog = h("div", { class: "bar sol", style: "margin:6px 0 18px" }, h("i", { style: "width:0%" }));
  const count = h("span", { class: "small muted num" });
  const upd = () => { const n = Object.keys(ans).length; prog.firstChild.style.width = Math.round((n / items.length) * 100) + "%"; count.textContent = `${n} de ${items.length} respondidas`; };
  const drawPage = () => {
    wrap.innerHTML = "";
    items.slice(page * PER, page * PER + PER).forEach((it) => {
      const row = h("div", { class: "lk" });
      const btns = h("div", { class: "lk-scale", role: "radiogroup", "aria-label": it.t });
      scale.forEach((lab, j) => {
        const v = j + 1;
        const b = h("button", { class: "lk-b" + (ans[it.i] === v ? " on" : ""), role: "radio", "aria-checked": ans[it.i] === v ? "true" : "false", title: lab, "aria-label": `${v}: ${lab}`,
          onclick: () => { ans[it.i] = v; $$(".lk-b", btns).forEach((x, xi) => { x.classList.toggle("on", xi === j); x.setAttribute("aria-checked", xi === j ? "true" : "false"); }); upd(); } }, String(v));
        btns.append(b);
      });
      row.append(h("p", { class: "lk-t" }, h("span", { class: "num muted" }, String(it.i + 1).padStart(2, "0") + "  "), it.t), btns);
      wrap.append(row);
    });
    const pageItems = items.slice(page * PER, page * PER + PER);
    const next = h("button", { onclick: () => {
      const miss = pageItems.filter((it) => !ans[it.i]);
      if (miss.length) return toast(`Falta responder ${miss.length} frase(s) desta página.`, true);
      if (page < pages - 1) { page++; drawPage(); window.scrollTo(0, 0); } else drawDestaques();
    } }, page < pages - 1 ? "Próximas frases →" : "Continuar →");
    wrap.append(h("div", { class: "row between", style: "margin-top:18px" }, page > 0 ? h("button", { class: "ghost", onclick: () => { page--; drawPage(); } }, "← Voltar") : h("span", {}), h("span", { class: "small muted" }, `Página ${page + 1} de ${pages}`), next));
  };
  const drawDestaques = () => {
    wrap.innerHTML = "";
    let pool = items.filter((it) => ans[it.i] === 6);
    if (pool.length < 3) pool = items.filter((it) => ans[it.i] >= 5);
    if (pool.length < 3) pool = items.filter((it) => ans[it.i] >= 4);
    if (pool.length < 3) pool = items.slice().sort((a, b) => ans[b.i] - ans[a.i]).slice(0, 8);
    const sel = new Set();
    wrap.append(h("h2", {}, "Agora, escolha as 3 que mais são você"), h("p", { class: "muted" }, "Entre as frases que você marcou mais alto, quais três descrevem você com mais força? Elas ganham peso extra no resultado."),
      h("div", {}, pool.map((it) => { const c = h("input", { type: "checkbox" }); c.addEventListener("change", () => { if (c.checked) { if (sel.size >= 3) { c.checked = false; return toast("Escolha no máximo 3.", true); } sel.add(it.i); } else sel.delete(it.i); }); return h("label", { class: "row lk-pick", style: "flex-wrap:nowrap;gap:10px;font-weight:500" }, c, it.t); })),
      h("div", { class: "row", style: "margin-top:18px" }, h("button", { class: "ghost", onclick: () => { page = pages - 1; drawPage(); } }, "← Voltar"),
        h("button", { class: "sol", onclick: async (ev) => {
          if (sel.size < 3 && pool.length >= 3) return toast("Escolha 3 frases.", true);
          ev.target.disabled = true;
          try { const prevA = S.cur.plan.ancoras && S.cur.plan.ancoras.resultado ? anchorRank(S.cur.plan.ancoras.resultado) : null; const prevAuto = prevA ? `${prevA[0].name} (${prevA[0].short.toLowerCase()}) e ${prevA[1].name} (${prevA[1].short.toLowerCase()}).` : null; S.cur.plan.ancoras = await api("POST", `/api/plan/${U()}/ancoras`, { respostas: ans, destaques: [...sel] }); S.cur.stats.anchor = anchorRank(S.cur.plan.ancoras.resultado)[0].name; if (!prevAuto || S.cur.plan.raiz.nao_abro_mao === prevAuto) S.cur.plan.raiz.nao_abro_mao = ""; toast("Resultado pronto"); pageAncoras(); }
          catch (e) { toast(e.message, true); ev.target.disabled = false; }
        } }, "Ver minhas âncoras")));
  };
  upd(); drawPage();
  setApp(h("a", { href: base() + "raiz", class: "btn ghost sm", style: "margin-bottom:12px" }, "← Voltar para a Raiz"), secHead("Raiz · Âncoras de carreira", "O que você <em class=\"mt\">não abre mão</em>", "Baseado nas 8 âncoras de carreira de Edgar Schein. São 32 frases, cerca de 6 minutos. Responda pelo que é verdade para você hoje, não pelo que gostaria que fosse."),
    card(null, [h("div", { class: "row between" }, h("strong", {}, "Quanto cada frase tem a ver com você?"), count), prog,
      h("p", { class: "tiny muted" }, scale.map((s, j) => `${j + 1} ${s}`).join(" · ")), wrap]),
    A && A.resultado ? h("button", { class: "ghost sm", onclick: () => pageAncoras() }, "Cancelar e voltar ao resultado") : null);
}

function ancorasResultado(A) {
  const rank = anchorRank(A.resultado), max = Math.max(9, ...rank.map((r) => r.v));
  const top = rank.slice(0, 2), low = rank[rank.length - 1];
  const bars = rank.map((r, i) => h("div", { style: "margin-bottom:10px" }, h("div", { class: "row between small" }, h("span", {}, h("strong", {}, r.name), " · ", h("span", { class: "muted" }, r.short)), h("span", { class: "num" }, fmtScore(r.v))),
    h("div", { class: "bar" + (i < 2 ? " sol" : "") }, h("i", { style: `width:${Math.round((r.v / max) * 100)}%` }))));
  const topCard = (a, cls, lab) => card(null, [h("span", { class: "over" }, lab), h("h2", {}, a.name), h("p", {}, a.desc), h("p", { class: "small" }, h("strong", {}, "O que buscar: "), a.busca), h("p", { class: "small" }, h("strong", {}, "Atenção: "), a.atencao)], cls);
  const hist = (A.historico || []);
  const refl = fieldEl("O que esse resultado diz sobre o meu momento?", A, "reflexao", "ancoras", { area: true, rows: 3, ph: "Concorda? Alguma surpresa? Como isso conversa com as suas escolhas de carreira?" });
  setApp(h("a", { href: base() + "raiz", class: "btn ghost sm", style: "margin-bottom:12px" }, "← Voltar para a Raiz"), secHead("Raiz · Âncoras de carreira", "Suas <em class=\"mt\">âncoras</em>", `Resultado de ${fmtDate(A.concluido_em)}. As âncoras são valores e motivações que tendem a ficar estáveis: quando uma escolha de carreira contraria a sua âncora principal, o incômodo aparece.`,
      h("button", { class: "ghost", onclick: () => { if (confirm("Refazer o teste? O resultado atual fica guardado no histórico.")) pageAncoras(true); } }, "Refazer o teste")),
    h("div", { class: "grid g2" }, topCard(top[0], "verde", "Âncora principal"), topCard(top[1], "sol", "Segunda âncora")),
    h("div", { class: "grid g2" }, card("As 8 âncoras", [...bars, h("p", { class: "tiny muted", style: "margin-top:8px" }, "Média de 1 a 6 por âncora, com peso extra para as 3 frases destacadas.")]),
      h("div", {}, card("Menos presente agora", [h("p", {}, h("strong", {}, low.name), ": ", low.short.toLowerCase() + "."), h("p", { class: "small muted" }, "Não é defeito: só mostra o que pesa menos nas suas escolhas hoje.")], "creme"),
        card("Minha leitura", refl),
        hist.length > 1 ? card("Histórico", h("table", { class: "t" }, h("tr", {}, h("th", {}, "Data"), h("th", {}, "Principal"), h("th", {}, "Segunda")),
          hist.slice().reverse().map((x) => { const r = anchorRank(x.resultado); return h("tr", {}, h("td", { class: "small" }, fmtDate(x.data)), h("td", {}, r[0].name), h("td", { class: "small" }, r[1].name)); }))) : null)));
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
        isMentor() && !self ? importCard(u) : null,
        self ? passwordCard() : null)));
}

function importCard(u) {
  const f = h("input", { type: "file", accept: ".json,application/json" });
  return card("Importar jornada", [h("p", { class: "small" }, "Substitui toda a jornada desta pessoa pelo conteúdo de um arquivo exportado em Meu livro → Exportar dados. Use para trazer uma jornada registrada em outro lugar."), f,
    h("button", { class: "sm danger", style: "margin-top:10px", onclick: async () => {
      const file = f.files[0]; if (!file) return toast("Escolha o arquivo .json.", true);
      let data; try { data = JSON.parse(await file.text()); } catch (e) { return toast("Arquivo inválido.", true); }
      if (!data.plano) return toast("Este arquivo não parece uma exportação da plataforma.", true);
      if (!confirm(`Substituir TODA a jornada de ${u.name} pelo arquivo ${file.name}? O que está registrado hoje será apagado.`)) return;
      try { const r = await api("POST", `/api/people/${u.id}/import`, { plano: data.plano, registros: data.registros || [] }); toast(`Jornada importada (${r.registros} registros)`); await loadPlan(U()); route(); }
      catch (e) { toast(e.message, true); }
    } }, "Importar e substituir")]);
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
  const showMentor = S.me.is_master && mentors.length > 1;
  let filtro = "todos";
  const tbody = h("tbody", {});
  const draw = () => {
    tbody.innerHTML = "";
    mentees.filter((p) => filtro === "todos" || p.status === filtro).forEach((p) => {
      const mentor = mentors.find((m) => m.id === p.mentor_id);
      tbody.append(h("tr", {},
        h("td", {}, h("a", { href: `#/m/${p.id}/inicio` }, h("strong", {}, p.name)), h("div", { class: "tiny muted" }, p.email), p.archetype ? h("div", { class: "tiny" }, "Perfil: " + p.archetype) : null, p.anchor ? h("div", { class: "tiny" }, "Âncora: " + p.anchor) : null),
        h("td", {}, h("span", { class: "pill " + (p.status === "alumni" ? "broto" : "sol") }, p.status === "alumni" ? "Alumni" : "Em programa"), !p.active ? h("div", { class: "tiny", style: "color:var(--perigo)" }, "Desativado") : null, p.pending_invite ? h("div", { class: "tiny muted" }, "Convite pendente") : null),
        h("td", { class: "small", style: "min-width:150px", title: p.stage ? `ROCKET: ${p.stage} · ${stageName(p.stage)}` : "" }, p.rota ? h("strong", {}, p.rota) : h("span", { class: "muted" }, "sem rota"), p.rota_aderencia != null ? h("div", { class: "tiny muted" }, `aderência ${p.rota_aderencia}%`) : null),
        h("td", { class: "num small" }, p.equilibrio == null ? "-" : String(p.equilibrio).replace(".", ",")),
        h("td", { class: "num" }, p.okr_progress == null ? "-" : p.okr_progress + "%", h("div", { class: "bar", style: "width:80px;margin-top:4px" }, h("i", { style: `width:${p.okr_progress || 0}%` }))),
        h("td", { class: "num" }, `${p.steps_done}/${p.steps_total}`),
        h("td", { class: "small" }, p.last_checkin ? fmtDate(p.last_checkin) : h("span", { class: "muted" }, "nunca"), p.stage ? h("div", { class: "tiny muted" }, `ROCKET ${p.stage}`) : null),
        showMentor ? h("td", { class: "small" }, mentor ? first(mentor.name) : "-") : null,
        h("td", {}, h("div", { class: "row", style: "gap:4px;flex-wrap:nowrap" },
          h("a", { class: "btn sm", href: `#/m/${p.id}/inicio` }, "Abrir"),
          h("button", { class: "sm ghost", onclick: () => editPerson(p, mentors) }, "Editar"),
          h("button", { class: "sm ghost", title: "Gerar novo link de acesso", onclick: async () => { const r = await api("POST", `/api/people/${p.id}/invite`); inviteResult(p.name, r); } }, "Convite")))));
    });
    if (!tbody.children.length) tbody.append(h("tr", {}, h("td", { colspan: 9, class: "muted" }, "Ninguém por aqui ainda.")));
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
      h("div", { class: "scroll-x" }, h("table", { class: "t" }, h("thead", {}, h("tr", {}, ["Pessoa", "Status", "Rota", "Equilíbrio", "Metas", "Passos", "Check-in"].map((x) => h("th", {}, x)), showMentor ? h("th", {}, "Mentor") : null, h("th", {}, ""))), tbody))]),
    mentorList);
}

function inviteResult(name, r) {
  modal(h("div", {}, h("h2", {}, "Link de acesso"), h("p", {}, r.email_sent ? `Enviamos o convite por e-mail para ${name}. Se preferir, mande também este link pelo WhatsApp:` : `O envio por e-mail não está ligado. Copie o link e mande para ${name} pelo WhatsApp ou e-mail:`),
    copyBox(r.link), h("p", { class: "tiny muted", style: "margin-top:10px" }, "O link leva à criação da senha e só funciona uma vez.")));
}

function newPerson(role, mentors) {
  const d = { name: "", email: "", role, mentor_id: S.me.id, status: "ativo", send_invite: true };
  const i = (lab, k, type) => { const x = h("input", { type: type || "text" }); x.addEventListener("input", () => (d[k] = x.value)); return h("div", { class: "field" }, h("label", {}, lab), x); };
  const extra = [];
  if (role === "mentorado") {
    if (S.me.is_master) { const s = h("select", {}, mentors.map((m) => h("option", { value: m.id, selected: m.id === S.me.id ? true : null }, m.name))); s.addEventListener("change", () => (d.mentor_id = +s.value)); extra.push(h("div", { class: "field" }, h("label", {}, "Mentor"), s)); }
    const st = h("select", {}, h("option", { value: "ativo" }, "Em programa"), h("option", { value: "alumni" }, "Alumni (programa concluído)")); st.addEventListener("change", () => (d.status = st.value));
    extra.push(h("div", { class: "field" }, h("label", {}, "Situação"), st));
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
    h("div", { class: "row", style: "margin-top:14px" }, h("button", { onclick: async () => { try { await api("PUT", `/api/people/${p.id}`, d); m.close(); toast("Salvo"); route(); } catch (e) { toast(e.message, true); } } }, "Salvar"), h("button", { class: "ghost", onclick: () => m.close() }, "Cancelar"),
      h("button", { class: "danger", style: "margin-left:auto", onclick: async () => { if (!confirm(`Excluir ${p.name} e TODA a jornada registrada? Não dá para desfazer. Se a ideia é só encerrar o programa, escolha Alumni.`)) return; await api("DELETE", `/api/people/${p.id}`); m.close(); toast("Excluído"); route(); } }, "Excluir pessoa")));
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
  setApp(secHead("Método", "Trilha <em class=\"mt\">ROCKET</em>", "Seu roteiro de condução: aparece no registro das sessões e no painel do mentor, não para o mentorado. Ajuste nomes e descrições ao seu jeito de conduzir.",
    h("div", { class: "row" }, h("button", { class: "ghost", onclick: () => { st.push({ key: "", name: "", desc: "" }); draw(); } }, "+ Etapa"),
      h("button", { onclick: async () => { try { const r = await api("PUT", "/api/method", { stages: st }); S.meta.stages = r.stages; toast("Método salvo"); } catch (e) { toast(e.message, true); } } }, "Salvar"))),
    h("div", { class: "grid g2" }, box, h("div", {},
      card("Mapa Onã: de onde vem cada parte", h("ul", { class: "elist" }, [
        ["Raiz · quem eu sou", "Repertório e momento, com as âncoras de carreira de Edgar Schein."],
        ["Rumo · para onde vou", "Visão e o termômetro do equilíbrio: sentido, fluxo e liberdade (Roman Krznaric, The School of Life) mais vida."],
        ["Rota · por onde", "Eus possíveis (Krznaric) avaliados pelas lentes do Ikigai e pelas âncoras; o essencial do Lean Growth Canvas na proposta."],
        ["Ritmo · como eu avanço", "Metas com medidas (OKR), passos como experimentos (Lean), hábitos e check-ins."],
        ["Perfil Ungari", "Teste proprietário, mantido separado: arquétipo, MBTI, Eneagrama, DISC e vínculos."],
        ["Trilha ROCKET", "Roteiro de condução das sessões, visível só para mentores."],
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

const MENTEE_PAGES = { inicio: pageInicio, raiz: (sub) => (sub === "ancoras" ? pageAncoras() : pageRaiz()), rumo: pageRumo, rota: pageRota, ritmo: pageRitmo, sessoes: pageSessoes, perfil: pagePerfil, livro: pageLivro, conta: pageContaMentee };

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
        shell("mentor"); subbar(p1, sec); return MENTEE_PAGES[sec](parts[3]);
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
    return MENTEE_PAGES[sec](p1);
  } catch (e) {
    console.error(e);
    if (S.me) setApp(card("Algo deu errado", [h("p", {}, e.message), h("a", { class: "btn", href: "#/" }, "Voltar ao início")]));
  }
}

$("#logoutBtn").addEventListener("click", async () => { await api("POST", "/api/logout").catch(() => {}); S.me = null; S.cur = null; location.hash = "#/login"; });
window.addEventListener("hashchange", route);
route();
