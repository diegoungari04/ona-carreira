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

    // 1. Ponto de partida
    add("Ponto de partida",
      (p.profile.sobre ? `<blockquote>${esc(p.profile.sobre)}</blockquote>` : "") +
      (p.starting_point.conquistas.length ? `<h3>Conquistas e repertório</h3>${ul(p.starting_point.conquistas)}` : "") +
      (p.starting_point.situacao.length ? `<h3>Situação de partida</h3>${ul(p.starting_point.situacao)}` : ""));

    // 2. Bússola
    const f = p.fulfillment, ik = p.ikigai;
    const ikh = meta.ikigai.map((d) => (ik[d.key] && ik[d.key].length ? `<div class="avoid"><h3>${esc(d.name)}</h3>${ul(ik[d.key])}</div>` : "")).join("");
    const ess = meta.essentials.map((d) => { const v = f.essenciais[d.key] || {}; return `<div class="avoid"><strong>${esc(d.name)}: ${v.nota ?? "-"}/10</strong>${bar((v.nota || 0) * 10)}${v.texto ? `<p class="muted">${esc(v.texto)}</p>` : ""}</div>`; }).join("");
    const mot = meta.motives.map((d) => `<div><span>${esc(d.name)}: ${f.motivos[d.key] ?? "-"}/10</span>${bar((f.motivos[d.key] || 0) * 10)}</div>`).join("");
    const eus = (f.eus_possiveis || []).filter((e) => e.nome).map((e) => `<div class="avoid" style="margin-bottom:12px"><h3>${esc(e.nome)} <span class="pill sol">atração ${e.atracao ?? "-"}/10</span></h3>${e.evidencias ? `<p><strong>Evidências:</strong> ${esc(e.evidencias)}</p>` : ""}${e.proximo_teste ? `<p><strong>Próximo teste:</strong> ${esc(e.proximo_teste)}</p>` : ""}</div>`).join("");
    add("Bússola",
      (p.compass.frase ? `<blockquote>${esc(p.compass.frase)}</blockquote>` : "") +
      (ikh ? `<h3 style="font-size:1.3rem">Ikigai</h3>${ikh}` : "") + (ik.sintese ? `<blockquote>${esc(ik.sintese)}</blockquote>` : "") +
      `<h3 style="font-size:1.3rem">Os três essenciais</h3>${ess}<h3 style="font-size:1.3rem">Por que trabalho</h3>${mot}` +
      (f.valores && f.valores.length ? `<h3 style="font-size:1.3rem">Meus valores</h3>${ul(f.valores)}` : "") +
      (eus ? `<h3 style="font-size:1.3rem">Eus possíveis</h3>${eus}` : ""));

    // 3. Visão
    add("Visão de futuro",
      (p.vision.longo_prazo.length ? `<h3>Longo prazo</h3>${ul(p.vision.longo_prazo)}` : "") +
      (p.vision.um_ano.length ? `<h3>Horizonte de 1 ano</h3>${ul(p.vision.um_ano)}` : ""));

    // 4. Canvas
    add("Canvas de carreira", meta.canvas.filter((c) => (p.canvas[c.key] || "").trim()).map((c) => `<div class="avoid"><h3>${esc(c.name)}</h3>${para(p.canvas[c.key])}</div>`).join(""));

    // 5. Metas
    const okr = (p.okrs || []).map((o) => `<div class="avoid" style="margin-bottom:16px"><h3>${esc(o.objetivo)}</h3>${o.descricao ? `<p class="muted">${esc(o.descricao)}</p>` : ""}${(o.krs || []).map((k) => `<div><span>${esc(k.texto)} · ${k.progresso || 0}%</span>${bar(k.progresso || 0)}</div>`).join("")}</div>`).join("");
    add("Metas e próximos passos", okr +
      (p.obstacles.length ? `<h3>Obstáculos</h3>${ul(p.obstacles, (o) => `<strong>${esc(o.texto)}</strong>${o.detalhe ? `: ${esc(o.detalhe)}` : ""}`)}` : "") +
      (p.strategies.length ? `<h3>Estratégias</h3>${ul(p.strategies, (s) => `${s.feito ? "✓ " : ""}${esc(s.texto)}`)}` : "") +
      (p.next_steps.length ? `<h3>Próximos passos</h3>${ul(p.next_steps, (s) => `${s.feito ? "✓ " : "☐ "}${esc(s.texto)}${s.prazo ? ` <span class="muted">(até ${fd(s.prazo)})</span>` : ""}`)}` : ""));

    // 6. Sessões
    const ses = E("session").slice().sort((a, b) => (a.data.numero || 0) - (b.data.numero || 0));
    add("Sessões de mentoria", ses.map((s) => { const d = s.data; return `<div class="avoid" style="margin-bottom:20px"><span class="pill verde">Sessão ${esc(d.numero)}</span> ${d.etapa ? `<span class="pill sol">${esc(stage(d.etapa))}</span>` : ""} ${d.data ? `<span class="muted small">${fd(d.data)}</span>` : ""}<h3 style="margin-top:8px">${esc(d.titulo)}</h3>${d.foco ? `<p><strong>Foco:</strong> ${esc(d.foco)}</p>` : ""}${d.notas ? `<p><strong>Registro:</strong> ${esc(d.notas)}</p>` : ""}${d.combinados ? `<p><strong>Combinados:</strong> ${esc(d.combinados)}</p>` : ""}${d.mentee_note ? `<blockquote>${esc(d.mentee_note)}</blockquote>` : ""}</div>`; }).join(""));

    // 7. Experimentos
    add("Experimentos", E("experiment").map((e) => { const d = e.data; return `<div class="avoid" style="margin-bottom:16px"><h3>${esc(d.possibilidade || "Experimento")} <span class="pill">${esc(d.status || "")}</span></h3>${d.hipotese ? `<p><strong>Hipótese:</strong> ${esc(d.hipotese)}</p>` : ""}${d.acao ? `<p><strong>Ação:</strong> ${esc(d.acao)}</p>` : ""}${d.metrica ? `<p><strong>Métrica:</strong> ${esc(d.metrica)}</p>` : ""}${d.aprendizado ? `<blockquote>${esc(d.aprendizado)}</blockquote>` : ""}</div>`; }).join(""));

    // 8. Vitórias
    add("Vitórias e aprendizados", E("win").map((w) => `<div class="avoid" style="margin-bottom:12px"><span class="pill ${w.data.tipo === "vitoria" ? "sol" : ""}">${w.data.tipo === "vitoria" ? "Vitória" : "Aprendizado"}</span> <span class="muted small">${fd(w.data.data || w.created_at)}</span><p style="margin-top:4px">${esc(w.data.texto)}</p></div>`).join(""));

    // 9. Rotina
    const ck = E("checkin"), marks = E("habit_mark");
    const avg = (k) => (ck.length ? (ck.reduce((a, c) => a + (+c.data[k] || 0), 0) / ck.length).toFixed(1).replace(".", ",") : "-");
    add("Rotina", (p.habits.length ? `<h3>Hábitos</h3>${ul(p.habits, (hb) => `${esc(hb.nome)}: ${marks.filter((m) => m.data.habit_id === hb.id).length} marcações (meta ${hb.meta_semana}x por semana)`)}` : "") +
      (ck.length ? `<h3>Check-ins</h3><p>${ck.length} check-ins registrados. Energia média ${avg("energia")} e clareza média ${avg("clareza")}, numa escala de 1 a 5.</p>${ul(ck.slice(-6).reverse(), (c) => `<strong>${fd(c.data.data || c.created_at)}:</strong> ${esc(c.data.avancei || c.data.proximo || "")}`)}` : ""));

    // 10. Perfil
    const pf = p.perfil;
    if (pf && pf.archetype && pf.archetype.name) {
      add("Perfil comportamental", `<h3 style="font-size:1.6rem">${esc(pf.archetype.emoji || "")} ${esc(pf.archetype.name)}</h3><p class="muted">${esc([pf.archetype.title, pf.archetype.subtitle].filter(Boolean).join(" · "))}</p>
        <p>${pf.mbti ? `<span class="pill sol">MBTI ${esc(pf.mbti)}</span> ` : ""}${pf.enneagram ? `<span class="pill sol">Eneagrama ${esc(pf.enneagram)}</span> ` : ""}${pf.bond ? `<span class="pill sol">Vínculo ${esc(pf.bond)}</span>` : ""}</p>
        ${pf.strengths && pf.strengths.length ? `<h3>Pontos fortes</h3>${ul(pf.strengths)}` : ""}${pf.challenges && pf.challenges.length ? `<h3>Desafios</h3>${ul(pf.challenges)}` : ""}
        ${pf.career_paths && pf.career_paths.length ? `<h3>Caminhos de carreira</h3>${ul(pf.career_paths)}` : ""}${pf.report ? `<h3>Leitura</h3>${para(pf.report)}` : ""}`);
    }

    // 11. Biblioteca
    add("Biblioteca", ul(E("library"), (b) => `<strong>${esc(b.data.titulo)}</strong> <span class="muted">(${esc(b.data.tipo)}, ${esc(b.data.status)})</span>${b.data.nota ? `<br><span class="small muted">${esc(b.data.nota)}</span>` : ""}`));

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
