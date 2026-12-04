/* ============================================================
   re:Invent 2026 launches, explained
   Static SPA: hash routing, EN/KO, light/dark, animated SVG stage.
   Routes:
     #/<lang>                 home
     #/<lang>/all             all launches catalog
     #/<lang>/<lesson>/<n>    lesson step (n is 1-based)
   ============================================================ */
(function () {
  "use strict";

  const SVGNS = "http://www.w3.org/2000/svg";
  const D = window.SITE;
  const state = { lang: "en", view: "home", lesson: null, idx: 0, cat: "all", status: "all", q: "" };
  const $ = (id) => document.getElementById(id);

  // ---------- i18n helpers ----------
  function tx(v) {
    if (v == null) return "";
    if (typeof v === "string" || typeof v === "number") return String(v);
    return v[state.lang] != null ? v[state.lang] : (v.en || "");
  }
  function t(key, vars) {
    let s = tx(D.ui[key]) || key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function applyStaticI18n() {
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.getAttribute("data-i18n")); });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph"))); });
    document.documentElement.lang = state.lang;
    document.body.setAttribute("data-lang", state.lang);
    document.querySelectorAll(".lang-btn").forEach((b) => {
      b.setAttribute("aria-pressed", b.getAttribute("data-lang-set") === state.lang ? "true" : "false");
    });
    $("footNote").innerHTML = t("foot");
    document.title = t("doc.title");
  }

  const lessonById = (id) => D.lessons.find((l) => l.id === id);
  const themeById = (id) => D.themes.find((th) => th.id === id);

  function statusChip(st) {
    const s = D.statuses[st] || D.statuses.announced;
    return '<span class="st st-' + st + '">' + esc(tx(s.label)) + "</span>";
  }

  // =========================================================
  // HOME
  // =========================================================
  function renderHome() {
    const stats = $("heroStats");
    stats.innerHTML = D.heroStats.map((s, i) =>
      '<div class="hstat" style="animation-delay:' + (0.05 * i) + 's"><b>' + esc(tx(s.b)) + "</b><span>" + esc(tx(s.s)) + "</span></div>").join("");

    $("personas").innerHTML = (D.personas || []).map((p, pi) =>
      '<div class="persona" style="animation-delay:' + (0.06 * pi) + 's">' +
        '<div class="persona-head"><span class="persona-ico" aria-hidden="true">' + p.icon + "</span><b>" + esc(tx(p.name)) + "</b></div>" +
        '<p class="persona-desc">' + esc(tx(p.desc)) + "</p>" +
        '<div class="persona-list">' + p.lessons.map((id) => {
          const l = lessonById(id);
          return l ? '<a class="persona-item" href="#/' + state.lang + "/" + l.id + '/1"><span>' + l.icon + " " + esc(tx(l.name)) + "</span>" + statusChip(l.status) + "</a>" : "";
        }).join("") + "</div></div>").join("");

    const themes = $("themes");
    themes.innerHTML = D.themes.map((th, ti) => {
      const cards = D.lessons.filter((l) => l.theme === th.id).map((l) =>
        '<a class="lcard" href="#/' + state.lang + "/" + l.id + '/1">' +
          '<span class="lcard-top"><span class="lcard-ico" aria-hidden="true">' + l.icon + "</span>" + statusChip(l.status) + "</span>" +
          '<b class="lcard-name">' + esc(tx(l.name)) + "</b>" +
          '<span class="lcard-one">' + esc(tx(l.one)) + "</span>" +
          '<span class="lcard-meta">' + t("steps.n", { n: l.steps.length }) + " · " + t("go") + " →</span>" +
        "</a>").join("");
      return '<section class="theme-block" style="animation-delay:' + (0.06 * ti) + 's">' +
        '<div class="theme-head"><span class="theme-num">0' + (ti + 1) + '</span><div><h3>' + esc(tx(th.name)) + "</h3><p>" + esc(tx(th.desc)) + "</p></div></div>" +
        '<div class="lcards">' + cards + "</div></section>";
    }).join("");

    $("statusGuide").innerHTML = Object.keys(D.statuses).map((k) =>
      '<div class="sg-row">' + statusChip(k) + "<span>" + esc(tx(D.statuses[k].desc)) + "</span></div>").join("");

    $("cases").innerHTML = D.cases.map((c) =>
      '<div class="case"><b>' + esc(tx(c.name)) + '</b><span class="case-tag">' + esc(tx(c.tag)) + "</span><p>" + esc(tx(c.text)) + "</p></div>").join("");

    $("sources").innerHTML = D.sources.map((s) =>
      '<li><a href="' + s.url + '" target="_blank" rel="noopener">' + esc(tx(s.name)) + "</a> <span>" + esc(tx(s.note)) + "</span></li>").join("");
  }

  // =========================================================
  // ALL LAUNCHES
  // =========================================================
  function renderAll() {
    const cats = [{ id: "all", name: { en: "All", ko: "전체" }, icon: "" }].concat(D.categories);
    $("catChips").innerHTML = cats.map((c) =>
      '<button class="fchip' + (state.cat === c.id ? " on" : "") + '" data-cat="' + c.id + '">' + (c.icon ? c.icon + " " : "") + esc(tx(c.name)) + "</button>").join("");
    $("catChips").querySelectorAll(".fchip").forEach((b) => b.addEventListener("click", () => { state.cat = b.getAttribute("data-cat"); renderAll(); }));

    const sts = ["all"].concat(Object.keys(D.statuses));
    $("statusSel").innerHTML = sts.map((k) =>
      '<option value="' + k + '"' + (state.status === k ? " selected" : "") + ">" + esc(k === "all" ? t("all.anystatus") : tx(D.statuses[k].label)) + "</option>").join("");

    const q = state.q.trim().toLowerCase();
    const rows = D.launches.filter((r) =>
      (state.cat === "all" || r.c === state.cat) &&
      (state.status === "all" || r.s === state.status) &&
      (!q || (r.n + " " + tx(r.d)).toLowerCase().indexOf(q) !== -1));

    $("allCount").textContent = t("all.count", { n: rows.length, total: D.launches.length });
    const catName = (id) => { const c = D.categories.find((x) => x.id === id); return c ? c.icon + " " + tx(c.name) : ""; };
    $("allBody").innerHTML = rows.map((r, i) =>
      '<tr style="animation-delay:' + Math.min(i * 0.012, 0.4) + 's">' +
        '<td class="c-name"><b>' + esc(r.n) + "</b>" + (r.l ? ' <a class="mini-link" href="#/' + state.lang + "/" + r.l + '/1">' + t("all.explained") + "</a>" : "") + "</td>" +
        "<td>" + esc(tx(r.d)) + "</td>" +
        "<td>" + statusChip(r.s) + "</td>" +
        '<td class="c-cat">' + esc(catName(r.c)) + "</td>" +
        '<td class="c-date">' + esc(r.t) + "</td></tr>").join("") ||
      '<tr><td colspan="5" class="empty">' + t("all.empty") + "</td></tr>";
  }

  // =========================================================
  // SVG STAGE
  // =========================================================
  function el(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // box sizes measured after text layout
  let SIZES = {};
  let POS = {};

  // Width estimate that does not depend on the web font having loaded yet.
  function estW(str, fs) {
    let w = 0;
    for (const ch of String(str)) {
      const c = ch.codePointAt(0);
      w += (c >= 0x1100 && c <= 0xFFDC) || c > 0x1F000 ? fs * 1.02 : fs * 0.62;
    }
    return w;
  }
  function textW(node, str, fs) { return Math.max(node.getComputedTextLength(), estW(str, fs)); }

  function borderPoint(id, target) {
    const c = POS[id], s = SIZES[id];
    const dx = target.x - c.x, dy = target.y - c.y;
    if (!dx && !dy) return { x: c.x, y: c.y };
    const hw = s.w / 2 + 5, hh = s.h / 2 + 5;
    const k = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
    return { x: c.x + dx * k, y: c.y + dy * k };
  }

  function drawNode(g, n) {
    const ng = el("g", { class: "node-g" + (n.breach ? " breach" : "") + (n.fresh ? " fresh" : "") }, g);
    const rect = el("rect", { class: "node-box " + (n.kind || "k-user"), rx: 13 }, ng);
    const label = el("text", { class: "node-label", x: n.x, "text-anchor": "middle" }, ng);
    label.textContent = tx(n.label);
    let sub = null;
    if (n.sub) {
      sub = el("text", { class: "node-sub", x: n.x, "text-anchor": "middle" }, ng);
      sub.textContent = tx(n.sub);
    }
    let icon = null;
    if (n.icon) {
      icon = el("text", { class: "node-icon", x: n.x, "text-anchor": "middle" }, ng);
      icon.textContent = n.icon;
    }
    const lw = textW(label, tx(n.label), 15);
    const sw = sub ? textW(sub, tx(n.sub), 12) : 0;
    const w = Math.max(n.w || 0, 140, lw + 34, sw + 30);
    const h = (sub ? 66 : 48) + (icon ? 24 : 0);
    const top = n.y - h / 2;
    let cy = top + 12;
    if (icon) { icon.setAttribute("y", cy + 19); cy += 24; }
    label.setAttribute("y", cy + 20);
    if (sub) sub.setAttribute("y", cy + 40);
    rect.setAttribute("x", n.x - w / 2); rect.setAttribute("y", top);
    rect.setAttribute("width", w); rect.setAttribute("height", h);
    SIZES[n.id] = { w: w, h: h };
    POS[n.id] = { x: n.x, y: n.y };
  }

  const EDGE_COLOR = { normal: "var(--muted)", attack: "var(--rust)", success: "var(--green)", data: "var(--brand-2)", blocked: "var(--rust)" };

  function drawEdge(g, e, i) {
    if (!POS[e.from] || !POS[e.to]) return;
    const p1 = borderPoint(e.from, POS[e.to]);
    const p2 = borderPoint(e.to, POS[e.from]);
    const type = e.type || "normal";
    const ln = el("line", { class: "edge e-" + type, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y }, g);
    ln.style.animationDelay = (0.1 * i) + "s";
    const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
    if (type === "blocked") {
      const r = 9;
      [[-r, -r, r, r], [-r, r, r, -r]].forEach((d) => el("line", { class: "block-x", x1: mx + d[0], y1: my + d[1], x2: mx + d[2], y2: my + d[3] }, g));
    } else {
      const a = Math.atan2(p2.y - p1.y, p2.x - p1.x), ah = 9;
      el("path", {
        d: "M" + p2.x + "," + p2.y + " L" + (p2.x - ah * Math.cos(a - 0.42)) + "," + (p2.y - ah * Math.sin(a - 0.42)) +
           " L" + (p2.x - ah * Math.cos(a + 0.42)) + "," + (p2.y - ah * Math.sin(a + 0.42)) + " Z",
        fill: EDGE_COLOR[type], opacity: type === "normal" ? ".75" : "1", class: "arrow",
      }, g).style.animationDelay = (0.1 * i) + "s";
      if (e.flow) {
        const n = e.burst ? 3 : 1;
        for (let k = 0; k < n; k++) {
          const dot = el("circle", { class: "flow-dot flow-" + type, r: 5, cx: 0, cy: 0 }, g);
          el("animateMotion", {
            dur: (e.dur || 1.8) + "s", begin: (k * (e.dur || 1.8) / n) + "s", repeatCount: "indefinite",
            path: "M" + p1.x + "," + p1.y + " L" + p2.x + "," + p2.y,
          }, dot);
        }
      }
    }
    if (e.label) {
      const lg = el("g", { class: "pill-g" }, g);
      lg.style.animationDelay = (0.1 * i + 0.15) + "s";
      const bg = el("rect", { class: "edge-label-bg", rx: 6 }, lg);
      const lx = mx + (e.dx || 0), ly = my + (e.dy != null ? e.dy : -12);
      const txt = el("text", { class: "edge-label", x: lx, y: ly + 3.5, "text-anchor": "middle", fill: type === "normal" ? "var(--ink-2)" : EDGE_COLOR[type] }, lg);
      txt.textContent = tx(e.label);
      const w = textW(txt, tx(e.label), 11.5) + 14;
      bg.setAttribute("x", lx - w / 2); bg.setAttribute("y", ly - 9); bg.setAttribute("width", w); bg.setAttribute("height", 18);
    }
  }

  function drawPill(g, p, i) {
    const pg = el("g", { class: "pill-g" }, g);
    pg.style.animationDelay = (0.25 + 0.08 * i) + "s";
    const bg = el("rect", { class: "pill-bg " + (p.tone || ""), rx: 12 }, pg);
    const txt = el("text", { class: "pill-text", x: p.x, y: p.y + 4, "text-anchor": "middle" }, pg);
    txt.textContent = tx(p.text);
    const w = textW(txt, tx(p.text), 12) + 24;
    bg.setAttribute("x", p.x - w / 2); bg.setAttribute("y", p.y - 12); bg.setAttribute("width", w); bg.setAttribute("height", 24);
  }

  function drawBar(g, b, i) {
    const bg = el("g", { class: "bar-g" }, g);
    bg.style.animationDelay = (0.1 * i) + "s";
    const lab = el("text", { class: "bar-label", x: b.x, y: b.y - 8 }, bg);
    lab.textContent = tx(b.label);
    el("rect", { class: "bar-track", x: b.x, y: b.y, width: b.w, height: 14, rx: 7 }, bg);
    const fill = el("rect", { class: "bar-fill " + (b.tone || ""), x: b.x, y: b.y, width: Math.max(4, b.w * b.v), height: 14, rx: 7 }, bg);
    fill.style.animationDelay = (0.25 + 0.15 * i) + "s";
    if (b.val) {
      const v = el("text", { class: "bar-val " + (b.tone || ""), x: b.x + b.w, y: b.y - 8, "text-anchor": "end" }, bg);
      v.textContent = tx(b.val);
    }
  }

  function drawZone(g, z) {
    const zg = el("g", { class: "zone-g" }, g);
    el("rect", { class: "zone " + (z.tone || ""), x: z.x, y: z.y, width: z.w, height: z.h, rx: 18 }, zg);
    if (z.label) {
      const t1 = el("text", { class: "zone-label", x: z.x + 14, y: z.y + 20 }, zg);
      t1.textContent = tx(z.label);
    }
  }

  function renderScene(scene) {
    const root = $("stageSvg");
    root.innerHTML = "";
    SIZES = {}; POS = {};
    const gZ = el("g", {}, root), gE = el("g", {}, root), gB = el("g", {}, root), gN = el("g", {}, root), gP = el("g", {}, root);
    (scene.zones || []).forEach((z) => drawZone(gZ, z));
    (scene.nodes || []).forEach((n) => drawNode(gN, n));
    (scene.edges || []).forEach((e, i) => drawEdge(gE, e, i));
    (scene.bars || []).forEach((b, i) => drawBar(gB, b, i));
    (scene.pills || []).forEach((p, i) => drawPill(gP, p, i));

    const legend = $("legend");
    legend.innerHTML = "";
    legend.hidden = !(scene.legend && scene.legend.length);
    (scene.legend || []).forEach((l) => {
      const color = EDGE_COLOR[l.c] || "var(--" + l.c + ")";
      const span = document.createElement("span");
      span.innerHTML = '<span class="ld" style="background:' + color + '"></span>' + esc(tx(l.t));
      legend.appendChild(span);
    });

    const card = $("stageCard");
    if (scene.card) {
      card.hidden = false;
      card.innerHTML = '<span class="sc-title">' + esc(tx(scene.card.title)) + "</span>" +
        scene.card.lines.map((ln, i) => '<span class="sc-line' + (i === scene.card.lines.length - 1 && scene.card.emph ? " emph" : "") + '">' + esc(tx(ln)) + "</span>").join("");
      card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
    } else card.hidden = true;
  }

  // =========================================================
  // LESSON
  // =========================================================
  function renderSidebar() {
    $("sideList").innerHTML = D.themes.map((th) =>
      '<div class="side-theme"><span class="side-tname">' + esc(tx(th.short || th.name)) + "</span>" +
      D.lessons.filter((l) => l.theme === th.id).map((l) =>
        '<a class="side-item' + (state.lesson && state.lesson.id === l.id ? " on" : "") + '" href="#/' + state.lang + "/" + l.id + '/1">' +
        '<span class="si-ico">' + l.icon + "</span><span>" + esc(tx(l.name)) + "</span></a>").join("") + "</div>").join("");
  }

  function renderLesson() {
    const L = state.lesson, idx = state.idx, total = L.steps.length, step = L.steps[idx];
    const th = themeById(L.theme);
    const li = D.lessons.indexOf(L);

    $("crumb").textContent = tx(th.short || th.name) + " / " + t("lesson.of", { n: li + 1, total: D.lessons.length });
    $("lessonTitle").textContent = tx(L.name);
    $("lessonSub").textContent = tx(L.one);
    $("metaChips").innerHTML = statusChip(L.status) +
      '<span class="mchip">⏱ <b>' + t("meta.min", { n: Math.max(2, Math.round(total * 0.6)) }) + "</b></span>" +
      '<span class="mchip">☰ <b>' + t("steps.n", { n: total }) + "</b></span>" +
      (L.where ? '<span class="mchip">◎ <b>' + esc(tx(L.where)) + "</b></span>" : "");

    // KPIs
    $("kpis").innerHTML = (step.kpis || []).map((k, i) =>
      '<div class="kpi ' + (k.tone || "") + '" style="animation-delay:' + (0.06 * i) + 's"><span class="bar"></span><span><span class="k-label">' +
      esc(tx(k.l)) + '</span><span class="k-value">' + esc(tx(k.v)) + "</span></span></div>").join("");

    renderScene(step.scene || {});

    // Guide
    const badge = D.badges[step.b] || D.badges.how;
    $("stepBadge").textContent = tx(badge.label);
    $("stepBadge").className = "step-badge b-" + step.b;
    $("stepNum").textContent = t("stepOf", { n: idx + 1, total: total });
    $("guideTitle").textContent = tx(step.title);
    const body = $("guideBody");
    body.innerHTML = (step.body || []).map((p) => "<p>" + tx(p) + "</p>").join("");
    body.classList.remove("swap"); void body.offsetWidth; body.classList.add("swap");

    const wo = $("watchout");
    if (step.watch) { wo.hidden = false; $("watchoutText").innerHTML = tx(step.watch); } else wo.hidden = true;

    const ch = $("changed");
    if (step.changed && step.changed.length) {
      ch.hidden = false;
      $("changedList").innerHTML = step.changed.map((c, i) => {
        const mk = c[0], cls = mk === "+" ? "add" : mk === "~" ? "mod" : mk === "-" ? "rm" : "";
        return '<li class="' + cls + '" style="animation-delay:' + (0.07 * i) + 's"><span class="mk">' + mk + "</span><span>" + esc(tx(c[1])) + "</span></li>";
      }).join("");
    } else ch.hidden = true;

    $("backBtn").disabled = idx === 0 && li === 0;
    const next = $("nextBtn");
    if (idx < total - 1) next.innerHTML = t("next") + ": " + esc(tx(L.steps[idx + 1].tl)) + " →";
    else if (li < D.lessons.length - 1) next.innerHTML = t("nextLesson") + ": " + esc(tx(D.lessons[li + 1].name)) + " →";
    else next.innerHTML = t("toAll") + " →";

    // goals
    $("goalsTitle").textContent = t("goals");
    $("goalsList").innerHTML = (L.goals || []).map((g, i) => {
      const done = idx >= g.at;
      return '<li class="' + (done ? "done" : "") + '"><span class="gk">' + (done ? "✓" : "") + "</span><span>" + esc(tx(g.t)) + "</span></li>";
    }).join("");

    // timeline
    $("tlCount").textContent = t("stepOf", { n: idx + 1, total: total });
    const track = $("tlTrack");
    track.innerHTML = "";
    L.steps.forEach((s, i) => {
      const a = document.createElement("a");
      a.className = "tl-node " + (i < idx ? "done" : i === idx ? "current" : "");
      a.href = "#/" + state.lang + "/" + L.id + "/" + (i + 1);
      a.innerHTML = '<span class="tl-dot">' + (i < idx ? "✓" : i + 1) + '</span><span class="tl-name">' + esc(tx(s.tl)) + "</span>";
      track.appendChild(a);
    });
    renderSidebar();
  }

  function stepTo(delta) {
    const L = state.lesson, li = D.lessons.indexOf(L);
    let i = state.idx + delta;
    if (i < 0) {
      if (li > 0) { const P = D.lessons[li - 1]; go(P.id + "/" + P.steps.length); }
      return;
    }
    if (i >= L.steps.length) {
      if (li < D.lessons.length - 1) go(D.lessons[li + 1].id + "/1");
      else go("all");
      return;
    }
    go(L.id + "/" + (i + 1));
  }

  // =========================================================
  // ROUTING
  // =========================================================
  function go(path) { location.hash = "#/" + state.lang + (path ? "/" + path : ""); }

  function show(view) {
    state.view = view;
    $("home").hidden = view !== "home";
    $("all").hidden = view !== "all";
    $("lesson").hidden = view !== "lesson";
    document.body.setAttribute("data-view", view);
    document.querySelectorAll(".topnav a").forEach((a) => a.classList.toggle("on", a.getAttribute("data-nav") === view));
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    let lang = parts[0];
    if (lang === "en" || lang === "ko") state.lang = lang;
    else { parts.unshift(state.lang); }
    applyStaticI18n();
    document.querySelectorAll("[data-nav]").forEach((a) => {
      const v = a.getAttribute("data-nav");
      a.href = "#/" + state.lang + (v === "home" ? "" : v === "all" ? "/all" : "/" + D.lessons[0].id + "/1");
    });
    const tok = parts[1];
    const prevView = state.view, prevLesson = state.lesson;
    if (tok === "all") { show("all"); renderAll(); }
    else if (tok && lessonById(tok)) {
      state.lesson = lessonById(tok);
      const n = parseInt(parts[2] || "1", 10);
      state.idx = Math.min(Math.max((isNaN(n) ? 1 : n) - 1, 0), state.lesson.steps.length - 1);
      show("lesson"); renderLesson();
      if (prevView !== "lesson" || prevLesson !== state.lesson) window.scrollTo({ top: 0 });
      return;
    } else { show("home"); renderHome(); }
    if (prevView !== state.view) window.scrollTo({ top: 0 });
  }

  function switchLang(lang) {
    if (lang === state.lang) return;
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (parts[0] === "en" || parts[0] === "ko") parts.shift();
    state.lang = lang;
    try { localStorage.setItem("ri26-lang", lang); } catch (e) {}
    location.hash = "#/" + lang + (parts.length ? "/" + parts.join("/") : "");
  }

  function init() {
    try {
      const qth = new URLSearchParams(location.search).get("theme");
      const th = (qth === "light" || qth === "dark") ? qth : localStorage.getItem("ri26-theme");
      if (th) document.body.setAttribute("data-theme", th);
      const lg = localStorage.getItem("ri26-lang"); if (lg === "en" || lg === "ko") state.lang = lg;
      else if ((navigator.language || "").toLowerCase().indexOf("ko") === 0) state.lang = "ko";
    } catch (e) {}

    document.querySelectorAll(".lang-btn").forEach((b) => b.addEventListener("click", () => switchLang(b.getAttribute("data-lang-set"))));
    $("themeBtn").addEventListener("click", () => {
      const next = document.body.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.body.setAttribute("data-theme", next);
      try { localStorage.setItem("ri26-theme", next); } catch (e) {}
      if (state.view === "lesson") renderScene(state.lesson.steps[state.idx].scene || {});
    });
    $("startBtn").addEventListener("click", () => go(D.lessons[0].id + "/1"));
    $("allBtn").addEventListener("click", () => go("all"));
    $("backBtn").addEventListener("click", () => stepTo(-1));
    $("nextBtn").addEventListener("click", () => stepTo(1));
    $("replayBtn").addEventListener("click", () => renderScene(state.lesson.steps[state.idx].scene || {}));
    $("statusSel").addEventListener("change", (e) => { state.status = e.target.value; renderAll(); });
    $("searchBox").addEventListener("input", (e) => { state.q = e.target.value; renderAll(); });
    document.addEventListener("keydown", (e) => {
      if (state.view !== "lesson" || /input|select|textarea/i.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); stepTo(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stepTo(-1); }
      else if (e.key === "r" || e.key === "R") renderScene(state.lesson.steps[state.idx].scene || {});
    });
    window.addEventListener("hashchange", route);
    route();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
