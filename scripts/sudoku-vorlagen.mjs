// Zahlenotter – Otter-Sudoku (Ticket 36): erzeugt die Rätsel-Vorlagen je Station einmal und schreibt src/sudoku-vorlagen.ts.
// Aufruf: node scripts/sudoku-vorlagen.mjs   (Node, ohne Abhängigkeit, eigener Löser, fester Seed: gleiche Ausgabe bei jedem Lauf)
// Regel (Pädagogin und Architekt): volle Lösung, Felder in Zufallsreihenfolge wegnehmen, solange der Löser mit den Schritten der
// Station alles füllt, bis zur gezogenen Lückenzahl; wo die Tabelle «nötig» sagt, darf die Aufgabe ohne diesen Schritt nicht
// lösbar sein; genau eine Lösung (Rückverfolgung). Die Grenze der Versuche lebt nur hier, nicht in der App.
// ACHTUNG: Nach dem Merge nie mehr laufen lassen und die Datei nie ändern (auch nicht anhängen), sonst ergeben S-Codes andere Rätsel.
import { writeFileSync } from "node:fs";

const DIMS = {
  "1a": { n: 3, k: false, luecken: [3, 3], noetig: "", schritte: "A" },
  "1b": { n: 4, k: false, luecken: [4, 5], noetig: "", schritte: "A" },
  "1c": { n: 4, k: false, luecken: [6, 7], noetig: "B", schritte: "AB" },
  "2a": { n: 4, k: false, luecken: [6, 7], noetig: "B", schritte: "AB" },
  "2b": { n: 4, k: false, luecken: [8, 9], noetig: "B", schritte: "AB" },
  "2c": { n: 4, k: true, luecken: [8, 9], noetig: "", schritte: "AB" },
  "2d": { n: 4, k: true, luecken: [10, 12], noetig: "", schritte: "AB" },
  "3a": { n: 6, k: true, luecken: [14, 14], noetig: "B", schritte: "AB" },
  "3b": { n: 6, k: true, luecken: [19, 20], noetig: "C", schritte: "ABC" },
  "3c": { n: 6, k: true, luecken: [22, 22], noetig: "C", schritte: "ABC" },
};
const ZIEL = 24;

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mische = (rng, a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

function einheiten(n, k) {
  const u = [];
  for (let r = 0; r < n; r++) u.push([...Array(n).keys()].map((c) => r * n + c));
  for (let c = 0; c < n; c++) u.push([...Array(n).keys()].map((r) => r * n + c));
  if (k) {
    const b = n === 6 ? 3 : 2, h = 2;
    for (let r0 = 0; r0 < n; r0 += h) for (let c0 = 0; c0 < n; c0 += b) { const f = []; for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + b; c++) f.push(r * n + c); u.push(f); }
  }
  const von = [...Array(n * n).keys()].map((i) => u.filter((e) => e.includes(i)));
  return { u, von };
}
const kand = (r, E, n, f) => { const da = new Set(); for (const e of E.von[f]) for (const j of e) if (r[j]) da.add(r[j]); const o = []; for (let w = 1; w <= n; w++) if (!da.has(w)) o.push(w); return o; };

// ein Schritt irgendwo (A, B oder C, je nach erlaubten Schritten); true, wenn etwas gefüllt wurde
function schritt(r, E, n, s) {
  if (s.includes("A")) for (const e of E.u) { const leer = e.filter((j) => !r[j]); if (leer.length === 1) { const da = new Set(e.map((j) => r[j])); for (let w = 1; w <= n; w++) if (!da.has(w)) { r[leer[0]] = w; return true; } } }
  if (s.includes("B")) for (let f = 0; f < r.length; f++) if (!r[f]) { const k = kand(r, E, n, f); if (k.length === 1) { r[f] = k[0]; return true; } }
  if (s.includes("C")) for (const e of E.u) { const da = new Set(e.map((j) => r[j])); for (let w = 1; w <= n; w++) { if (da.has(w)) continue; const p = e.filter((j) => !r[j] && kand(r, E, n, j).includes(w)); if (p.length === 1) { r[p[0]] = w; return true; } } }
  return false;
}
const loesbar = (r0, E, n, s) => { const r = r0.slice(); while (schritt(r, E, n, s)); return r.every((v) => v); };
function zaehle(r0, E, n) {
  const r = r0.slice(); let a = 0;
  const geh = () => { if (a > 1) return; let best = -1, bk = null; for (let f = 0; f < r.length; f++) if (!r[f]) { const k = kand(r, E, n, f); if (!k.length) return; if (best < 0 || k.length < bk.length) { best = f; bk = k; } } if (best < 0) { a++; return; } for (const w of bk) { r[best] = w; geh(); r[best] = 0; } };
  geh(); return a;
}
function volleLoesung(rng, E, n) {
  const r = new Array(n * n).fill(0);
  const geh = (f) => { if (f === r.length) return true; for (const w of mische(rng, [...Array(n).keys()].map((i) => i + 1))) { if (kand(r, E, n, f).includes(w)) { r[f] = w; if (geh(f + 1)) return true; r[f] = 0; } } return false; };
  geh(0); return r;
}
const text = (sol, luecken) => sol.map((v, i) => (luecken.has(i) ? String.fromCharCode(96 + v) : String(v))).join("");

const aus = {};
const rng = mulberry32(36);
for (const [st, d] of Object.entries(DIMS)) {
  const E = einheiten(d.n, d.k), liste = [], gesehen = new Set();
  const werte = []; for (let z = d.luecken[0]; z <= d.luecken[1]; z++) werte.push(z);
  let versuche = 0;
  while (liste.length < ZIEL) {
    if (++versuche > 2000000) throw new Error("zu wenige Vorlagen für " + st);
    const ziel = werte[liste.length % werte.length]; // beide Ränder des Bereichs kommen vor
    const sol = volleLoesung(rng, E, d.n);
    const luecken = new Set();
    if (st === "1a") {
      // je Zeile genau eine Lücke, keine Spalte ganz leer
      const sp = [0, 1, 2].map(() => Math.floor(rng() * 3));
      if (sp[0] === sp[1] && sp[1] === sp[2]) continue;
      sp.forEach((c, r) => luecken.add(r * 3 + c));
    } else {
      for (const f of mische(rng, [...sol.keys()])) {
        if (luecken.size >= ziel) break;
        luecken.add(f);
        if (!loesbar(sol.map((v, i) => (luecken.has(i) ? 0 : v)), E, d.n, d.schritte)) luecken.delete(f);
      }
      if (luecken.size !== ziel) continue;
    }
    const start = sol.map((v, i) => (luecken.has(i) ? 0 : v));
    if (!loesbar(start, E, d.n, d.schritte)) continue;
    if (d.noetig === "B" && loesbar(start, E, d.n, "A")) continue;
    if (d.noetig === "C" && loesbar(start, E, d.n, "AB")) continue;
    if (zaehle(start, E, d.n) !== 1) continue;
    const t = text(sol, luecken);
    if (gesehen.has(t)) continue;
    gesehen.add(t); liste.push(t);
  }
  aus[st] = liste;
  console.log(st, liste.length, "Vorlagen,", versuche, "Versuche");
}

const zeilen = Object.entries(aus).map(([st, l]) => `  "${st}": [\n${l.map((t) => `    "${t}",`).join("\n")}\n  ],`).join("\n");
writeFileSync(new URL("../src/sudoku-vorlagen.ts", import.meta.url),
  `/* Zahlenotter – Otter-Sudoku (Ticket 36): Rätsel-Vorlagen je Station (nur Daten), erzeugt von scripts/sudoku-vorlagen.mjs.
   Je Feld eine Ziffer (vorgegeben) oder ein Buchstabe a bis f (Lücke mit dem Wert 1 bis 6), Lesereihenfolge.
   FÜR IMMER FEST: Vorlagen und Reihenfolge bestimmen, welches Rätsel ein Code ergibt. Nach dem Merge nichts ändern, auch nicht
   anhängen (ein Fingerabdruck-Test in tests/sudoku.test.ts hält das fest). */
export const SUDOKU_VORLAGEN: Readonly<Record<string, readonly string[]>> = {
${zeilen}
};
`);
