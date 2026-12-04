// Data integrity check: node tools/check.js (run from the site folder)
global.window = global;
const fs = require("fs");
for (const f of ["js/data.js", "js/lessons-a.js", "js/lessons-b.js", "js/lessons-c.js", "js/lessons-d.js", "js/lessons-e.js"]) eval(fs.readFileSync(f, "utf8"));
const S = window.SITE, errs = [];
let steps = 0;
const kinds = new Set(["k-agent", "k-user", "k-app", "k-svc", "k-db", "k-net", "k-ok", "k-danger", "k-ghost"]);
for (const L of S.lessons) {
  if (!S.themes.find((t) => t.id === L.theme)) errs.push(L.id + " theme");
  if (!S.statuses[L.status]) errs.push(L.id + " status");
  L.goals.forEach((g) => { if (g.at >= L.steps.length) errs.push(L.id + " goal at " + g.at); });
  L.steps.forEach((s, i) => {
    steps++;
    if (!S.badges[s.b]) errs.push(L.id + i + " badge " + s.b);
    if (!s.title || !s.title.en || !s.title.ko) errs.push(L.id + i + " title");
    if (!s.tl) errs.push(L.id + i + " tl");
    const sc = s.scene || {}, ids = new Set((sc.nodes || []).map((n) => n.id));
    (sc.nodes || []).forEach((n) => { if (!kinds.has(n.kind)) errs.push(L.id + i + " kind " + n.kind); });
    (sc.edges || []).forEach((e) => { if (!ids.has(e.from) || !ids.has(e.to)) errs.push(L.id + i + " edge " + e.from + ">" + e.to); });
    (s.body || []).forEach((p) => { if (!p.en || !p.ko) errs.push(L.id + i + " body lang"); });
  });
}
const names = new Set();
S.launches.forEach((r) => {
  if (!S.statuses[r.s]) errs.push("status " + r.n);
  if (!S.categories.find((c) => c.id === r.c)) errs.push("cat " + r.n);
  if (r.l && !S.lessons.find((l) => l.id === r.l)) errs.push("lesson link " + r.n);
  if (!r.d || !r.d.en || !r.d.ko) errs.push("desc " + r.n);
  if (names.has(r.n)) errs.push("duplicate " + r.n);
  names.add(r.n);
});
(S.personas || []).forEach((p) => p.lessons.forEach((id) => { if (!S.lessons.find((l) => l.id === id)) errs.push("persona " + p.id + " -> " + id); }));
console.log("lessons", S.lessons.length, "steps", steps, "launches", S.launches.length, "cases", S.cases.length);
console.log(errs.length ? errs.join("\n") : "OK");
