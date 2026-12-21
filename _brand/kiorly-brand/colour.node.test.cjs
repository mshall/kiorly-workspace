// Colour system: derivation, minimality and the gate (including a fixture product with bad colours). node --test colour.node.test.cjs
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const C = require("./scripts/color.cjs");
const R = JSON.parse(fs.readFileSync(path.join(__dirname, "registry.json"), "utf8"));
const RES = JSON.parse(fs.readFileSync(path.join(__dirname, "registry.resolved.json"), "utf8"));
const S = (m) => ({ bg: R.surfaces[m].bg, surface: R.surfaces[m].surface, surfaceSecondary: R.surfaces[m]["surface-secondary"], ink: m === "light" ? R.surfaces.light.text : R.surfaces.dark.bg });
const gen = (reg) => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "kb-")), "r.json"); fs.writeFileSync(f, JSON.stringify(reg)); return cp.spawnSync("node", [path.join(__dirname, "scripts/generate.cjs"), "--gate-only", "--registry", f], { encoding: "utf8" }); };

test("every product passes the full matrix in both modes at the safety target", () => {
  for (const [id, p] of Object.entries(RES.products)) for (const m of ["light", "dark"]) {
    const g = (k) => p[k][m], s = S(m);
    for (const ground of [s.bg, s.surface, s.surfaceSecondary, g("accentSoft")]) assert.ok(C.contrast(g("accentText"), ground) >= C.TARGET.text, `${id} ${m} text on ${ground}`);
    assert.ok(C.contrast(g("onAccent"), g("accentSolid")) >= C.TARGET.text, `${id} ${m} on-accent`);
    assert.ok(C.contrast(g("onAccent"), g("accentHover")) >= C.TARGET.text, `${id} ${m} hover`);
    assert.ok(C.contrast(g("accent"), s.bg) >= C.BAR.ui, `${id} ${m} mark`);
  }
});
test("the brand mark colour is never changed by derivation", () => { for (const [id, p] of Object.entries(R.products)) { assert.equal(RES.products[id].accent.light, p.light); assert.equal(RES.products[id].accent.dark, p.dark); } });
test("derivation is minimal: a colour that already passes is returned unchanged, a shifted one keeps hue and does not gain chroma", () => {
  const s = S("light");
  const pass = C.deriveShift("#111827", "darken", (c) => C.contrast(c, s.bg) >= C.TARGET.text);
  assert.equal(pass.shifted, false);
  for (const [id, p] of Object.entries(RES.products)) for (const m of ["light", "dark"]) {
    const a = C.toOklch(p.accent[m]), t = C.toOklch(p.accentText[m]);
    if (p.accentText[m] === p.accent[m]) continue;
    const dh = Math.abs(((a.h - t.h + 540) % 360) - 180);
    assert.ok(dh < 4, `${id} ${m} hue drift ${dh.toFixed(1)}`);
    assert.ok(t.C <= a.C + 0.01, `${id} ${m} chroma`);
    assert.ok(m === "light" ? t.L < a.L : t.L > a.L, `${id} ${m} lightness direction`);
  }
});
test("the generator fails for a fixture product whose brand colour cannot carry the mark (yellow on white)", () => {
  const bad = JSON.parse(JSON.stringify(R)); bad.products.fixture = { name: "Fixture", nameAr: "x", label: "Fixture", light: "#FFEB3B", dark: "#FFEB3B" };
  const r = gen(bad); assert.equal(r.status, 1); assert.match(r.stderr, /COLOUR GATE FAILED/); assert.match(r.stderr, /fixture light: brand mark/);
});
test("a hand override is allowed only when it passes the same gate", () => {
  const ok = JSON.parse(JSON.stringify(R)); ok.products.clinic.overrides = { accentText: { light: "#006F66" } };
  assert.equal(gen(ok).status, 0);
  const bad = JSON.parse(JSON.stringify(R)); bad.products.clinic.overrides = { accentText: { light: "#5EEAD4" } };
  const r = gen(bad); assert.equal(r.status, 1); assert.match(r.stderr, /clinic light: accent text/);
});
test("the unmodified registry passes the gate-only run", () => { assert.equal(gen(R).status, 0); });
