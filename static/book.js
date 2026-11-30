/* Onã · Meu livro: transforma a jornada registrada em um e-book (PDF pela impressão ou HTML offline). */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const para = (t) => String(t || "").split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join("");
  const ul = (arr, f) => (arr && arr.length ? `<ul>${arr.map((x) => `<li>${f ? f(x) : esc(x.texto || x)}</li>`).join("")}</ul>` : "");
  const fd = (s) => { if (!s) return ""; const d = new Date(s.length === 10 ? s + "T12:00:00" : s + "Z"); return isNaN(d) ? s : d.toLocaleDateString("pt-BR"); };
  const bar = (pct) => `<div class="bar" style="margin:4px 0 10px"><i style="width:${pct}%"></i></div>`;

  function art() {
    let dots = "";
    for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) dots += `<circle cx="${430 + c * 34}" cy="${90 + r * 34}" r="9" fill="${r < 2 ? "#F7D96E" : "#ffffff"}" opacity="${r < 2 ? 1 : 0.8}"/>`;
    return `<svg viewBox="0 0 800 500" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <rect x="250" y="0" width="140" height="500" fill="#2D7A5A"/><rect x="190" y="330" width="220" height="90" fill="#F7D96E"/>
      ${dots}<rect x="600" y="340" width="110" height="110" fill="none" stroke="#F7D96E" stroke-width="5"/><rect x="628" y="368" width="54" height="54" fill="none" stroke="#F7D96E" stroke-width="5"/>
      <line x1="0" y1="470" x2="800" y2="470" stroke="#A8D5BE" opacity=".5"/></svg>`;
  }

  function build(cur, meta, opts) {
    opts = opts || {};
    const p = cur.plan, u = cur.user, E = (k) => cur.entries.filter((e) => e.kind === k);
    const nome = p.profile.apelido || u.name.split(" ")[0];
    const titulo = p.book.titulo || `Jornada de ${nome}`;
    const logo = opts.logo || "/static/img/ona-logo-amarelo.png";
    const stage = (k) => (meta.stages.find((s) => s.key === k) || {}).name || k || "";
    const chapters = [];
    const add = (t, html) => { if (html && html.replace(/<[^>]+>/g, "").trim()) chapters.push({ t, html }); };

    const sc = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
    const txt = (t) => para(t);

    // 01 RAIZ
    const an = p.ancoras;
    let ancH = "";
    if (an && an.resultado && meta.anchors) {
      const rk = meta.anchors.map((a) => ({ ...a, v: an.resultado[a.key] || 0 })).sort((a, b) => b.v - a.v);
      ancH = `<h3>Minhas âncoras de carreira</h3>${rk.slice(0, 2).map((a, i) => `<div class="avoid" style="margin-bottom:12px"><span class="pill ${i ? "sol" : "verde"}">${i ? "Segunda" : "Principal"}</span> <strong>${esc(a.name)}</strong><p style="margin-top:4px">${esc(a.desc)}</p></div>`).join("")}
        ${an.reflexao ? `<blockquote>${esc(an.reflexao)}</blockquote>` : ""}`;
    }
    const r = p.raiz || {};
    add("Raiz · quem eu sou", (p.profile.sobre ? `<blockquote>${esc(p.profile.sobre)}</blockquote>` : "") +
      ((r.repertorio || []).length ? `<h3>Meu repertório</h3>${ul(r.repertorio)}` : "") +
      ((r.momento || []).length ? `<h3>Meu momento</h3>${ul(r.momento)}` : "") +
      (r.nao_abro_mao ? `<h3>O que eu não abro mão</h3>${txt(r.nao_abro_mao)}` : "") + ancH);

    // 02 RUMO
    const ru = p.rumo || { equilibrio: {} };
    const eqDefs = meta.equilibrio || [];
    const eqH = eqDefs.map((e) => { const v = ru.equilibrio[e.key] || {}; return `<div class="avoid"><span><strong>${esc(e.name)}</strong> · ${v.nota ?? "-"}/10</span>${bar((v.nota || 0) * 10)}${v.texto ? `<p class="muted small">${esc(v.texto)}</p>` : ""}</div>`; }).join("");
    add("Rumo · para onde vou", (p.compass.frase ? `<blockquote>${esc(p.compass.frase)}</blockquote>` : "") +
      (ru.visao ? `<h3>Visão de longo prazo</h3>${txt(ru.visao)}` : "") + (ru.um_ano ? `<h3>Horizonte de 1 ano</h3>${txt(ru.um_ano)}` : "") +
      (eqDefs.length ? `<h3>Termômetro do equilíbrio</h3>${eqH}` : ""));

    // 03 ROTA
    const ro = p.rota || { caminhos: [], proposta: {} };
    const lens = meta.lentes || [];
    const adr = (c) => Math.round(lens.reduce((a, l) => a + (+(c.lentes || {})[l.key] || 0), 0) / (lens.length || 1) * 10);
    const pr = ro.caminhos.find((c) => c.principal);
    add("Rota · por onde", ro.caminhos.filter((c) => c.nome).map((c) => `<div class="avoid" style="margin-bottom:16px"><h3>${esc(c.nome)} ${c.principal ? '<span class="pill sol">rota principal</span>' : ""} <span class="pill">aderência ${adr(c)}%</span></h3>
        <p class="small muted">${lens.map((l) => `${esc(l.name)} ${(c.lentes || {})[l.key] ?? "-"}`).join(" · ")}</p>${c.notas ? `<p>${esc(c.notas)}</p>` : ""}</div>`).join("") +
      ((ro.proposta.valor || ro.proposta.para_quem || ro.proposta.canais) ? `<h3>Proposta${pr ? " da rota " + esc(pr.nome) : ""}</h3>
        ${ro.proposta.valor ? `<blockquote>${esc(ro.proposta.valor)}</blockquote>` : ""}${ro.proposta.para_quem ? `<p><strong>Para quem:</strong> ${esc(ro.proposta.para_quem)}</p>` : ""}${ro.proposta.canais ? `<p><strong>Canais:</strong> ${esc(ro.proposta.canais)}</p>` : ""}` : ""));

    // 04 RITMO
    const okr = (p.okrs || []).map((o) => `<div class="avoid" style="margin-bottom:14px"><h3>${esc(o.objetivo)}</h3>${o.descricao ? `<p class="muted">${esc(o.descricao)}</p>` : ""}${(o.krs || []).map((k) => `<div><span>${esc(k.texto)} · ${k.progresso || 0}%</span>${bar(k.progresso || 0)}</div>`).join("")}</div>`).join("");
    const ps = E("experiment");
    const feitos = ps.filter((x) => x.data.status === "feito"), abertos = ps.filter((x) => x.data.status !== "feito");
    const ck = E("checkin"), marks = E("habit_mark");
    const avg = (k) => (ck.length ? (ck.reduce((a, c) => a + (+c.data[k] || 0), 0) / ck.length).toFixed(1).replace(".", ",") : "-");
    const wins = E("win");
    add("Ritmo · como eu avanço", (okr ? `<h3 style="font-size:1.3rem">Metas do ciclo</h3>${okr}` : "") +
      (feitos.length ? `<h3>Passos dados</h3>${ul(feitos, (x) => `<strong>${esc(x.data.acao)}</strong>${x.data.aprendizado ? `<br><span class="small">Aprendi: ${esc(x.data.aprendizado)}</span>` : ""}`)}` : "") +
      (abertos.length ? `<h3>Próximos passos</h3>${ul(abertos, (x) => `${esc(x.data.acao)}${x.data.prazo ? ` <span class="muted">(até ${fd(x.data.prazo)})</span>` : ""}`)}` : "") +
      (p.habits.length ? `<h3>Hábitos</h3>${ul(p.habits, (hb) => `${esc(hb.nome || hb.texto)}: ${marks.filter((m) => m.data.habit_id === hb.id).length} marcações`)}` : "") +
      (ck.length ? `<p>${ck.length} check-ins, com energia média de ${avg("energia")} e clareza média de ${avg("clareza")} (escala de 1 a 5).</p>` : "") +
      (wins.length ? `<h3>Vitórias e aprendizados</h3>${wins.map((w) => `<p class="avoid"><span class="pill ${w.data.tipo === "vitoria" ? "sol" : ""}">${w.data.tipo === "vitoria" ? "Vitória" : "Aprendizado"}</span> ${esc(w.data.texto)}</p>`).join("")}` : "") +
      (E("library").length ? `<h3>Referências</h3>${ul(E("library"), (b) => esc(b.data.titulo))}` : ""));

    // Perfil Ungari (separado)
    const pf = p.perfil;
    if (pf && pf.archetype && pf.archetype.name) {
      add("Perfil Ungari", `<h3 style="font-size:1.6rem">${esc(pf.archetype.emoji || "")} ${esc(pf.archetype.name)}</h3><p class="muted">${esc([pf.archetype.title, pf.archetype.subtitle].filter(Boolean).join(" · "))}</p>
        <p>${pf.mbti ? `<span class="pill sol">MBTI ${esc(pf.mbti)}</span> ` : ""}${pf.enneagram ? `<span class="pill sol">Eneagrama ${esc(pf.enneagram)}</span> ` : ""}${pf.bond ? `<span class="pill sol">Vínculo ${esc(pf.bond)}</span>` : ""}</p>
        ${pf.strengths && pf.strengths.length ? `<h3>Pontos fortes</h3>${ul(pf.strengths)}` : ""}${pf.challenges && pf.challenges.length ? `<h3>Desafios</h3>${ul(pf.challenges)}` : ""}
        ${pf.career_paths && pf.career_paths.length ? `<h3>Caminhos de carreira</h3>${ul(pf.career_paths)}` : ""}${pf.report ? `<h3>Leitura</h3>${para(pf.report)}` : ""}`);
    }

    // Anexo: sessões
    const ses = E("session").slice().sort((a, b) => (a.data.numero || 0) - (b.data.numero || 0));
    add("Anexo · sessões de mentoria", ses.map((s) => { const d = s.data; return `<div class="avoid" style="margin-bottom:20px"><span class="pill verde">Sessão ${esc(d.numero)}</span> ${d.data ? `<span class="muted small">${fd(d.data)}</span>` : ""}<h3 style="margin-top:8px">${esc(d.titulo)}</h3>${d.foco ? `<p><strong>Foco:</strong> ${esc(d.foco)}</p>` : ""}${d.notas ? `<p style="white-space:pre-line"><strong>Registro:</strong> ${esc(d.notas)}</p>` : ""}${d.combinados ? `<p><strong>Combinados:</strong> ${esc(d.combinados)}</p>` : ""}${d.mentee_note ? `<blockquote>${esc(d.mentee_note)}</blockquote>` : ""}</div>`; }).join(""));

    const periodo = [p.program.inicio && fd(p.program.inicio), p.program.fim && fd(p.program.fim)].filter(Boolean).join(" a ");
    let html = `<section class="pg capa"><img src="${logo}" alt="Onã"><div><span class="over" style="color:#A8D5BE">${esc(p.program.nome || "Onã")}</span><h1>${esc(titulo)}</h1>
      <p class="sub">${esc(u.name)}${periodo ? " · " + esc(periodo) : ""}<br>Mentoria com ${esc((p.mentor_info || {}).nome || "")}</p></div>
      <p class="sub tiny">Gerado em ${new Date().toLocaleDateString("pt-BR")} · Ungari Mentoria &amp; Consultoria</p>${art()}</section>`;
    html += `<section class="pg">${p.book.dedicatoria ? `<blockquote style="margin-bottom:40px">${esc(p.book.dedicatoria)}</blockquote>` : ""}
      ${p.program.boas_vindas ? `<span class="over">Boas-vindas</span>${para(p.program.boas_vindas)}` : ""}
      <h2>Sumário</h2><ol class="toc">${chapters.map((c, i) => `<li><b class="num">${String(i + 1).padStart(2, "0")}</b><span>${esc(c.t)}</span></li>`).join("")}${p.book.epilogo ? `<li><b>··</b><span>Epílogo</span></li>` : ""}</ol></section>`;
    chapters.forEach((c, i) => { html += `<section class="pg"><span class="cap-n">${String(i + 1).padStart(2, "0")}</span><h2>${esc(c.t)}</h2>${c.html}</section>`; });
    if (p.book.epilogo || p.compass.lembrete) html += `<section class="pg"><h2>Epílogo</h2>${para(p.book.epilogo)}${p.compass.lembrete ? `<blockquote>${esc(p.compass.lembrete)}</blockquote>` : ""}<p class="muted small" style="margin-top:40px">Onã · seu caminho para o equilíbrio</p></section>`;
    return html;
  }

  function download(name, content, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  async function toDataURL(url) {
    const b = await (await fetch(url)).blob();
    return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
  }

  const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  async function downloadHTML(cur, meta) {
    const css = await (await fetch("/static/styles.css")).text();
    const logo = await toDataURL("/static/img/ona-logo-amarelo.png");
    const titulo = cur.plan.book.titulo || "Minha jornada";
    const doc = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title><link href="https://fonts.googleapis.com/css2?family=Anton&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${css}\nbody{padding:24px 0}.book{margin:0 auto}</style></head><body><main style="padding:0"><div class="book">${build(cur, meta, { logo })}</div></main></body></html>`;
    download(`${slug(titulo) || "minha-jornada"}.html`, doc, "text/html;charset=utf-8");
  }

  function downloadJSON(cur) {
    const out = { exportado_em: new Date().toISOString(), pessoa: { nome: cur.user.name, email: cur.user.email }, plano: cur.plan, registros: cur.entries.map((e) => ({ tipo: e.kind, criado_em: e.created_at, dados: e.data })) };
    download(`onã-dados-${slug(cur.user.name)}.json`, JSON.stringify(out, null, 2), "application/json");
  }

  window.OnaBook = { build, downloadHTML, downloadJSON };
})();
