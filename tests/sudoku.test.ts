// Otter-Sudoku (Ticket 36): Generator, Vorlagen, Stationen, Codes, Doppel, Eingabe, Entf, Tastatur, Prüfen, nur echte Doppel,
// Sätze, Hilfen, Kosten, Aufdecken, Zeichenwahl, Zeichen und Farben, Leiste, Gelöst, Pfad, Startseite, Elternseite, Speicher,
// Zurücksetzen, Papierblatt, Prüfmodus, Darstellung, Kind-Sicht, Wächter. Testnamen tragen die Nummer des Abnahmekriteriums
// (AK-36.n) und des Testfalls (T-36.n.m) aus «Tester: Abnahmekriterien und Testfälle Otter-Sudoku» (docs/tests/36-sudoku.md).
// Eindeutigkeit, Lösbarkeit und Doppel rechnet der Test mit eigenem, kleinem Code nach (Rückverfolgung, eigene Schritte A, B, C),
// nicht mit naechsterSchritt/loeseSudoku, die er prüft.
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import * as ZO from "../src/logic";
import * as SU from "../src/sudoku";
import * as SV from "../src/sudoku-ui";
import { SUDOKU_VORLAGEN } from "../src/sudoku-vorlagen";
import * as Store from "../src/storage";
import * as P from "../src/progress";
import * as Pfad from "../src/pfad";
import { ANSICHT } from "../src/spielansicht";
import { leisteHtml } from "../src/leiste";
import { feldSenkrecht, type FeldLage } from "../src/navigation";
import { SPIELE, NEUESTER_STAND, PFAD_SPIELE, spielName } from "../src/spiele";
import { neuSatz } from "../src/start";

const lies = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const ui = lies("../src/ui.ts");
const sudokuSrc = lies("../src/sudoku.ts");
const sudokuUiSrc = lies("../src/sudoku-ui.ts");
const vorlagenSrc = lies("../src/sudoku-vorlagen.ts");
const logicSrc = lies("../src/logic.ts");
const flussUiSrc = lies("../src/fluss-ui.ts");
const muschelUiSrc = lies("../src/muschel-ui.ts");
const css = lies("../src/style.css").replace(/\s+/g, " ");
const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
const natel = css.slice(css.indexOf("@media (max-width:600px){"), css.indexOf("/* Ziffernleiste mittel (Ticket 33)") > css.indexOf("@media (max-width:600px){") ? css.indexOf("/* Ziffernleiste mittel (Ticket 33)") : undefined);
const sdBlock = css.slice(css.indexOf("/* Otter-Sudoku (Ticket 36): Gitter als Raster"), css.indexOf("/* Pfad: leere Zeile «Klasse 1»"));

const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => { const r = ZO.rngFrom("sd" + k); return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(""); };
const N = 2000;
const ST = ZO.STATIONS.S;
const info = (station: string) => ZO.stationInfo("S", station)!;
const task = (station: string, seed: string) => ZO.makeTask("S", info(station).level, seed, station);
const cache: Record<string, ZO.Task[]> = {};
const aufgaben = (station: string) => (cache[station] ||= Array.from({ length: N }, (_, k) => task(station, seedOf(k))));
const sd = (t: ZO.Task) => t.sudoku as SU.SudokuAufgabe;
const vorlagenTasks = (station: string): ZO.Task[] => SUDOKU_VORLAGEN[station].map((v, k) => { const t = task(station, seedOf(k)); const { sol, given } = SU.vorlageLesen(v); return setze(t, sol, given); });

// ---------- eigener Code: Einheiten, Rückverfolgung, Schritte A, B, C ----------
const mass = (n: number): { b: number; h: number } => (n === 6 ? { b: 3, h: 2 } : n === 4 ? { b: 2, h: 2 } : { b: 3, h: 3 });
function einheitenEigen(n: number, kaestchen: boolean): number[][] {
  const u: number[][] = [];
  for (let r = 0; r < n; r++) u.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) u.push(Array.from({ length: n }, (_, r) => r * n + c));
  if (kaestchen) {
    const { b, h } = mass(n);
    for (let br = 0; br < n / h; br++) for (let bc = 0; bc < n / b; bc++) {
      const f: number[] = [];
      for (let r = 0; r < h; r++) for (let c = 0; c < b; c++) f.push((br * h + r) * n + bc * b + c);
      u.push(f);
    }
  }
  return u;
}
function gueltig(sol: readonly number[], n: number, kaestchen: boolean): boolean {
  if (sol.length !== n * n || sol.some((v) => !Number.isInteger(v) || v < 1 || v > n)) return false;
  return einheitenEigen(n, kaestchen).every((u) => new Set(u.map((i) => sol[i])).size === n);
}
function zaehle(raster: readonly number[], n: number, kaestchen: boolean, grenze = 2): number {
  const r = raster.slice(), us = einheitenEigen(n, kaestchen), von = r.map((_, i) => us.filter((u) => u.includes(i)));
  let anzahl = 0;
  const geh = (): void => {
    if (anzahl >= grenze) return;
    let best = -1, bestK: number[] = [];
    for (let i = 0; i < r.length; i++) {
      if (r[i]) continue;
      const da = new Set(von[i].flatMap((u) => u.map((j) => r[j])));
      const k = Array.from({ length: n }, (_, v) => v + 1).filter((v) => !da.has(v));
      if (best < 0 || k.length < bestK.length) { best = i; bestK = k; }
      if (!k.length) return;
    }
    if (best < 0) { anzahl++; return; }
    for (const v of bestK) { r[best] = v; geh(); r[best] = 0; }
  };
  geh();
  return anzahl;
}
/** Eigener Löser mit erlaubten Schritten; gibt das Raster zurück (0 = offen geblieben) */
function loeseEigen(raster: readonly number[], n: number, kaestchen: boolean, schritte: string): number[] {
  const r = raster.slice(), us = einheitenEigen(n, kaestchen), von = r.map((_, i) => us.filter((u) => u.includes(i)));
  const kand = (i: number) => { const da = new Set(von[i].flatMap((u) => u.map((j) => r[j]))); return Array.from({ length: n }, (_, v) => v + 1).filter((v) => !da.has(v)); };
  for (let weiter = true; weiter;) {
    weiter = false;
    if (schritte.includes("A")) for (const u of us) {
      const leer = u.filter((i) => !r[i]);
      if (leer.length === 1) { const da = new Set(u.map((i) => r[i])); r[leer[0]] = Array.from({ length: n }, (_, v) => v + 1).find((v) => !da.has(v))!; weiter = true; }
    }
    if (schritte.includes("B")) for (let i = 0; i < r.length; i++) if (!r[i]) { const k = kand(i); if (k.length === 1) { r[i] = k[0]; weiter = true; } }
    if (schritte.includes("C")) for (const u of us) for (let v = 1; v <= n; v++) {
      if (u.some((i) => r[i] === v)) continue;
      const platz = u.filter((i) => !r[i] && kand(i).includes(v));
      if (platz.length === 1) { r[platz[0]] = v; weiter = true; }
    }
  }
  return r;
}
const vorgaben = (t: ZO.Task) => t.sol.map((v, i) => (t.given[i] ? v : 0));
const SCHRITTE: Record<string, string> = { "1a": "A", "1b": "A", "1c": "AB", "2a": "AB", "2b": "AB", "2c": "AB", "2d": "AB", "3a": "AB", "3b": "ABC", "3c": "ABC" };
const OHNE: Record<string, string> = { "1c": "A", "2a": "A", "2b": "A", "3a": "A", "3b": "AB", "3c": "AB" };
const LUECKEN: Record<string, [number, number]> = { "1a": [3, 3], "1b": [4, 5], "1c": [6, 7], "2a": [6, 7], "2b": [8, 9], "2c": [8, 9], "2d": [10, 12], "3a": [14, 14], "3b": [19, 20], "3c": [22, 22] };
const NJE: Record<string, number> = { "1a": 3, "1b": 4, "1c": 4, "2a": 4, "2b": 4, "2c": 4, "2d": 4, "3a": 6, "3b": 6, "3c": 6 };
const KAESTCHEN = new Set(["2c", "2d", "3a", "3b", "3c"]);
const FORMEN = new Set(["1a", "1b", "1c"]);
const lueckenVon = (t: ZO.Task) => t.given.filter((g) => !g).length;

// ---------- feste Beispiele (docs/tests/36-sudoku.md) ----------
const L3 = [1, 2, 3, 2, 3, 1, 3, 1, 2];
const L4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
const ix = (n: number, r: number, c: number) => n * (r - 1) + (c - 1);
/** Aufgabe mit fester Lösung und Lücken auf eine echte S-Aufgabe der Station setzen (Felder neu, Zustand leer) */
function setze(t: ZO.Task, sol: readonly number[], given: readonly boolean[]): ZO.Task {
  t.sol = sol.slice(); t.given = given.slice();
  t.val = sol.map(() => ""); t.st = given.map((g) => (g ? "given" : ""));
  t.errors = 0; t.hintsUsed = 0; t.hintStage = 0; t.seen = {}; t.errLog = []; t.solved = false; t.revealed = [];
  const s = sd(t); s.hilfe = null; s.doppel = null; s.falsch = 0; s.stufe2Bezahlt = false;
  return t;
}
function bau(station: string, sol: readonly number[], luecken: readonly [number, number][], eingaben: readonly (number | "")[] = []): ZO.Task {
  const n = Math.round(Math.sqrt(sol.length));
  const given = sol.map(() => true);
  for (const [r, c] of luecken) given[ix(n, r, c)] = false;
  const t = setze(task(station, "K7P2Q"), sol, given);
  luecken.forEach(([r, c], k) => { if (eingaben[k] != null && eingaben[k] !== "") t.val[ix(n, r, c)] = String(eingaben[k]); });
  return t;
}
const PB: [number, number][] = [[1, 1], [1, 2], [2, 1], [2, 2]];
const PAB: [number, number][] = [...PB, [4, 4]];
const E1: [number, number][] = [[1, 1], [1, 2], [3, 1]];
const E3: [number, number][] = [[1, 1], [1, 2], [1, 3]];
/** Prüfen wie im Spiel: Vorprüfung, checkTask, Befund */
function pruefe(t: ZO.Task): { status: string; errs: ZO.ErrorKind[]; key: string | null; leer: boolean } {
  if (ZO.vorpruefung(t)) return { status: "leer", errs: [], key: null, leer: true };
  t.hintStage = 0;
  const r = ZO.checkTask(t);
  return { ...r, key: r.status === "wrong" ? ZO.befund(t) : null, leer: false };
}
const html = (t: ZO.Task, z: Partial<{ aktiv: number | null; hinweis: number | null; frisch: boolean }> = {}) => SV.brettHtml(t, 0, {}, { aktiv: null, hinweis: null, ...z });

afterEach(() => { vi.restoreAllMocks(); });
// Zeitgrenze für die Massentests (2000 Seeds je Station mit Rückverfolgung; in der Pipeline langsamer als lokal)
const LANG = 120000;

describe("AK-36.1 Gültiges Rätsel", () => {
  it("AK-36.1: T-36.1.1 Lösung voll, 1 bis n, jede Zeile und Spalte (ab 2c jedes Kästchen) genau einmal", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const n = NJE[s.id];
      expect(gueltig(t.sol, n, KAESTCHEN.has(s.id)), s.id + " " + t.seed).toBe(true);
      expect(sd(t).n).toBe(n);
    }
  }, LANG);
  it("AK-36.1: T-36.1.2 n je Station, Kästchen genau ab 2c (6×6: 3 breit × 2 hoch)", () => {
    for (const s of ST) {
      expect(SU.SUDOKU_DIMS[s.id].n, s.id).toBe(NJE[s.id]);
      expect(SU.SUDOKU_DIMS[s.id].kaestchen, s.id).toBe(KAESTCHEN.has(s.id));
    }
    expect(SU.kaestchenMass(6)).toEqual({ b: 3, h: 2 });
    expect(SU.kaestchenMass(4)).toEqual({ b: 2, h: 2 });
    expect(SU.einheiten({ n: 6, kaestchen: true }).filter((e) => e.art === "kaestchen").map((e) => e.felder)).toEqual(einheitenEigen(6, true).slice(12));
  });
  it("AK-36.1: T-36.1.3 given.length = n², Anzahl false = Lücken; Vorgaben stimmen mit sol", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      expect(t.given.length).toBe(NJE[s.id] ** 2);
      const l = lueckenVon(t);
      expect(l >= LUECKEN[s.id][0] && l <= LUECKEN[s.id][1], s.id + " " + l).toBe(true);
    }
  }, LANG);
  it("AK-36.1: T-36.1.4 Etiketten: Grösse, Zeichenart, Kästchen, Lücken, nötiger Schritt", () => {
    for (const s of ST) {
      const t = aufgaben(s.id)[0];
      const erwartet = ["groesse-" + NJE[s.id], FORMEN.has(s.id) ? "formen" : "zahlen", ...(KAESTCHEN.has(s.id) ? ["kaestchen"] : []), "luecken-" + lueckenVon(t), ...(OHNE[s.id] === "A" ? ["schritt-b"] : OHNE[s.id] === "AB" ? ["schritt-c"] : [])];
      expect(t.tags, s.id).toEqual(erwartet);
    }
  }, LANG);
});

describe("AK-36.2 Deterministisch", () => {
  it("AK-36.2: T-36.2.1 gleicher Code zweimal: Lösung, Lücken und Startsatz gleich", () => {
    for (const s of ST) for (const seed of ["K7P2Q", "ABCDE", "23456"]) {
      const a = task(s.id, seed), b = task(s.id, seed);
      expect(a.sol).toEqual(b.sol); expect(a.given).toEqual(b.given);
      for (const k of [0, 1, 2]) expect(SV.startSatz(a, k)).toBe(SV.startSatz(b, k));
    }
  });
  it("AK-36.2: T-36.2.2 kein Math.random in Erzeugen, Prüfen, Hilfen und Zeichnen; zweimal zeichnen gleich", () => {
    vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Math.random"); });
    for (const s of ST) {
      const t = task(s.id, "K7P2Q");
      const h1 = html(t, { aktiv: 0 }), h2 = html(t, { aktiv: 0 });
      expect(h1).toBe(h2);
      SV.brettHtml(t, 0, { static: true, sol: true }, { aktiv: null, hinweis: null });
      leisteHtml("", { gesperrt: false, ruhig: false }, SV.tasten(t));
      ZO.applyHint(t, null); ZO.applyHint(t, null); ZO.applyHint(t, null);
      for (let i = 0; i < t.sol.length; i++) if (!SU.sicher(t, i)) t.val[i] = String(t.sol[i]);
      expect(ZO.checkTask(t).status).toBe("ok");
    }
    expect(ZO.makeSheet("S3-K7P2Q")!.tasks).toHaveLength(2);
  });
  it("AK-36.2: T-36.2.3 Zufallsstart S1:<Seed> für Standard, S1a:<Seed> für die anderen; feste Codes festgehalten", () => {
    for (const s of ST) {
      const erwartet = SU.genSudoku(ZO.rngFrom(s.standard ? "S" + s.level + ":K7P2Q" : "S" + s.id + ":K7P2Q"), s.id);
      expect(task(s.id, "K7P2Q").sol, s.id).toEqual(erwartet.sol);
      expect(task(s.id, "K7P2Q").given, s.id).toEqual(erwartet.given);
    }
    expect(S_FESTE.map((c) => { const p = ZO.parseCode(c)!; const t = ZO.makeTask(p.type, p.level, p.seed, p.station); return SU.vorlageText(t.sol, t.given); })).toEqual(S_FESTE_AUFGABEN);
    let s = "";
    for (const st of ST) for (let k = 0; k < 100; k++) { const t = task(st.id, "S" + k); s += st.id + t.sol.join(",") + t.given.map(Number).join("") + ";"; }
    expect(fnv(s)).toBe(S_FINGERABDRUCK);
  });
  it("AK-36.2: T-36.2.4 Zeichenwahl ändert Code, Seed, Lösung und Schlüssel nicht; nur Zeichen und Startsatz k = 2", () => {
    const a = task("1c", "K7P2Q"), b = task("1c", "K7P2Q"), c = task("1c", "K7P2Q");
    b.anzeige = "formen"; c.anzeige = "otter";
    expect([b.sol, b.given, ZO.aufgabenSchluessel(b)]).toEqual([a.sol, a.given, ZO.aufgabenSchluessel(a)]);
    expect([c.sol, c.given, ZO.aufgabenSchluessel(c)]).toEqual([a.sol, a.given, ZO.aufgabenSchluessel(a)]);
    expect(html(a)).toBe(html(b));
    expect(html(c)).not.toBe(html(a));
    expect(SV.startSatz(c, 0)).toBe(SV.startSatz(a, 0));
    expect(SV.startSatz(c, 1)).toBe(SV.startSatz(a, 1));
    expect(SV.startSatz(c, 2)).not.toBe(SV.startSatz(a, 2));
    expect(ZO.parseCode("S1-K7P2Q")!.seed).toBe("K7P2Q");
  });
  it("AK-36.2: T-36.2.5 unbekannte Station: Rückfall auf die Standard-Station der Stufe", () => {
    expect(ZO.makeTask("S", 1, "ABCDE", "1d").station).toBe("1c");
    expect(ZO.makeTask("S", 2, "ABCDE", "9z").station).toBe("2c");
    expect(ZO.makeTask("S", 3, "ABCDE", "9z").sol).toEqual(ZO.makeTask("S", 3, "ABCDE").sol);
    const z = ZO.ziehAufgabe("S", "9z", []);
    expect(ST.map((s) => s.id)).toContain(z.task.station);
  });
});

// Stand des Otter-Sudoku beim Bau (Ticket 36); ändert er sich, ergeben bestehende S-Codes andere Aufgaben.
const S_FINGERABDRUCK = "30f7c58b";
const S_BLATT_FINGERABDRUCK = "5498e8a4";
const S_VORLAGEN_FINGERABDRUCK = "e4f4ce89";
const S_FESTE = ["S1-K7P2Q", "S2-K7P2Q", "S3-K7P2Q"];
// je Feld eine Ziffer (vorgegeben) oder ein Buchstabe a bis f (Lücke mit dem Wert 1 bis 6), Lesereihenfolge
const S_FESTE_AUFGABEN = ["b1c44c2a3d1b124c", "4123cb1dbd31acdb", "d6b1ec5acdb663eb1d2dac65cb6ed11edf3b"];

describe("AK-36.3 Eindeutig und ohne Raten", () => {
  it("AK-36.3: T-36.3.1 jede Vorlage und jede Aufgabe der 2000 Seeds hat genau 1 Lösung, und sie ist sol", () => {
    for (const s of ST) for (const t of [...vorlagenTasks(s.id), ...aufgaben(s.id)]) {
      const n = NJE[s.id], k = KAESTCHEN.has(s.id);
      expect(zaehle(vorgaben(t), n, k), s.id + " " + t.seed).toBe(1);
      expect(loeseEigen(vorgaben(t), n, k, "ABC")).toEqual(t.sol);
    }
  }, LANG);
  it("AK-36.3: T-36.3.2 eigener Löser mit den Schritten der Station füllt das Gitter vollständig und richtig", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) expect(loeseEigen(vorgaben(t), NJE[s.id], KAESTCHEN.has(s.id), SCHRITTE[s.id]), s.id + " " + t.seed).toEqual(t.sol);
  }, LANG);
  it("AK-36.3: T-36.3.3 nötig: 1c, 2a, 2b, 3a nicht mit A allein; 3b, 3c nicht mit A und B allein", () => {
    for (const s of ST) if (OHNE[s.id]) for (const t of aufgaben(s.id)) expect(loeseEigen(vorgaben(t), NJE[s.id], KAESTCHEN.has(s.id), OHNE[s.id]).includes(0), s.id + " " + t.seed).toBe(true);
  }, LANG);
  it("AK-36.3: T-36.3.4 Gegenprobe: 1a und 1b mit A allein lösbar, 2c und 2d mit A und B", () => {
    for (const [st, sch] of [["1a", "A"], ["1b", "A"], ["2c", "AB"], ["2d", "AB"]]) for (const t of aufgaben(st)) expect(loeseEigen(vorgaben(t), NJE[st], KAESTCHEN.has(st), sch)).toEqual(t.sol);
  }, LANG);
  it("AK-36.3: T-36.3.5 loeseSudoku und naechsterSchritt stimmen mit dem eigenen Löser überein; P-B nur mit A und B", () => {
    for (const s of ST) for (const t of aufgaben(s.id).slice(0, 300)) {
      const g = SU.gitterVon(s.id), sch = SU.SUDOKU_DIMS[s.id].schritte;
      const r = SU.loeseSudoku(vorgaben(t), g, sch);
      expect(r.voll).toBe(true); expect(r.raster).toEqual(t.sol);
      for (const f of r.folge) expect(sch).toContain(f.schritt);
      const ohne = SU.ohneNoetig(SU.SUDOKU_DIMS[s.id]);
      if (ohne) expect(SU.loeseSudoku(vorgaben(t), g, ohne).voll).toBe(false);
    }
    const pb = L4.map((v, i) => (PB.some(([r, c]) => ix(4, r, c) === i) ? 0 : v));
    expect(SU.loeseSudoku(pb, { n: 4, kaestchen: false }, ["A"]).voll).toBe(false);
    expect(SU.naechsterSchritt(pb, { n: 4, kaestchen: false }, ["A"])).toBeNull();
    expect(SU.loeseSudoku(pb, { n: 4, kaestchen: false }, ["A", "B"]).raster).toEqual(L4);
    expect(loeseEigen(pb, 4, false, "A").includes(0)).toBe(true);
    expect(loeseEigen(pb, 4, false, "AB")).toEqual(L4);
  }, LANG);
  it("AK-36.3: T-36.3.6 P-B genau 1 Lösung; mehrdeutiges Gitter 2 Lösungen, Löser füllt es nicht", () => {
    const pb = L4.map((v, i) => (PB.some(([r, c]) => ix(4, r, c) === i) ? 0 : v));
    expect(zaehle(pb, 4, false)).toBe(1);
    expect(SU.zaehleLoesungen(pb, { n: 4, kaestchen: false })).toBe(1);
    const zwei = L4.map((v, i) => ([ix(4, 1, 1), ix(4, 1, 3), ix(4, 2, 1), ix(4, 2, 3)].includes(i) ? 0 : v));
    for (const k of [false, true]) {
      expect(zaehle(zwei, 4, k)).toBe(2);
      expect(SU.zaehleLoesungen(zwei, { n: 4, kaestchen: k })).toBe(2);
      expect(SU.loeseSudoku(zwei, { n: 4, kaestchen: k }, ["A", "B", "C"]).voll).toBe(false);
    }
  });
});

describe("AK-36.4 Stationen", () => {
  it("AK-36.4: T-36.4.1 zehn Stationen mit den Namen der Pädagogin, Standard 1c, 2c, 3c", () => {
    expect(ST.map((s) => s.id)).toEqual(["1a", "1b", "1c", "2a", "2b", "2c", "2d", "3a", "3b", "3c"]);
    expect(ST.map((s) => s.name)).toEqual(["Drei Zeichen", "Vier Zeichen", "Zeile und Spalte", "Zahlen 1 bis 4", "Mehr Lücken", "Kästchen dazu", "Viele Lücken", "Zahlen 1 bis 6", "Wo kann es hin?", "Grosses Rätsel"]);
    expect(ST.filter((s) => s.standard).map((s) => s.id)).toEqual(["1c", "2c", "3c"]);
    for (const k of [1, 2, 3]) expect(ST.filter((s) => s.level === k).length).toBeLessThanOrEqual(4);
    expect(new Set(ST.map((s) => s.name)).size).toBe(ST.length);
  });
  it("AK-36.4: T-36.4.2 Lückenbereich je Station; Ränder 2c 8 und 9, 2d 10 bis 12, 3b 19 und 20 kommen vor", () => {
    for (const s of ST) {
      expect(SU.SUDOKU_DIMS[s.id].luecken, s.id).toEqual(LUECKEN[s.id]);
      for (const t of aufgaben(s.id)) { const l = lueckenVon(t); expect(l >= LUECKEN[s.id][0] && l <= LUECKEN[s.id][1]).toBe(true); }
    }
    const vorkommen = (st: string) => new Set(SUDOKU_VORLAGEN[st].map((v) => SU.vorlageLesen(v).given.filter((g) => !g).length));
    expect([...vorkommen("2c")].sort()).toEqual([8, 9]);
    expect([...vorkommen("2d")].sort((a, b) => a - b)).toEqual([10, 11, 12]);
    expect([...vorkommen("3b")].sort()).toEqual([19, 20]);
  }, LANG);
  it("AK-36.4: T-36.4.3 1a: je Zeile genau 1 Lücke, keine Spalte ohne Vorgabe", () => {
    for (const t of [...vorlagenTasks("1a"), ...aufgaben("1a")]) for (let k = 0; k < 3; k++) {
      expect([0, 1, 2].filter((c) => !t.given[k * 3 + c]).length).toBe(1);
      expect([0, 1, 2].some((r) => t.given[r * 3 + k])).toBe(true);
    }
  }, LANG);
  it("AK-36.4: T-36.4.4 genau eine Stellschraube, ausser den fünf Ausnahmen", () => {
    const AUSNAHMEN = ["1a→1b", "1b→1c", "2b→2c", "2d→3a", "3a→3b"];
    const SCHRAUBEN = ["n", "kaestchen", "zeichen", "luecken", "noetig"] as const;
    for (let k = 1; k < ST.length; k++) {
      const a = SU.SUDOKU_DIMS[ST[k - 1].id], b = SU.SUDOKU_DIMS[ST[k].id];
      const diff = SCHRAUBEN.filter((x) => JSON.stringify(a[x]) !== JSON.stringify(b[x]));
      const name = ST[k - 1].id + "→" + ST[k].id;
      if (AUSNAHMEN.includes(name)) expect(diff.length, name).toBeGreaterThan(1);
      else expect(diff.length, name + " " + diff.join(",")).toBe(1);
    }
    const nur = (a: string, b: string) => (["n", "kaestchen", "zeichen", "luecken", "noetig"] as const).filter((x) => JSON.stringify(SU.SUDOKU_DIMS[a][x]) !== JSON.stringify(SU.SUDOKU_DIMS[b][x]));
    expect(nur("1c", "2a")).toEqual(["zeichen"]);
    expect(nur("2a", "2b")).toEqual(["luecken"]);
    expect(nur("2c", "2d")).toEqual(["luecken"]);
    expect(nur("3b", "3c")).toEqual(["luecken"]);
  });
  it("AK-36.4: T-36.4.5 stufenVon S = 1, 2, 3; Standard 1c, 2c, 3c", () => {
    expect(ZO.stufenVon("S")).toEqual([1, 2, 3]);
    expect([1, 2, 3].map((k) => ZO.standardStation("S", k as ZO.Level)!.id)).toEqual(["1c", "2c", "3c"]);
  });
});

describe("AK-36.5 Vorlagen und Umformungen", () => {
  it("AK-36.5: T-36.5.1 keine Station ohne Vorlage; leere Liste wirft beim Erzeugen", () => {
    for (const s of ST) expect(SUDOKU_VORLAGEN[s.id].length, s.id).toBeGreaterThanOrEqual(20);
    expect(() => SU.genSudoku(ZO.rngFrom("x"), "2c", { ...SUDOKU_VORLAGEN, "2c": [] })).toThrow();
  });
  it("AK-36.5: T-36.5.2 jede Vorlage erfüllt AK-36.1, AK-36.3 und AK-36.4", () => {
    for (const s of ST) for (const v of SUDOKU_VORLAGEN[s.id]) {
      const { sol, given } = SU.vorlageLesen(v), n = NJE[s.id], k = KAESTCHEN.has(s.id);
      expect(gueltig(sol, n, k), s.id + " " + v).toBe(true);
      const roh = sol.map((x, i) => (given[i] ? x : 0));
      const l = given.filter((g) => !g).length;
      expect(l >= LUECKEN[s.id][0] && l <= LUECKEN[s.id][1]).toBe(true);
      expect(zaehle(roh, n, k)).toBe(1);
      expect(loeseEigen(roh, n, k, SCHRITTE[s.id])).toEqual(sol);
      if (OHNE[s.id]) expect(loeseEigen(roh, n, k, OHNE[s.id]).includes(0)).toBe(true);
    }
  }, LANG);
  it("AK-36.5: T-36.5.3 Umformung erhält Lückenzahl, Eindeutigkeit und nötige Schritte; 1a bleibt je Zeile 1 Lücke", () => {
    for (const s of ST) for (let k = 0; k < 200; k++) {
      const vt = SUDOKU_VORLAGEN[s.id][k % SUDOKU_VORLAGEN[s.id].length], v = SU.vorlageLesen(vt);
      const u = SU.umformen(ZO.rngFrom("u" + k), v, s.id), n = NJE[s.id], kk = KAESTCHEN.has(s.id);
      expect(u.given.filter((g) => !g).length).toBe(v.given.filter((g) => !g).length);
      expect(gueltig(u.sol, n, kk)).toBe(true);
      const roh = u.sol.map((x, i) => (u.given[i] ? x : 0));
      expect(zaehle(roh, n, kk)).toBe(1);
      expect(loeseEigen(roh, n, kk, SCHRITTE[s.id])).toEqual(u.sol);
      if (OHNE[s.id]) expect(loeseEigen(roh, n, kk, OHNE[s.id]).includes(0)).toBe(true);
      if (s.id === "1a") for (let r = 0; r < 3; r++) expect([0, 1, 2].filter((c) => !u.given[r * 3 + c]).length).toBe(1);
    }
    expect(SU.spiegelbar("1a")).toBe(false);
  }, LANG);
  it("AK-36.5: T-36.5.4 Vielfalt: 1a alle 12 Lösungen; 4×4 mindestens 500, 6×6 mindestens 1900 verschiedene Rätsel", () => {
    expect(new Set(aufgaben("1a").map((t) => t.sol.join(""))).size).toBe(12);
    const raetsel = (st: string) => new Set(aufgaben(st).map((t) => t.sol.join("") + t.given.map(Number).join(""))).size;
    for (const st of ["1b", "1c", "2a", "2b", "2c", "2d"]) expect(raetsel(st), st).toBeGreaterThanOrEqual(500);
    for (const st of ["3a", "3b", "3c"]) expect(raetsel(st), st).toBeGreaterThanOrEqual(1900);
  }, LANG);
  it("AK-36.5: T-36.5.5 Fingerabdruck der Vorlagen und der Blätter festgehalten", () => {
    expect(fnv(JSON.stringify(SUDOKU_VORLAGEN))).toBe(S_VORLAGEN_FINGERABDRUCK);
    let b = "";
    for (const c of ["S1-K7P2Q", "S2-K7P2Q", "S3-K7P2Q", "S1A-ABCDE", "S1B-T5HQ9", "S2A-23456", "S2B-K7P2Q", "S2D-ABCDE", "S3A-T5HQ9", "S3B-23456"]) { const sh = ZO.makeSheet(c)!; b += sh.code + ":" + sh.tasks.map((t) => t.sol.join(",") + "|" + t.given.map(Number).join("")).join("/") + ";"; }
    expect(fnv(b)).toBe(S_BLATT_FINGERABDRUCK);
    expect(vorlagenSrc).toContain("FÜR IMMER FEST");
  });
  it("AK-36.5: T-36.5.6 keine Suche zur Laufzeit: 3b und 3c im Mittel unter 1 ms", () => {
    for (const st of ["3b", "3c"]) {
      const t0 = performance.now();
      for (let k = 0; k < 10000; k++) task(st, "Z" + k);
      expect((performance.now() - t0) / 10000, st).toBeLessThan(1);
    }
    expect(sudokuSrc).not.toMatch(/while\s*\(/);
  }, LANG);
});

describe("AK-36.6 Codes", () => {
  it("AK-36.6: T-36.6.1 makeCode für jede Station, Standard ohne Buchstaben; parseCode liefert Typ, Stufe, Station", () => {
    for (const s of ST) {
      const c = ZO.makeCode("S", s.level, s.id);
      expect(c).toMatch(/^S[123][ABD]?-[A-HJ-NP-Z2-9]{5}$/);
      expect(/^S[123]-/.test(c)).toBe(!!s.standard);
      const p = ZO.parseCode(c)!;
      expect([p.type, p.level, p.station]).toEqual(["S", s.level, s.id]);
    }
  });
  it("AK-36.6: T-36.6.2 S1C- wird S1-, gleiche Aufgabe; Kleinschreibung und Leerzeichen", () => {
    for (const k of [1, 2, 3]) {
      const p = ZO.parseCode(`S${k}C-K7P2Q`)!;
      expect(p.code).toBe(`S${k}-K7P2Q`);
      expect(ZO.makeTask(p.type, p.level, p.seed, p.station).sol).toEqual(ZO.makeTask("S", k as ZO.Level, "K7P2Q").sol);
    }
    expect(ZO.parseCode("s2 - k7p2q")!.code).toBe("S2-K7P2Q");
  });
  it("AK-36.6: T-36.6.3 ungültige Codes ergeben null", () => {
    for (const c of ["S1D-K7P2Q", "S3D-K7P2Q", "S2E-K7P2Q", "S4-K7P2Q", "S0-K7P2Q", "S-K7P2Q", "S2-ABCD", "S2-ABCDI"]) expect(ZO.parseCode(c), c).toBeNull();
    expect(ZO.makeSheet("S1D-K7P2Q")).toBeNull();
  });
  it("AK-36.6: T-36.6.4 kein Übersprechen: M2-, Z2-, S2- sind verschiedene Typen", () => {
    expect(["M2-K7P2Q", "Z2-K7P2Q", "S2-K7P2Q"].map((c) => ZO.parseCode(c)!.type)).toEqual(["M", "Z", "S"]);
    expect(ZO.makeTask("Z", 2, "K7P2Q").sol).toEqual([45, 14, 19, 12, 13, 15, 17, 18, 11, 16]);
  });
});

describe("AK-36.7 Keine Doppel", () => {
  it("AK-36.7: T-36.7.1 Schlüssel S: plus Lösung; andere Lücken gleich, gespiegelt anders, Zeichenwahl ohne Wirkung", () => {
    const a = bau("1c", L4, PB), b = bau("1c", L4, PAB);
    expect(ZO.aufgabenSchluessel(a)).toBe("S:" + L4.join(","));
    expect(ZO.aufgabenSchluessel(b)).toBe(ZO.aufgabenSchluessel(a));
    const gespiegelt = bau("1c", L4.map((_, i) => L4[(i % 4) * 4 + Math.floor(i / 4)]).reverse(), PB);
    expect(ZO.aufgabenSchluessel(gespiegelt)).not.toBe(ZO.aufgabenSchluessel(a));
    a.anzeige = "otter";
    expect(ZO.aufgabenSchluessel(a)).toBe("S:" + L4.join(","));
  });
  it("AK-36.7: T-36.7.2 ziehAufgabe: je Station 2000 Einheiten zu 5 ohne zwei gleiche Schlüssel (besonders 1a)", () => {
    vi.spyOn(Math, "random").mockImplementation(((r) => () => r())(ZO.rngFrom("einheiten")));
    for (const s of ST) for (let e = 0; e < (s.id === "1a" ? 2000 : 200); e++) {
      const bisher: string[] = [];
      for (let k = 0; k < 5; k++) { const z = ZO.ziehAufgabe("S", s.id, bisher); expect(z.task.station).toBe(s.id); bisher.push(ZO.aufgabenSchluessel(z.task)); }
      expect(new Set(bisher).size, s.id).toBe(5);
    }
  }, LANG);
  it("AK-36.7: T-36.7.3 makeSheet: 6, 4 bzw. 2 Aufgaben aus der Station, keine zwei gleichen Schlüssel, reproduzierbar", () => {
    for (const s of ST) for (let k = 0; k < (s.id === "1a" ? 1000 : 200); k++) {
      const code = `S${s.level}${s.standard ? "" : s.id[1].toUpperCase()}-${seedOf(k)}`;
      const sh = ZO.makeSheet(code)!;
      expect(sh.tasks.length).toBe(NJE[s.id] === 3 ? 6 : NJE[s.id] === 4 ? 4 : 2);
      expect(sh.tasks.every((t) => t.station === s.id)).toBe(true);
      expect(new Set(sh.tasks.map(ZO.aufgabenSchluessel)).size).toBe(sh.tasks.length);
      if (k < 5) expect(ZO.makeSheet(code)!.tasks.map((t) => t.sol)).toEqual(sh.tasks.map((t) => t.sol));
    }
  }, LANG);
  it("AK-36.7: T-36.7.4 die Doppel-Tests laufen über alle TYPEN, S ist darin", () => {
    expect(ZO.TYPEN).toContain("S");
    expect(lies("./blatt.test.ts")).toContain("for (const ty of ZO.TYPEN)");
  });
});

describe("AK-36.8 Bisheriges bitgleich", () => {
  it("AK-36.8: T-36.8.1 Fingerabdrücke der anderen Spiele und der Flussfahrt unverändert festgehalten", () => {
    expect(lies("./kiosk.test.ts")).toContain('const K_FINGERABDRUCK = "836b5797";');
    expect(lies("./kiosk.test.ts")).toContain('const K_BLATT_FINGERABDRUCK = "e807d057";');
    expect(lies("./uhr.test.ts")).toContain('const U_FINGERABDRUCK = "4e8cbf11";');
    expect(lies("./uhr.test.ts")).toContain('const U_BLATT_FINGERABDRUCK = "0674f976";');
    expect(lies("./zauber.test.ts")).toContain('const Z_FINGERABDRUCK = "8cd040e4";');
    expect(lies("./zauber.test.ts")).toContain('const Z_BLATT_FINGERABDRUCK = "33af12a0";');
    expect(lies("./zauber.test.ts")).toContain('expect(fingerabdruecke(["M", "R", "H", "K", "U"])).toEqual(VORHER_31);');
    expect(lies("./muschel.test.ts")).toContain('const FLUSS_FINGERABDRUCK = { fahrplan: "f2f03c2f", ablauf: "81639e44" };');
  });
  it("AK-36.8: T-36.8.2 classifyError unverändert; checkTask ohne folgefehler für M, R, H, K, U wie vorher", () => {
    expect([ZO.classifyError(34, 24), ZO.classifyError(25, 24), ZO.classifyError(42, 24), ZO.classifyError(30, 24), ZO.classifyError(3, 4)]).toEqual(["zehner", "knapp", "dreher", "andere", "knapp"]);
    for (const ty of ["M", "R", "H", "K", "U"] as const) expect(ZO.LOGIK[ty]?.folgefehler, ty).toBeUndefined();
  });
  it("AK-36.8: T-36.8.3 tippeZiffer ohne erlaubt wie vorher; maxStellen 1 nur im Sudoku", () => {
    for (const ty of ["M", "R", "H", "K", "U", "Z"] as const) {
      expect(ZO.LOGIK[ty]?.erlaubt, ty).toBeUndefined();
      const t = ZO.makeTask(ty, 2, "K7P2Q");
      const i = t.given.findIndex((g) => !g);
      for (const d of ["0", "5", "9"]) expect(ZO.erlaubt(t, i, d)).toBe(true);
      expect(ZO.maxStellen(t, i)).toBeGreaterThan(1);
      t.val[i] = "12"; const m = ZO.maxStellen(t, i);
      if (m === 2) expect(ZO.tippeZiffer(t, i, "3")).toBe("12");
      if (m === 3) { expect(ZO.tippeZiffer(t, i, "3")).toBe("123"); t.val[i] = "123"; expect(ZO.tippeZiffer(t, i, "4")).toBe("123"); }
    }
    const s = bau("1c", L4, PB);
    expect(ZO.tippeZiffer(s, 0, "2")).toBe("2");
    s.val[0] = "2"; expect(ZO.tippeZiffer(s, 0, "3")).toBe("3");
  });
  it("AK-36.8: T-36.8.4 leisteHtml ohne drittes Argument bytegleich zur Basis e55a9d4 (Spiel und Prüfmodus)", () => {
    const K = ['<button class="btn orange" data-act="check">Prüfen</button>', '<button class="btn orange" data-act="checkAll">Alles prüfen</button>', '<button class="btn alt" data-act="tool">W</button><button class="btn alt" data-act="hint">H</button><button class="btn orange" data-act="check">Prüfen</button>'];
    let s = "", s2 = "";
    for (const k of K) for (const g of [false, true]) for (const r of [false, true]) { s += leisteHtml(k, { gesperrt: g, ruhig: r }) + "\n"; s2 += leisteHtml(k, { gesperrt: g, ruhig: r }, null) + "\n"; }
    // Fingerabdruck berechnet mit src/leiste.ts von main e55a9d4 (gleiche zwölf Fälle)
    expect(fnv(s)).toBe("161d7bf5");
    expect(s2).toBe(s);
  });
  it("AK-36.8: T-36.8.5 applyHint ohne aufdeckFeld deckt wie vorher das erste nicht grüne Feld auf", () => {
    for (const ty of ["K", "U", "Z"] as const) expect(ZO.LOGIK[ty]?.aufdeckFeld, ty).toBeUndefined();
    const t = ZO.makeTask("R", 2, "K7P2Q");
    ZO.applyHint(t); const r = ZO.applyHint(t);
    expect(r.cell).toBe(t.given.findIndex((g) => !g));
  });
});

describe("AK-36.9 Eingabe", () => {
  it("AK-36.9: T-36.9.1 1c: Taste 2, dann 3 ersetzt", () => {
    const t = bau("1c", L4, PB);
    t.val[0] = ZO.tippeZiffer(t, 0, "2"); expect(t.val[0]).toBe("2");
    t.val[0] = ZO.tippeZiffer(t, 0, "3"); expect(t.val[0]).toBe("3");
    expect(ui).toContain("t.val[a.i] = ZO.tippeZiffer(t, a.i, d);");
  });
  it("AK-36.9: T-36.9.2 nur 1 bis n wirken (3×3: 4 nicht; 6×6: 6 ja, 7 nicht), auch im Prüfmodus", () => {
    const t4 = bau("1c", L4, PB);
    for (const d of ["0", "5", "9"]) { expect(ZO.erlaubt(t4, 0, d)).toBe(false); expect(ZO.tippeZiffer(t4, 0, d)).toBe(""); }
    const t3 = bau("1a", L3, [[1, 1], [2, 2], [3, 3]]);
    expect(ZO.erlaubt(t3, 0, "4")).toBe(false); expect(ZO.erlaubt(t3, 0, "3")).toBe(true);
    const t6 = task("3c", "K7P2Q");
    expect(ZO.erlaubt(t6, 0, "6")).toBe(true); expect(ZO.erlaubt(t6, 0, "7")).toBe(false);
    const sh = ZO.makeSheet("S1-K7P2Q")!;
    expect(ZO.erlaubt(sh.tasks[0], 0, "5")).toBe(false);
    expect(ui).toContain("if (!ZO.erlaubt(t, a.i, d)) return;");
  });
  it("AK-36.9: T-36.9.3 Löschen leert, leeres Feld bleibt leer", () => {
    expect(ui).toContain("t.val[a.i] = t.val[a.i].slice(0, -1);");
    const t = bau("1c", L4, PB); t.val[0] = "2";
    t.val[0] = t.val[0].slice(0, -1); expect(t.val[0]).toBe("");
    t.val[0] = t.val[0].slice(0, -1); expect(t.val[0]).toBe("");
  });
  it("AK-36.9: T-36.9.4 Vorgaben keine Knöpfe; grün nimmt nichts an; orange wird ersetzt und verliert das Band", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    const h = html(t);
    for (let i = 0; i < 16; i++) expect(h.includes(`data-act="cell" data-t="0" data-i="${i}"`), String(i)).toBe(!t.given[i]);
    pruefe(t);
    expect(html(t)).toContain("sd-band");
    expect(ui).toContain('if (t.st[a.i] === "ok" || t.given[a.i]) return;');
    expect(ui).toContain('if (t.st[a.i] === "bad") { t.st[a.i] = ""; t.val[a.i] = ""; }');
    const f = sd(t).doppel!.feld; t.st[f] = ""; t.val[f] = "4";
    expect(html(t)).not.toContain("sd-band");
  });
  it("AK-36.9: T-36.9.5 Start: erstes leeres Feld in Leserichtung aktiv", () => {
    expect(ui).toContain("S.tasks = [t]; S.active = null; step(1);");
    const t = bau("1c", L4, [[2, 3], [1, 4], [3, 1]]);
    expect(t.given.findIndex((g) => !g)).toBe(ix(4, 1, 4));
  });
  it("AK-36.9: T-36.9.6 eingabeSatz: ohne Feld, nach dem letzten leeren Feld, sonst null", () => {
    const t = bau("1c", L4, PB);
    expect(SV.eingabeSatz(t, null, false)).toBe("Tippe zuerst ein leeres Feld an.");
    t.val[0] = "1";
    expect(SV.eingabeSatz(t, 0, true)).toBeNull();
    t.val[1] = "2"; t.val[4] = "3"; t.val[5] = "4";
    expect(SV.eingabeSatz(t, 5, true)).toBe("Alle Felder sind voll. Tippe auf Prüfen.");
    expect(SV.eingabeSatz(t, 5, false)).toBeNull();
    expect(ui).toContain("if (S.screen !== \"play\" || !t || !ansicht(t.type) || !ansicht(t.type).eingabeSatz) return;");
  });
  it("AK-36.9: T-36.9.7 andere Spiele ohne eingabeSatz", () => {
    for (const ty of ["K", "U", "Z"] as const) expect(ANSICHT[ty]?.eingabeSatz, ty).toBeUndefined();
  });
});

describe("AK-36.10 Entf in allen Spielen", () => {
  it("AK-36.10: T-36.10.1 Delete im selben Zweig wie Backspace, nach Eingabefeld, Bildschirm und Fenster", () => {
    const k = ui.slice(ui.indexOf('document.addEventListener("keydown"'));
    const zeile = 'else if (e.key === "Backspace" || e.key === "Delete") act("back", {});';
    expect(k).toContain(zeile);
    const pos = k.indexOf(zeile);
    expect(k.indexOf("INPUT")).toBeGreaterThan(-1);
    expect(k.indexOf("INPUT")).toBeLessThan(pos);
    expect(k.indexOf('if (S.screen !== "play" && S.screen !== "check") return;')).toBeLessThan(pos);
    expect(k.indexOf("if (S.overlay")).toBeLessThan(pos);
    expect(ui.split('"Delete"').length - 1).toBe(1);
  });
  it("AK-36.10: T-36.10.2 kein Delete in Flussfahrt und Muschelsuche", () => {
    expect(flussUiSrc).not.toContain("Delete");
    expect(muschelUiSrc).not.toContain("Delete");
  });
});

describe("AK-36.11 Tastatur und ↑/↓", () => {
  // Lage aus dem Brett: Feld 100, Lücke 3, zwischen den Kästchen eine Spur 4 dazu (wie --sd-kgrenze bei Rand 5 und Lücke 3)
  const lage = (t: ZO.Task): FeldLage<number>[] => {
    const n = sd(t).n, { b, h } = sd(t).kaestchen ? mass(n) : { b: n, h: n };
    return t.sol.map((_, i) => i).filter((i) => !SU.sicher(t, i)).map((i) => {
      const r = Math.floor(i / n), c = i % n;
      return { key: i, x: c * 103 + Math.floor(c / b) * 4 + 50, y: r * 103 + Math.floor(r / h) * 4 + 50, h: 100 };
    });
  };
  const ziel = (t: ZO.Task, aktiv: number, r: "auf" | "ab") => { const l = lage(t); return feldSenkrecht(l, l.find((f) => f.key === aktiv)!, r)?.key ?? null; };
  const offen = (t: ZO.Task) => t.sol.map((_, i) => i).filter((i) => !t.given[i] && t.st[i] !== "ok");
  it("AK-36.11: T-36.11.1 Reihenfolge der offenen Felder in P-AB, nach Prüfen ohne das grüne", () => {
    const t = bau("1c", L4, PAB);
    expect(offen(t)).toEqual([ix(4, 1, 1), ix(4, 1, 2), ix(4, 2, 1), ix(4, 2, 2), ix(4, 4, 4)]);
    t.st[ix(4, 1, 2)] = "ok";
    expect(offen(t)).toEqual([ix(4, 1, 1), ix(4, 2, 1), ix(4, 2, 2), ix(4, 4, 4)]);
  });
  it("AK-36.11: T-36.11.2 ↑/↓ im 4×4 mit Kästchen springt über Zeile 3", () => {
    const t = bau("2c", L4, PAB);
    expect(ziel(t, ix(4, 2, 2), "ab")).toBe(ix(4, 4, 4));
    expect(ziel(t, ix(4, 4, 4), "auf")).toBe(ix(4, 2, 2));
  });
  it("AK-36.11: T-36.11.3 Gleichstand: das linke", () => {
    const t = bau("1c", L4, [[1, 2], [2, 1], [2, 3]]);
    expect(ziel(t, ix(4, 1, 2), "ab")).toBe(ix(4, 2, 1));
  });
  it("AK-36.11: T-36.11.4 ohne Ziel bleibt das Feld", () => {
    expect(ziel(bau("1c", L4, PB), ix(4, 1, 1), "auf")).toBeNull();
  });
  it("AK-36.11: T-36.11.5 6×6 über Kästchengrenzen: waagrecht nächste Lücke", () => {
    const t = task("3c", "K7P2Q");
    for (const f of lage(t)) for (const r of ["auf", "ab"] as const) {
      const z = ziel(t, f.key, r);
      if (z == null) continue;
      const l = lage(t), zf = l.find((x) => x.key === z)!;
      const zeileZ = l.filter((x) => Math.abs(x.y - zf.y) < 1);
      expect(Math.min(...zeileZ.map((x) => Math.abs(x.x - f.x)))).toBeCloseTo(Math.abs(zf.x - f.x), 5);
    }
    expect(ui).toContain("else if (e.key === \"ArrowRight\" || e.key === \"Tab\") { e.preventDefault(); act(\"next\", {}); }");
  });
});

describe("AK-36.12 Prüfen", () => {
  it("AK-36.12: T-36.12.1 mit leerem Feld: Satz, nichts gefärbt, nichts gezählt", () => {
    const t = bau("1c", L4, PAB, [1, 2, 3, 4, ""]);
    expect(ZO.vorpruefung(t)).toBe("leer");
    expect(SV.satz(t, "leer")).toBe("Fülle erst alle leeren Felder aus, dann prüfe ich.");
    expect(pruefe(t).leer).toBe(true);
    expect(t.st.filter((s) => s === "ok" || s === "bad")).toHaveLength(0);
    expect(t.errors).toBe(0);
  });
  it("AK-36.12: T-36.12.2 alles richtig: gelöst, 0 Fehler, alle grün", () => {
    const t = bau("1c", L4, PAB, [1, 2, 3, 4, 1]);
    expect(pruefe(t).status).toBe("ok");
    expect([t.solved, t.errors]).toEqual([true, 0]);
    expect(t.st.every((s) => s === "ok" || s === "given")).toBe(true);
  });
  it("AK-36.12: T-36.12.3 dieselbe falsche Eingabe zählt einmal, ein anderer falscher Wert mit Doppel neu", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    pruefe(t); const e = t.errors;
    t.st[ix(4, 3, 1)] = "bad"; pruefe(t);
    expect(t.errors).toBe(e);
    const f = ix(4, 3, 1); t.st[f] = ""; t.val[f] = "4"; pruefe(t);
    expect(t.errors).toBe(e + 1);
  });
  it("AK-36.12: T-36.12.4 grün gesperrt, orange offen (Knopf im Brett)", () => {
    const t = bau("1c", L4, E1, [1, 1, 1]);
    pruefe(t);
    const h = html(t);
    expect(h).not.toContain(`data-i="${ix(4, 1, 1)}"`);
    expect(h).toContain(`data-i="${ix(4, 1, 2)}"`);
  });
});

describe("AK-36.13 Fehlerart «doppelt», nur echte Doppel", () => {
  it("AK-36.13: T-36.13.1 E1 (1c): drei orange, ein Folgefehler, 2 Fehler doppelt, seen mit allen dreien", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    const r = pruefe(t);
    expect([ix(4, 1, 1), ix(4, 1, 2), ix(4, 3, 1)].map((i) => t.st[i])).toEqual(["bad", "bad", "bad"]);
    expect(SU.folgeFelder(t)).toEqual([ix(4, 1, 1)]);
    expect(t.errors).toBe(2); expect(t.errLog).toEqual(["doppelt", "doppelt"]); expect(r.errs).toEqual(["doppelt", "doppelt"]);
    expect(Object.keys(t.seen).sort()).toEqual([`${ix(4, 1, 1)}:2`, `${ix(4, 1, 2)}:1`, `${ix(4, 3, 1)}:1`].sort());
  });
  it("AK-36.13: T-36.13.2 weiter mit E1: Z3S1 = 2, schon gesehene zählen nicht nochmals", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    pruefe(t);
    const f = ix(4, 3, 1); t.st[f] = ""; t.val[f] = "2";
    pruefe(t);
    expect(t.st[f]).toBe("ok");
    expect(t.errors).toBe(2);
  });
  it("AK-36.13: T-36.13.3 E1 mit Kästchen (2c): + 2", () => {
    const t = bau("2c", L4, E1, [2, 1, 1]);
    pruefe(t);
    expect(t.errors).toBe(2); expect(t.errLog).toEqual(["doppelt", "doppelt"]);
  });
  it("AK-36.13: T-36.13.4 E3: alle drei zählen", () => {
    const t = bau("1c", L4, E3, [2, 3, 2]);
    pruefe(t);
    expect(t.errors).toBe(3); expect(t.errLog).toEqual(["doppelt", "doppelt", "doppelt"]);
  });
  it("AK-36.13: T-36.13.5 Massenprobe: nur doppelt, gezählte Felder haben ein Doppel, Folgefehler keines, erstes Prüfen mindestens 1", () => {
    const doppelEigen = (t: ZO.Task, i: number, n: number, k: boolean) => {
      const w = (j: number) => (t.given[j] || t.st[j] === "ok" ? t.sol[j] : Number(t.val[j]));
      return einheitenEigen(n, k).some((u) => u.includes(i) && u.some((j) => j !== i && w(j) === w(i)));
    };
    for (const s of ST) {
      const n = NJE[s.id], kk = KAESTCHEN.has(s.id), r = ZO.rngFrom("masse" + s.id);
      const vorl = vorlagenTasks(s.id);
      for (let k = 0; k < 5000; k++) {
        const v = vorl[k % vorl.length], t = setze(task(s.id, "K7P2Q"), v.sol, v.given);
        const offen = t.sol.map((_, i) => i).filter((i) => !t.given[i]);
        const art = k % 3;
        for (const i of offen) t.val[i] = String(t.sol[i]);
        if (art === 0) for (const i of offen) t.val[i] = String(1 + Math.floor(r() * n));
        else if (art === 1) { const i = offen[Math.floor(r() * offen.length)]; t.val[i] = String(t.sol[i] === 3 && n >= 4 ? 4 : t.sol[i] === 4 ? 3 : (t.sol[i] % n) + 1); }
        else if (offen.length > 1) { const a = offen[Math.floor(r() * offen.length)], b = offen[Math.floor(r() * offen.length)]; [t.val[a], t.val[b]] = [t.val[b], t.val[a]]; }
        const falschGitter = offen.some((i) => t.val[i] !== String(t.sol[i]));
        const rr = ZO.checkTask(t);
        const bad = t.st.filter((x) => x === "bad").length;
        const folge = SU.folgeFelder(t);
        for (const i of folge) expect(doppelEigen(t, i, n, kk)).toBe(false);
        for (const kind of t.errLog) expect(kind).toBe("doppelt");
        expect(rr.errs.length).toBeLessThanOrEqual(bad);
        const gezaehlt = t.st.map((x, i) => (x === "bad" && !folge.includes(i) ? i : -1)).filter((i) => i >= 0);
        for (const i of gezaehlt) expect(doppelEigen(t, i, n, kk)).toBe(true);
        if (falschGitter) expect(rr.errs.length, s.id + " " + k).toBeGreaterThanOrEqual(1);
      }
    }
  }, LANG);
  it("AK-36.13: T-36.13.6 KINDS und ErrorKind mit doppelt; stats.errors.doppelt und results[].errs.doppelt steigen", () => {
    expect(Object.keys(Store.emptyStats().errors)).toContain("doppelt");
    const t = bau("1c", L4, E1, [2, 1, 1]);
    pruefe(t);
    const st = Store.emptyStats();
    for (const k of t.errLog) st.errors[k]++;
    expect(st.errors.doppelt).toBe(2);
    // ui.ts zählt jede Fehlerart allgemein (auch «doppelt») in stats.errors und results[].errs
    expect(ui).toContain("function recordErrors(errs) { errs.forEach((k) => (S.stats.errors[k] = (S.stats.errors[k] || 0) + 1)); }");
    expect(ui).toContain("const errs = {}; t.errLog.forEach((k) => (errs[k] = (errs[k] || 0) + 1));");
  });
  it("AK-36.13: T-36.13.7 Prüfmodus mit E1: gleiche Färbung und Zählregel", () => {
    const sh = ZO.makeSheet("S1-K7P2Q")!;
    const t = setze(sh.tasks[0], L4, L4.map((_, i) => !E1.some(([r, c]) => ix(4, r, c) === i)));
    [[1, 1, 2], [1, 2, 1], [3, 1, 1]].forEach(([r, c, v]) => { t.val[ix(4, r, c)] = String(v); });
    ZO.checkTask(t);
    expect(t.errors).toBe(2);
    expect(SU.folgeFelder(t)).toEqual([ix(4, 1, 1)]);
  });
});

describe("AK-36.14 Sätze und Fokus nach «falsch»", () => {
  it("AK-36.14: T-36.14.1 E1, 1c: Fokus Z1S2, Satz mit dem Kreis, Band um Spalte 2; Otter und Zahlen", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    const r = pruefe(t);
    expect(r.key).toBe("doppelSpalte");
    expect(ZO.fokusNachFehler(t)).toBe(ix(4, 1, 2));
    expect(SV.satz(t, r.key!)).toBe("Fast! In dieser Spalte ist der Kreis zweimal.");
    expect(sd(t).doppel!.einheit).toEqual({ art: "spalte", nr: 1 });
    expect(html(t)).toContain('<div class="sd-band" style="grid-column:2;grid-row:1 / -1"');
    t.anzeige = "otter";
    expect(SV.satz(t, r.key!)).toBe("Fast! In dieser Spalte ist der Fisch zweimal.");
    const z = bau("2a", L4, E1, [2, 1, 1]);
    expect(SV.satz(z, pruefe(z).key!)).toBe("Fast! In dieser Spalte ist die 1 zweimal.");
  });
  it("AK-36.14: T-36.14.2 E3: Fokus Z1S1, Zeile vor Spalte, das Dreieck", () => {
    const t = bau("1c", L4, E3, [2, 3, 2]);
    const r = pruefe(t);
    expect(ZO.fokusNachFehler(t)).toBe(ix(4, 1, 1));
    expect(SV.satz(t, r.key!)).toBe("Fast! In dieser Zeile ist das Dreieck zweimal.");
    expect(sd(t).doppel!.einheit).toEqual({ art: "zeile", nr: 0 });
  });
  it("AK-36.14: T-36.14.3 Doppel nur im Kästchen (2c): Satz mit der echten Zahl, Band um das Kästchen", () => {
    // Im vollen 4×4 steht ein falscher Wert immer auch in seiner Zeile doppelt, wenn der Rest stimmt; ein Doppel nur im Kästchen
    // braucht weitere falsche Felder. Gesucht mit zufälligen Eingaben auf den Vorlagen von 2c (eigener Test-Code prüft die Lage).
    const r = ZO.rngFrom("kaestchen");
    let gefunden = 0;
    for (let k = 0; k < 20000 && gefunden < 5; k++) {
      const v = vorlagenTasks("2c")[k % SUDOKU_VORLAGEN["2c"].length];
      const t = setze(task("2c", "K7P2Q"), v.sol, v.given);
      for (let j = 0; j < 16; j++) if (!t.given[j]) t.val[j] = String(1 + Math.floor(r() * 4));
      const p = pruefe(t);
      if (p.key !== "doppelKaestchen") continue;
      const d = sd(t).doppel!, w = Number(t.val[d.feld]);
      const wert = (j: number) => (t.given[j] || t.st[j] === "ok" ? t.sol[j] : Number(t.val[j]));
      const [zr, sc] = [Math.floor(d.feld / 4), d.feld % 4];
      expect([0, 1, 2, 3].some((c) => c !== sc && wert(zr * 4 + c) === w)).toBe(false);
      expect([0, 1, 2, 3].some((z) => z !== zr && wert(z * 4 + sc) === w)).toBe(false);
      expect(d.wert).toBe(w);
      expect(SV.satz(t, p.key)).toMatch(new RegExp(`^Fast! In diesem Kästchen ist die ${w} zweimal\\.`));
      expect(html(t)).toMatch(/<div class="sd-band" style="grid-row:\d+ \/ span 2;grid-column:\d+ \/ span 2"/);
      gefunden++;
    }
    expect(gefunden).toBe(5);
  }, LANG);
  it("AK-36.14: T-36.14.4 zweites falsches Prüfen: mit dem Angebot der Hilfe, Fokus Z1S1, Band Spalte 1", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    pruefe(t);
    const f = ix(4, 3, 1); t.st[f] = ""; t.val[f] = "2";
    const r = pruefe(t);
    expect(SV.satz(t, r.key!)).toBe("Fast! In dieser Spalte ist das Dreieck zweimal. Soll ich helfen? Tippe auf Hilfe.");
    expect(ZO.fokusNachFehler(t)).toBe(ix(4, 1, 1));
    expect(sd(t).doppel!.einheit).toEqual({ art: "spalte", nr: 0 });
    expect([t.hintStage, t.hintsUsed]).toEqual([0, 0]);
  });
  it("AK-36.14: T-36.14.5 «leer» zählt nicht als falsches Prüfen; neue Aufgabe beginnt bei 0", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    pruefe(t);
    t.st[ix(4, 3, 1)] = ""; t.val[ix(4, 3, 1)] = "";
    expect(pruefe(t).leer).toBe(true);
    expect(sd(t).falsch).toBe(1);
    expect(SV.satz(t, "doppelSpalte")).not.toContain("Soll ich helfen?");
    expect(sd(task("1c", "K7P2Q")).falsch).toBe(0);
  });
  it("AK-36.14: T-36.14.6 Rückfall ohne Doppel", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    t.st[0] = "bad";
    t.val = t.val.map(() => ""); t.val[0] = "2";
    t.val[ix(4, 1, 2)] = "2";
    sd(t).doppel = null;
    expect(SV.satz(t, "fast")).toBe("Fast! Die orangen Felder stimmen noch nicht.");
  });
  it("AK-36.14: T-36.14.7 Band nur, solange das Feld orange ist; fokusNachFehler = Feld des Befunds", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]);
    pruefe(t);
    expect(ZO.fokusNachFehler(t)).toBe(sd(t).doppel!.feld);
    expect(html(t)).toContain("sd-band");
    t.st[sd(t).doppel!.feld] = ""; t.val[sd(t).doppel!.feld] = "2";
    expect(html(t)).not.toContain("sd-band");
  });
  it("AK-36.14: T-36.14.8 Namen mit Artikel", () => {
    expect([1, 2, 3, 4].map((v) => SV.zeichenMitArtikel("formen", v))).toEqual(["der Kreis", "das Dreieck", "das Quadrat", "das Kreuz"]);
    expect([1, 2, 3, 4].map((v) => SV.zeichenMitArtikel("otter", v))).toEqual(["der Fisch", "die Muschel", "der Stein", "die Seerose"]);
    expect([1, 2, 3, 4, 5, 6].map((v) => SV.zeichenMitArtikel("zahlen", v))).toEqual(["die 1", "die 2", "die 3", "die 4", "die 5", "die 6"]);
  });
});

describe("AK-36.15 Hilfen, Feld und Inhalt", () => {
  it("AK-36.15: T-36.15.1 P-AB, aktiv Z2S2: Schritt B, Bänder Zeile 2 und Spalte 2, Satz, gratis", () => {
    const t = bau("1c", L4, PAB);
    const r = ZO.applyHint(t, ix(4, 2, 2));
    expect(r.cell).toBe(ix(4, 2, 2));
    expect(r.text).toBe("Schau die Zeile und die Spalte an. Welches Zeichen fehlt hier noch?");
    expect(sd(t).hilfe!.schritt).toBe("B");
    expect(sd(t).hilfe!.einheiten).toEqual([{ art: "zeile", nr: 1 }, { art: "spalte", nr: 1 }]);
    expect(t.hintsUsed).toBe(0);
    const h = html(t, { aktiv: r.cell, hinweis: r.cell, frisch: true });
    expect(h).toContain("sd-hilfe puls");
    expect(h.split('class="sd-band"').length - 1).toBe(2);
  });
  it("AK-36.15: T-36.15.2 aktiv Z4S4: Schritt A, Band Zeile 4; Zahlen", () => {
    const t = bau("1c", L4, PAB);
    const r = ZO.applyHint(t, ix(4, 4, 4));
    expect(r.text).toBe("In dieser Zeile fehlt nur noch 1 Zeichen. Welches?");
    expect(sd(t).hilfe!.einheiten).toEqual([{ art: "zeile", nr: 3 }]);
    const z = bau("2a", L4, PAB);
    expect(ZO.applyHint(z, ix(4, 4, 4)).text).toBe("In dieser Zeile fehlt nur noch 1 Zahl. Welche?");
  });
  it("AK-36.15: T-36.15.3 1b (nur A): aktives Feld nicht lösbar → Z4S4", () => {
    const t = bau("1b", L4, PAB);
    expect(ZO.applyHint(t, ix(4, 1, 1)).cell).toBe(ix(4, 4, 4));
  });
  it("AK-36.15: T-36.15.4 1c ohne aktives Feld: A vor B", () => {
    expect(ZO.applyHint(bau("1c", L4, PAB), null).cell).toBe(ix(4, 4, 4));
  });
  it("AK-36.15: T-36.15.5 getippt zählt nicht als bekannt (1b); danach kein Absturz", () => {
    const t = bau("1b", L4, PAB, ["", "", "", "", 1]);
    expect(ZO.applyHint(t, ix(4, 1, 1)).cell).toBe(ix(4, 4, 4));
    t.hintStage = 0; t.st[ix(4, 4, 4)] = "ok";
    expect(() => ZO.applyHint(t, ix(4, 1, 1))).not.toThrow();
  });
  it("AK-36.15: T-36.15.6 Stufe 2: Bänder wie Stufe 1, durchgestrichen Kreis, Dreieck, Quadrat; Sätze", () => {
    const t = bau("1c", L4, PAB);
    ZO.applyHint(t, ix(4, 2, 2));
    const r = ZO.applyHint(t, ix(4, 2, 2));
    expect(r.cell).toBe(ix(4, 2, 2));
    expect(r.text).toBe("Die durchgestrichenen Zeichen gibt es hier schon. Eins bleibt übrig. Drückst du nochmals «Hilfe», verrate ich das Zeichen.");
    expect(SU.durchgestrichen(t)).toEqual([1, 2, 3]);
    const l = leisteHtml("", { gesperrt: false, ruhig: false }, SV.tasten(t));
    expect(l).toContain('<button class="taste zeichen durch" data-act="key" data-d="1" aria-label="Kreis, gibt es hier schon">');
    expect(l).toContain('<button class="taste zeichen" data-act="key" data-d="4" aria-label="Kreuz">');
    expect(sd(t).hilfe!.einheiten).toEqual([{ art: "zeile", nr: 1 }, { art: "spalte", nr: 1 }]);
    const z = bau("2a", L4, PAB);
    ZO.applyHint(z, ix(4, 2, 2));
    expect(ZO.applyHint(z, ix(4, 2, 2)).text).toBe("Die durchgestrichenen Zahlen gibt es hier schon. Eine bleibt übrig. Drückst du nochmals «Hilfe», verrate ich die Zahl.");
  });
  it("AK-36.15: T-36.15.7 Schritt C (3b), B mit Kästchen, A im Kästchen", () => {
    let gesehen = false;
    for (const v of vorlagenTasks("3b")) {
      const g = SU.gitterVon("3b"), roh = vorgaben(v);
      const f = v.sol.map((_, i) => i).find((i) => !v.given[i] && !SU.schrittFuer(roh, g, i, ["A", "B"]) && SU.schrittFuer(roh, g, i, ["A", "B", "C"]));
      if (f == null) continue;
      const t = setze(task("3b", "K7P2Q"), v.sol, v.given);
      const r1 = ZO.applyHint(t, f);
      const h = sd(t).hilfe!;
      expect(h.schritt).toBe("C");
      const wo = { zeile: "in dieser Zeile", spalte: "in dieser Spalte", kaestchen: "in diesem Kästchen" }[h.haupt.art];
      expect(r1.text).toBe(`Wo kann die ${h.wert} ${wo} noch hin? Nur an einen Platz.`);
      expect(h.einheiten).toHaveLength(1);
      const r2 = ZO.applyHint(t, f);
      expect(r2.text).toBe(`Die ${h.wert} passt ${wo} nur hierhin. Schau, wo die ${h.wert} schon steht. Drückst du nochmals «Hilfe», verrate ich die Zahl.`);
      expect(sd(t).hilfe!.einheiten.map((e) => e.art)).toEqual(["zeile", "spalte", "kaestchen"]);
      gesehen = true; break;
    }
    expect(gesehen).toBe(true);
    const k = bau("2c", L4, PAB);
    expect(ZO.applyHint(k, ix(4, 2, 2)).text).toBe("Schau die Zeile, die Spalte und das Kästchen an. Welche Zahl fehlt hier noch?");
    // A im Kästchen: Lücke Z1S1 und Z2S2 (Zeile und Spalte haben je 1 Lücke, das Kästchen 2), dazu Z3S3, Z3S4, Z4S3 (Kästchen unten rechts mit 1 Vorgabe)
    const a = bau("2c", L4, [[3, 3], [3, 4], [4, 3]]);
    const ra = ZO.applyHint(a, null);
    expect(ra.text).toMatch(/^In dieser (Zeile|Spalte) fehlt nur noch 1 Zahl\. Welche\?$|^In diesem Kästchen fehlt nur noch 1 Zahl\. Welche\?$/);
    const kb = bau("2c", L4, [[1, 1], [1, 2], [2, 1]]);
    for (const f of [ix(4, 1, 1)]) { const r = SU.schrittFuer(SU.bekanntesRaster(kb), SU.gitterVon("2c"), f, ["A"]); expect(r).toBeNull(); }
    const kk = bau("2c", L4, [[1, 1], [2, 2]]);
    kk.st[ix(4, 2, 2)] = "";
    const e = SU.schrittFuer(SU.bekanntesRaster(kk), SU.gitterVon("2c"), ix(4, 1, 1), ["A"])!;
    expect(e.einheiten[0].art).toBe("zeile");
  });
  it("AK-36.15: T-36.15.8 es gibt immer ein Feld (Vorlagen und 200 Seeds je Station, Prüfen und Aufdecken bis gelöst)", () => {
    for (const s of ST) {
      const r = ZO.rngFrom("immer" + s.id);
      for (const t0 of [...vorlagenTasks(s.id), ...aufgaben(s.id).slice(0, 200)]) {
        const t = setze(task(s.id, "K7P2Q"), t0.sol, t0.given);
        for (let runde = 0; runde < 50 && t.sol.some((_, i) => !SU.sicher(t, i)); runde++) {
          const e = SU.hilfeFeld(t, null);
          expect(e, s.id).not.toBeNull();
          expect(SU.SUDOKU_DIMS[s.id].schritte).toContain(e!.schritt);
          expect(SU.sicher(t, e!.feld)).toBe(false);
          if (r() < 0.5) { t.st[e!.feld] = "ok"; t.val[e!.feld] = String(t.sol[e!.feld]); }
          else { t.hintStage = 0; ZO.applyHint(t, null); ZO.applyHint(t, null); ZO.applyHint(t, null); }
        }
      }
    }
  }, LANG);
  it("AK-36.15: T-36.15.10 leere vor getippten", () => {
    const t = bau("1c", L4, PAB, ["", "", "", "", 1]);
    expect(ZO.applyHint(t, null).cell).toBe(ix(4, 1, 1));
    expect(ZO.applyHint(bau("1c", L4, PAB), null).cell).toBe(ix(4, 4, 4));
  });
  it("AK-36.15: T-36.15.11 aktives getipptes Feld; Eingabe bleibt bis Aufdecken; nie Hilfe zu grün oder vorgegeben", () => {
    const t = bau("1c", L4, PAB, ["", "", "", "", 1]);
    expect(ZO.applyHint(t, ix(4, 4, 4)).cell).toBe(ix(4, 4, 4));
    expect(t.val[ix(4, 4, 4)]).toBe("1");
    ZO.applyHint(t, ix(4, 4, 4));
    const r = ZO.applyHint(t, ix(4, 4, 4));
    expect(r.cell).toBe(ix(4, 4, 4));
    expect([t.st[ix(4, 4, 4)], t.val[ix(4, 4, 4)]]).toEqual(["ok", "1"]);
    const g = bau("1c", L4, PAB);
    expect(ZO.applyHint(g, ix(4, 3, 3)).cell).not.toBe(ix(4, 3, 3));
    g.hintStage = 0; g.st[ix(4, 4, 4)] = "ok";
    expect(ZO.applyHint(g, ix(4, 4, 4)).cell).not.toBe(ix(4, 4, 4));
  });
  it("AK-36.15: T-36.15.12 hilfeFeld ist rein; aufdeckFeld = Feld der Hilfe", () => {
    const t = bau("1c", L4, PAB, ["", "", "", "", 1]);
    const vor = JSON.stringify(t);
    expect(SU.hilfeFeld(t, null)).toEqual(SU.hilfeFeld(t, null));
    expect(JSON.stringify(t)).toBe(vor);
    ZO.applyHint(t, ix(4, 2, 2));
    expect(SU.aufdeckFeld(t)).toBe(sd(t).hilfe!.feld);
  });
  it("AK-36.15: T-36.15.9 nach Prüfen wieder Stufe 1; Bänder weg, sobald das Feld grün ist", () => {
    const t = bau("1c", L4, PAB, [1, 2, 3, "", 1]);
    ZO.applyHint(t, ix(4, 2, 2)); ZO.applyHint(t, ix(4, 2, 2));
    t.val[ix(4, 2, 2)] = "4";
    pruefe(t);
    expect(t.hintStage).toBe(0);
    expect(SU.hilfeSichtbar(t)).toBeNull();
    expect(SU.durchgestrichen(t)).toEqual([]);
    expect(html(t)).not.toContain("sd-band");
    expect(ui).toContain("t.hintStage = 0");
  });
});

describe("AK-36.16 Hilfen, Kosten und Sterne", () => {
  it("AK-36.16: T-36.16.1 Klasse 1: Stufe 1 und 2 gratis, Aufdecken 1", () => {
    const t = bau("1c", L4, PAB);
    expect(ZO.hilfeKosten(t)).toBe(0); ZO.applyHint(t, ix(4, 2, 2));
    expect(ZO.hilfeKosten(t)).toBe(0); ZO.applyHint(t, ix(4, 2, 2));
    expect(t.hintsUsed).toBe(0);
    expect(ZO.hilfeKosten(t)).toBe(1); ZO.applyHint(t, ix(4, 2, 2));
    expect(t.hintsUsed).toBe(1);
  });
  it("AK-36.16: T-36.16.2 ab Klasse 2: Stufe 2 einmal je Aufgabe 1 Hilfepunkt, Aufdecken jedes Mal", () => {
    for (const st of ["2a", "2c", "3a", "3c"]) {
      const t = st[0] === "2" ? bau(st, L4, PAB) : setze(task(st, "K7P2Q"), task(st, "K7P2Q").sol, task(st, "K7P2Q").given);
      const f = () => SU.hilfeFeld(t, null)!.feld;
      ZO.applyHint(t, f());
      expect(ZO.hilfeKosten(t), st).toBe(1);
      ZO.applyHint(t, null);
      expect([t.hintsUsed, sd(t).stufe2Bezahlt]).toEqual([1, true]);
      expect(ZO.hilfeKosten(t)).toBe(1);
      ZO.applyHint(t, null);
      expect(t.hintsUsed).toBe(2);
      ZO.applyHint(t, null);
      expect(ZO.hilfeKosten(t)).toBe(0);
      ZO.applyHint(t, null);
      expect(t.hintsUsed).toBe(2);
      t.hintStage = 0; ZO.applyHint(t, null);
      expect(ZO.hilfeKosten(t)).toBe(0);
      const neu = task(st, "ABCDE");
      expect(sd(neu).stufe2Bezahlt).toBe(false);
      ZO.applyHint(neu, null);
      expect(ZO.hilfeKosten(neu)).toBe(1);
    }
  });
  it("AK-36.16: T-36.16.3 Sterne aus Fehlern und Hilfepunkten", () => {
    const e1 = bau("1c", L4, E1, [2, 1, 1]); pruefe(e1);
    expect(ZO.starsOf(e1)).toBe(2);
    const f = ix(4, 3, 1); e1.st[f] = ""; e1.val[f] = "2"; pruefe(e1);
    expect(ZO.starsOf(e1)).toBe(2);
    const e3 = bau("1c", L4, E3, [2, 3, 2]); pruefe(e3);
    expect(ZO.starsOf(e3)).toBe(1);
    const ok = bau("1c", L4, PAB); ZO.applyHint(ok, ix(4, 2, 2)); ZO.applyHint(ok, ix(4, 2, 2));
    expect(ZO.starsOf(ok)).toBe(3);
  });
  it("AK-36.16: T-36.16.4 Zeichenwahl ändert Hilfepunkte, Fehler, stufe2Bezahlt und Sterne nicht", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]); pruefe(t); ZO.applyHint(t, null); ZO.applyHint(t, null);
    const vor = [t.hintsUsed, t.errors, sd(t).stufe2Bezahlt, ZO.starsOf(t)];
    t.anzeige = "otter"; html(t); SV.tasten(t);
    expect([t.hintsUsed, t.errors, sd(t).stufe2Bezahlt, ZO.starsOf(t)]).toEqual(vor);
  });
  it("AK-36.16: T-36.16.5 2c ohne Fehler, Stufe 2 bei drei Feldern: 1 Hilfepunkt, 2 Sterne", () => {
    const t = bau("2c", L4, PAB);
    for (const f of [ix(4, 1, 1), ix(4, 2, 2), ix(4, 4, 4)]) { t.hintStage = 0; ZO.applyHint(t, f); ZO.applyHint(t, f); }
    expect(t.hintsUsed).toBe(1);
    for (let i = 0; i < 16; i++) if (!t.given[i]) t.val[i] = String(t.sol[i]);
    pruefe(t);
    expect(ZO.starsOf(t)).toBe(2);
  });
});

describe("AK-36.17 Aufdecken", () => {
  it("AK-36.17: T-36.17.1 Aufdecken deckt dasselbe Feld auf", () => {
    const t = bau("1c", L4, PAB);
    ZO.applyHint(t, ix(4, 2, 2)); ZO.applyHint(t, ix(4, 2, 2));
    const r = ZO.applyHint(t, ix(4, 2, 2));
    expect(r.cell).toBe(ix(4, 2, 2));
    expect([t.st[ix(4, 2, 2)], t.val[ix(4, 2, 2)]]).toEqual(["ok", "4"]);
    expect(t.st[ix(4, 1, 1)]).toBe("");
    expect(r.text).toBe("Ich habe dir ein Feld verraten. Jetzt du!");
    expect(t.hintsUsed).toBe(1);
    expect(html(t)).not.toContain("sd-band");
    expect(leisteHtml("", { gesperrt: false, ruhig: false }, SV.tasten(t))).not.toContain(" durch");
  });
  it("AK-36.17: T-36.17.2 ohne Feld der Hilfe: Rückfall erstes nicht grünes Feld", () => {
    const t = bau("1c", L4, PAB);
    t.hintStage = 2; sd(t).hilfe = null;
    expect(SU.aufdeckFeld(t)).toBeNull();
    expect(ZO.applyHint(t, null).cell).toBe(ix(4, 1, 1));
  });
});

describe("AK-36.18 Zeichenwahl", () => {
  it("AK-36.18: T-36.18.1 bannerZusatz in 1a bis 1c, ab 2a leer", () => {
    for (const st of ["1a", "1b", "1c"]) {
      const h = SV.bannerZusatz(task(st, "K7P2Q"));
      expect(h).toContain('role="group" aria-label="Zeichen wählen"');
      expect(h.split("aria-pressed=").length - 1).toBe(2);
      expect(h).toContain('aria-label="Formen"'); expect(h).toContain('aria-label="Otter-Bilder"');
    }
    for (const st of ["2a", "2c", "3c"]) expect(SV.bannerZusatz(task(st, "K7P2Q"))).toBe("");
  });
  it("AK-36.18: T-36.18.2 ohne Wahl: Formen gedrückt, Formen im Brett", () => {
    const t = task("1c", "K7P2Q");
    t.anzeige = Store.anzeigeVon(Store.emptyState(), "S");
    expect(SV.bannerZusatz(t)).toContain('data-v="formen" aria-pressed="true"');
    expect(html(t)).toMatch(/sd-(kreis|dreieck|quadrat|kreuz)/);
    expect(html(t)).not.toMatch(/sd-(fisch|muschel|stein|seerose)/);
  });
  it("AK-36.18: T-36.18.3 Umschalten mitten in der Aufgabe: nur die Zeichen ändern sich", () => {
    const t = bau("1c", L4, E1, [2, 1, 1]); pruefe(t); ZO.applyHint(t, null); ZO.applyHint(t, null);
    const zustand = () => JSON.stringify([t.val, t.st, t.hintStage, t.hintsUsed, sd(t).stufe2Bezahlt, t.errors, SU.hilfeSichtbar(t), SU.durchgestrichen(t)]);
    const vor = zustand(), hv = html(t, { aktiv: 1 });
    t.anzeige = "otter";
    expect(zustand()).toBe(vor);
    const hn = html(t, { aktiv: 1 });
    expect(hn).not.toBe(hv);
    const ohneZeichen = (h: string) => h.replace(/<svg class="sd-z[^]*?<\/svg>/g, "").replace(/aria-label="[^"]*"/g, "");
    expect(ohneZeichen(hn)).toBe(ohneZeichen(hv));
    expect(ui).toContain("S.anzeige = Store.anzeigeWaehlen({ anzeige: S.anzeige }, t.type, wert).anzeige;");
  });
  it("AK-36.18: T-36.18.4 anzeigeSatz", () => {
    const t = task("1c", "K7P2Q");
    expect(SV.anzeigeSatz(t, "otter")).toBe("Jetzt mit Otter-Bildern. Deine Antworten bleiben.");
    expect(SV.anzeigeSatz(t, "formen")).toBe("Jetzt mit Formen. Deine Antworten bleiben.");
    t.solved = true;
    expect(SV.anzeigeSatz(t, "otter")).toBeNull();
  });
  it("AK-36.18: T-36.18.5 ui.ts: inert bei offenem Fenster; t.anzeige nur im Spiel, nie in checkHtml", () => {
    expect(ui).toContain('<div class="banner-zusatz"${leistenZustand().gesperrt ? " inert" : ""}>${zusatz}</div>');
    const play = ui.slice(ui.indexOf("  function playHtml() {"), ui.indexOf("  function", ui.indexOf("  function playHtml() {") + 10));
    expect(play).toContain("spielAnzeige(t);");
    const chk = ui.slice(ui.indexOf("  function checkHtml() {"), ui.indexOf("  function pfadZeile("));
    expect(chk).not.toContain("anzeige");
    expect(ui).toContain("const spielAnzeige = (t) => { t.anzeige = Store.anzeigeVon(S, t.type) || undefined; };");
    expect(ui.split("spielAnzeige(").length - 1).toBe(3);
  });
  it("AK-36.18: T-36.18.6 anzeigeWaehlen; ungültiger Wert ändert nichts", () => {
    const st = Store.emptyState();
    const a = Store.anzeigeWaehlen(st, "S", "otter");
    expect(a.anzeige).toEqual({ S: "otter" });
    expect(st.anzeige).toEqual({});
    expect(Store.anzeigeWaehlen(a, "S", "blau").anzeige).toEqual({ S: "otter" });
    expect(Store.anzeigeWaehlen(a, "M", "otter").anzeige).toEqual({ S: "otter" });
    expect(Store.anzeigeVon(a, "S")).toBe("otter");
  });
  it("AK-36.18: T-36.18.7 Folgeaufgaben zeigen die gemerkte Wahl (eine Quelle S.anzeige)", () => {
    const nt = ui.slice(ui.indexOf("  function newTask() {"), ui.indexOf("  function", ui.indexOf("  function newTask() {") + 10));
    expect(nt).toContain("spielAnzeige(t);");
    const st = Store.anzeigeWaehlen(Store.emptyState(), "S", "otter");
    for (const seed of ["A2345", "B2345"]) { const t = task("1b", seed); t.anzeige = Store.anzeigeVon(st, "S"); expect(html(t)).toContain("sd-fisch"); }
  });
});

describe("AK-36.19 Zeichen und Farben", () => {
  const hex = (n: string) => { const m = new RegExp(`--${n}:(#[0-9A-Fa-f]{6})`).exec(root); if (!m) throw new Error("Token fehlt: " + n); return m[1]; };
  const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
  const lum = (h: string) => { const [r, g, b] = rgb(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const kontrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const hsl = (h: string) => { const [r, g, b] = rgb(h), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); let hue = 0; if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (hue * 60 + 360) % 360, s }; };
  const ZEICHEN = ["sd-kreis", "sd-dreieck", "sd-quadrat", "sd-kreuz", "sd-fisch", "sd-muschel", "sd-stein", "sd-seerose"];
  const RAND = ["sd-kreis-d", "sd-dreieck-d", "sd-quadrat-d", "sd-kreuz", "sd-fisch-d", "sd-muschel-d", "sd-stein-d", "sd-seerose-d"];
  it("AK-36.19: T-36.19.1 Tokens in :root; kein Zeichen orange oder grün", () => {
    for (const n of ["sd-linie-fein", "sd-linie-dick", "sd-luecke", "sd-rand", "sd-kgrenze", "sd-aktiv", "sd-min", "sd-max-3", "sd-max-4", "sd-max-6", "sd-reserve-quer", "sd-reserve-hoch", "sd-wahl-symbol", "blatt-sd-3", "blatt-sd-4", "blatt-sd-6", ...ZEICHEN, ...RAND]) expect(root, n).toContain(`--${n}:`);
    for (const n of [...ZEICHEN, ...RAND, "sd-seerose-mitte"]) {
      const { h, s } = hsl(hex(n));
      if (s > 0.4) { expect(h >= 15 && h <= 45, n + " orange").toBe(false); expect(h >= 90 && h <= 160, n + " grün").toBe(false); }
    }
  });
  it("AK-36.19: T-36.19.2 Rand der Zeichen mindestens 4,7 : 1 auf allen Feldfarben", () => {
    const felder = ["#FFFFFF", hex("given"), hex("green-l"), hex("orange-l"), hex("hilfe-l")];
    for (const n of RAND) for (const f of felder) expect(kontrast(hex(n), f), n + " auf " + f).toBeGreaterThanOrEqual(4.7);
  });
  it("AK-36.19: T-36.19.3 keine Farbwerte und keine px in sudoku*.ts", () => {
    for (const src of [sudokuSrc, sudokuUiSrc, vorlagenSrc]) {
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
      expect(src).not.toMatch(/\d+px/);
      expect(src).not.toMatch(/fill="(?!none)|stroke="/);
    }
    expect(sdBlock).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it("AK-36.19: T-36.19.4 Formen und Otter-Bilder paarweise verschieden", () => {
    const svg = (d: SV.Darstellung, v: number) => SV.zeichenHtml(d, v).replace(/class="sd-z sd-\w+"/, "");
    const alle = [1, 2, 3, 4].flatMap((v) => [svg("formen", v), svg("otter", v)]);
    expect(new Set(alle).size).toBe(8);
  });
  it("AK-36.19: T-36.19.5 aktiver Ring teal (--sd-aktiv), nicht orange", () => {
    expect(root).toContain("--sd-aktiv:var(--teal-d);");
    expect(sdBlock).toContain(".sd-gitter .cell.active{z-index:2;outline:none;box-shadow:inset 0 0 0 var(--sd-aktiv-ring) var(--sd-aktiv),0 0 0 var(--sd-aktiv-aussen) var(--sd-aktiv)}");
    expect(sdBlock).not.toContain("--orange");
  });
});

describe("AK-36.20 Leiste mit 3, 4 oder 6 Zeichen", () => {
  it("AK-36.20: T-36.20.1 tasten für 1a, 1c, 3c; Leiste mit Klasse zeichen-N, ohne 0 und 7 bis 9", () => {
    for (const [st, n] of [["1a", 3], ["1c", 4], ["3c", 6]] as const) {
      const t = task(st, "K7P2Q"), k = SV.tasten(t);
      expect(k.map((x) => x.wert)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
      const l = leisteHtml('<button class="btn alt" data-act="hint">Hilfe</button><button class="btn orange" data-act="check">Prüfen</button>', { gesperrt: false, ruhig: false }, k);
      expect(l).toContain(`class="leiste zeichen-${n}"`);
      for (const x of k) expect(l).toContain(`data-act="key" data-d="${x.wert}" aria-label="${x.name}"`);
      for (const d of [0, 7, 8, 9]) expect(l).not.toContain(`data-d="${d}"`);
      for (const a of ["back", "prev", "next", "hint", "check"]) expect(l).toContain(`data-act="${a}"`);
      expect(l).not.toContain('data-act="tool"');
      if (st === "3c") expect(k[0].inhalt).toBe('<span class="sd-ziffer">1</span>');
      else expect(k[0].inhalt).toContain("<svg");
    }
    expect(SV.tasten(task("1c", "K7P2Q")).map((x) => x.name)).toEqual(["Kreis", "Dreieck", "Quadrat", "Kreuz"]);
  });
  it("AK-36.20: T-36.20.2 grid-template-areas je zeichen-N allgemein und am iPhone", () => {
    for (const n of [3, 4, 6]) {
      expect(sdBlock, String(n)).toMatch(new RegExp(`\\.leiste\\.zeichen-${n} \\.leiste-in\\{grid-template-columns:[^}]*grid-template-areas:`));
      expect(natel, String(n)).toMatch(new RegExp(`\\.leiste\\.zeichen-${n} \\.leiste-in\\{grid-template-columns:[^}]*grid-template-areas:`));
    }
    expect(natel).toContain('.leiste.zeichen-6 .leiste-in{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-areas:"z1 z2 z3 z4 z5 z6" "lo vo kn kn kn kn"}');
    expect(sdBlock).toContain('.leiste.zeichen-4 .leiste-in{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-areas:"z1 z2 z3 z4 lo lo" "zu vo kn kn kn kn"}');
    expect(sdBlock).toContain(".taste.zeichen .sd-z{width:calc(var(--taste-symbol) * 1.3);height:calc(var(--taste-symbol) * 1.3)}");
  });
  it("AK-36.20: T-36.20.3 Prüfmodus: Tasten der aktiven Aufgabe über ansicht(t.type).tasten", () => {
    expect(ui).toContain("const tastenFuer = (t) => (t && ansicht(t.type) && ansicht(t.type).tasten ? ansicht(t.type).tasten(t) : null);");
    expect(ui).toContain("const pruefTasten = () => tastenFuer(S.sheet.tasks[S.active ? S.active.t : 0]);");
    const sh = ZO.makeSheet("S1-K7P2Q")!;
    expect(SV.tasten(sh.tasks[0]).map((x) => x.name)).toEqual(["Kreis", "Dreieck", "Quadrat", "Kreuz"]);
  });
  it("AK-36.20: T-36.20.4 kleine Ziffer nur bei hover:hover (Kaskade nachgerechnet, Reihenfolge zählt)", () => {
    expect(leisteHtml("", { gesperrt: false, ruhig: false }, SV.tasten(task("1a", "K7P2Q")))).toContain('<span class="taste-ziffer" aria-hidden="true">1</span>');
    // Alle Regeln für .taste-ziffer in Dateireihenfolge mit ihrer Media-Query sammeln; bei gleicher Spezifität gewinnt die letzte, die zutrifft
    const ohneKommentar = css.replace(/\/\*.*?\*\//g, "");
    const regeln: { media: string; display: string }[] = [];
    const stapel: string[] = [];
    let kopf = "";
    for (const ch of ohneKommentar) {
      if (ch === "{") { stapel.push(kopf.trim()); kopf = ""; }
      else if (ch === "}") {
        const sel = stapel.pop() ?? "";
        const d = /(?:^|;)\s*display:\s*([a-z-]+)/.exec(kopf);
        if (d && sel.split(",").some((x) => x.trim() === ".taste-ziffer")) regeln.push({ media: stapel.filter((m) => m.startsWith("@media")).join(" "), display: d[1] });
        kopf = "";
      } else kopf += ch;
    }
    expect(regeln.length).toBeGreaterThanOrEqual(2);
    const wirksam = (hover: boolean) => {
      let display = "inline";
      for (const r of regeln) {
        const passt = r.media === "" || (r.media === "@media (hover:hover)" ? hover : r.media === "@media (hover:none)" ? !hover : (() => { throw new Error("unerwartete Media-Query: " + r.media); })());
        if (passt) display = r.display;
      }
      return display;
    };
    expect(wirksam(true)).toBe("block"); // Desktop mit Maus: Ziffer sichtbar
    expect(wirksam(false)).toBe("none"); // iPad und iPhone ohne Maus: keine Ziffer
    expect(css.indexOf(".taste-ziffer{display:none}")).toBeLessThan(css.lastIndexOf(".taste-ziffer{display:block;"));
  });
  it("AK-36.20: T-36.20.5 andere Spiele bytegleich (siehe T-36.8.4); ohne Tasten keine Klasse zeichen", () => {
    expect(leisteHtml("", { gesperrt: false, ruhig: false })).not.toContain("zeichen");
    expect(leisteHtml("", { gesperrt: false, ruhig: false }, [])).toBe(leisteHtml("", { gesperrt: false, ruhig: false }));
  });
});

describe("AK-36.21 Gelöst, Einheit, Aufstieg, Flussfahrt", () => {
  it("AK-36.21: T-36.21.1 geloestSatz je Zeichenart; nachLoesenMs 0; fensterZeile leer; Gitter grün", () => {
    expect(SV.geloestSatz(task("1b", "K7P2Q"))).toBe("Jedes Zeichen steht in jeder Zeile und Spalte genau einmal. Super geknobelt!");
    expect(SV.geloestSatz(task("2a", "K7P2Q"))).toBe("Jede Zahl steht in jeder Zeile und Spalte genau einmal. Super geknobelt!");
    expect(SV.geloestSatz(task("3c", "K7P2Q"))).toBe("Jede Zahl steht in jeder Zeile, Spalte und jedem Kästchen genau einmal. Super geknobelt!");
    const t = task("1c", "K7P2Q");
    expect([ANSICHT.S!.nachLoesenMs!(t, false), ANSICHT.S!.nachLoesenMs!(t, true)]).toEqual([0, 0]);
    expect(ANSICHT.S!.fensterZeile(t)).toBe("");
    for (let i = 0; i < t.sol.length; i++) if (!t.given[i]) t.val[i] = String(t.sol[i]);
    ZO.checkTask(t);
    expect(html(t)).toContain("sd-gitter sd-n4 geloest");
    expect(sdBlock).toContain(".sd-gitter.geloest .sd-kasten{border-color:var(--green)}");
  });
  it("AK-36.21: T-36.21.2 Aufstieg 1a → 1b, 3c bleibt", () => {
    const r = (stars: 1 | 2 | 3): P.Result => ({ day: 1, stars, errs: {}, revealed: false, station: "1a" });
    expect(P.aufstieg([r(3), r(3), r(3), r(3), r(2)], "1a")).toBe(true);
    expect(P.naechsteStation("S", "1a")).toBe("1b");
    expect(P.naechsteStation("S", "3c")).toBeNull();
  });
  it("AK-36.21: T-36.21.3 leichtere Aufgabe: 2a → 1c, 3a → 2d, 1a bleibt", () => {
    expect(P.leichtereStation("S", "2a")).toBe("1c");
    expect(P.leichtereStation("S", "3a")).toBe("2d");
    expect(P.leichtereStation("S", "1a")).toBe("1a");
  });
  it("AK-36.21: T-36.21.4 fluss.offen = S wird gespeichert und geladen", () => {
    const st = { ...Store.emptyState(), fluss: Store.fahrtOeffnen(Store.emptyFluss(), "S") };
    expect(st.fluss.offen).toBe("S");
    const m: Record<string, string> = {};
    Store.save(st, { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } });
    expect(Store.load({ getItem: (k) => m[k] ?? null, setItem: () => {} }).fluss.offen).toBe("S");
  });
  it("AK-36.21: T-36.21.5 Startsätze wörtlich (Variante A)", () => {
    const START: Record<string, string> = {
      "1a": "In jeder Zeile fehlt ein Zeichen. Welches?", "1b": "Jetzt sind es 4 Zeichen. Schau in jede Zeile und jede Spalte.", "1c": "Schau Zeile und Spalte zusammen an. Dann weisst du es.",
      "2a": "Jetzt mit Zahlen. Die Regel bleibt gleich.", "2b": "Mehr Lücken! Die Regel bleibt gleich.", "2c": "Neu: die dicken Linien. Auch im Kästchen steht jede Zahl einmal.",
      "2d": "Nur wenige Zahlen sind da. Du schaffst das!", "3a": "Jetzt bis 6. Fang dort an, wo fast alles voll ist.", "3b": "Neu: Wo kann eine Zahl noch hin? Manchmal passt sie nur an einen Platz.", "3c": "Ein grosses Rätsel. Nimm dir Zeit.",
    };
    for (const s of ST) {
      const t = task(s.id, "K7P2Q");
      expect(SV.startSatz(t, 0)).toBe(START[s.id]);
      expect(SV.startSatz(t, 3)).toBe(START[s.id]);
      if (FORMEN.has(s.id)) {
        expect(SV.startSatz(t, 1)).toBe("Tippe ein leeres Feld an. Dann tippe auf ein Zeichen.");
        expect(SV.startSatz(t, 2)).toBe("Magst du lieber Otter-Bilder? Tippe oben auf den Fisch.");
        t.anzeige = "otter";
        expect(SV.startSatz(t, 2)).toBe("Magst du lieber Formen? Tippe oben auf den Kreis.");
      } else if (KAESTCHEN.has(s.id)) {
        expect([SV.startSatz(t, 1), SV.startSatz(t, 2)]).toEqual(["Schau auch in die Kästchen. Wo stehen schon viele Zahlen?", "Zeile, Spalte, Kästchen: Jede Zahl einmal."]);
      } else expect([SV.startSatz(t, 1), SV.startSatz(t, 2)]).toEqual(["Fang dort an, wo schon viele Zahlen stehen.", "Schau Zeile und Spalte zusammen an."]);
    }
  });
});

describe("AK-36.22 Pfad", () => {
  it("AK-36.22: T-36.22.1 3 / 4 / 3, keine leere Klasse, Station 1 von 10", () => {
    expect(Pfad.zeilen("S").map((z) => z.length)).toEqual([3, 4, 3]);
    expect(Pfad.klassenLage("S").every((k) => !k.leer)).toBe(true);
    expect(Pfad.flussPfad("S")).toMatch(/^M /);
    expect(Pfad.nummer("S", Store.emptyState().S.station)).toBe(1);
    expect(ST.length).toBe(10);
  });
  it("AK-36.22: T-36.22.2 Pfade der anderen Spiele unverändert", () => {
    expect(fnv(["M", "R", "H", "K", "U", "Z"].map((ty) => Pfad.flussPfad(ty as ZO.TaskType) + JSON.stringify(Pfad.klassenLage(ty as ZO.TaskType))).join("|"))).toBe(PFADE_VORHER);
  });
});
// Pfade von M, R, H, K, U, Z wie auf main e55a9d4 (pfad.ts ist in Ticket 36 unverändert)
const PFADE_VORHER = "be7176e7";

describe("AK-36.23 Startseite", () => {
  it("AK-36.23: T-36.23.1 siebte Karte Otter-Sudoku; neuester Stand 6", () => {
    expect(SPIELE[6]).toMatchObject({ id: "S", name: "Otter-Sudoku", satz: "Jedes Zeichen einmal pro Reihe.", pfad: true, seit: 6, artikel: "das", anzeigen: ["formen", "otter"] });
    expect(NEUESTER_STAND).toBe(6);
    expect(PFAD_SPIELE).toContain("S");
    expect(spielName("S")).toBe("Otter-Sudoku");
  });
  it("AK-36.23: T-36.23.2 Satz «Neu»", () => {
    expect(neuSatz(5)).toBe("Neu: das Otter-Sudoku!");
    expect(neuSatz(4)).toBe("Neu: das Zauberquadrat und das Otter-Sudoku!");
    expect(neuSatz(6)).toBe("");
  });
  it("AK-36.23: T-36.23.3 neues Kind ohne Satz", () => {
    expect(Store.emptyState().hinweise.spiele).toBe(6);
    expect(ui).toContain("S.hinweise.spiele = NEUESTER_STAND; save();");
  });
  it("AK-36.23: T-36.23.4 Kartenbild nur mit erlaubten Klassen, Schmuck, ohne feste Farbe", () => {
    const b = SPIELE[6].bild;
    expect(b).toContain('aria-hidden="true"');
    expect(b).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|fill="[^n]|stroke="[^n]/);
    for (const m of b.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(" ")) expect(["spiel-bild", "flaeche", "linie", "luecke", "ziffer", "akzent"]).toContain(c);
  });
});

describe("AK-36.24 Elternseite", () => {
  it("AK-36.24: T-36.24.1 Fehlertabelle mit Spalte Doppelt für alle Spiele", () => {
    expect(ui).toContain("<th>Zahlendreher</th><th>Andere</th><th>Doppelt</th></tr>");
    expect(ui).toContain("<td>${b.andere}</td><td>${b.doppelt}</td></tr>");
    expect(ui).toContain('for (const k of ["zehner", "knapp", "dreher", "andere", "doppelt"]) b[k] += (x.errs && x.errs[k]) || 0;');
  });
  it("AK-36.24: T-36.24.2 ERR_LABEL.doppelt wörtlich", () => {
    expect(ui).toContain('doppelt: ["Doppelt", "Im Otter-Sudoku steht ein Zeichen in einer Zeile, Spalte oder einem Kästchen zweimal. Gezählt werden nur echte Doppel, keine Folgefehler."],');
  });
  it("AK-36.24: T-36.24.3 Empfehlung bei doppelt", () => {
    expect(ui).toContain('top[0] === "doppelt" ? "Doppelte Zeichen im Otter-Sudoku: Vor dem Prüfen jede Zeile und Spalte mit dem Finger abfahren lassen und fragen: Steht ein Zeichen zweimal? Hilfe 2 zeigt, welche Zeichen dort schon stehen." : "Gemischte Fehler');
  });
  it("AK-36.24: T-36.24.4 Kachel «Sudokus gelöst»; Stationen 1a bis 3c", () => {
    expect(ANSICHT.S!.geloest).toBe("Sudokus gelöst");
    expect(Store.emptyStats().solved.S).toBe(0);
    expect(ui).toContain("${PFAD_SPIELE.map((id) => `<div class=\"stat\"><b>${S.stats.solved[id]}</b>${GELOEST[id]}</div>`).join(\"\")}");
    expect(ST.map((s) => s.id)).toEqual(["1a", "1b", "1c", "2a", "2b", "2c", "2d", "3a", "3b", "3c"]);
  });
});

// Echter v3-Stand von main e55a9d4 (gespeichert mit storage.ts der Basis in der Sitzung; Laden und Speichern mit der Basis ergibt denselben Text): mit muschel, fluss.kindTempo und offen,
// hinweise.spiele 5; ohne S, anzeige, doppelt.
const V3_BASIS = '{"adaptive":false,"fish":57,"stats":{"solved":{"M":31,"R":17,"H":5,"K":4,"U":3,"Z":2},"errors":{"zehner":6,"knapp":2,"dreher":1,"andere":3},"hints":9},"baseUrl":"https://goerks.github.io/zahlenotter/","M":{"station":"2b","geschafft":["1a","1b","2a"],"results":[{"day":20440,"stars":3,"errs":{},"revealed":false,"station":"2b"},{"day":20441,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"2b"}]},"R":{"station":"1c","geschafft":["1a","1b"],"results":[{"day":20441,"stars":1,"errs":{"knapp":2,"andere":1},"revealed":true,"station":"1c"}]},"H":{"station":"2a","geschafft":["1a","1b"],"results":[]},"K":{"station":"1b","geschafft":["1a"],"results":[{"day":20442,"stars":3,"errs":{},"revealed":false,"station":"1b"}]},"U":{"station":"1a","geschafft":[],"results":[]},"Z":{"station":"2c","geschafft":["2a","2b"],"results":[{"day":20443,"stars":2,"errs":{"andere":1},"revealed":false,"station":"2c"}]},"version":3,"futter":6,"fluss":{"fahrten":4,"frueh":1,"gegessen":18,"entdeckt":40,"gezaehlt":3,"gezaehltRichtig":2,"offen":"Z","tempo":"normal","kindTempo":"flott"},"muschel":{"spiele":3,"frueh":1,"gegessen":5},"hinweise":{"korb":true,"ersteFahrt":true,"spiele":5}}';
const mem = (data: Record<string, string> = {}) => ({ data, getItem: (k: string) => (k in data ? data[k] : null), setItem: (k: string, v: string) => { data[k] = v; } });

describe("AK-36.25 Speicher", () => {
  it("AK-36.25: T-36.25.1 leerer Speicher: S bei 1a, 0, Formen", () => {
    const e = Store.emptyState();
    expect(e.S).toEqual({ station: "1a", geschafft: [], results: [] });
    expect([e.stats.solved.S, e.stats.errors.doppelt]).toEqual([0, 0]);
    expect(e.anzeige).toEqual({});
    expect(Store.anzeigeVon(e, "S")).toBe("formen");
    expect(Store.anzeigeVon(e, "M")).toBe("");
  });
  it("AK-36.25: T-36.25.2 echter v3-Stand der Basis lädt ohne Verlust; einmal «Neu: das Otter-Sudoku!»", () => {
    const roh = JSON.parse(V3_BASIS);
    const st = Store.load(mem({ [Store.KEY_V3]: V3_BASIS }));
    for (const k of Object.keys(roh)) expect(st[k as keyof Store.State], k).toEqual(k === "stats" ? { ...roh.stats, solved: { ...roh.stats.solved, S: 0 }, errors: { ...roh.stats.errors, doppelt: 0 } } : roh[k]);
    expect(st.S).toEqual({ station: "1a", geschafft: [], results: [] });
    expect(Store.anzeigeVon(st, "S")).toBe("formen");
    expect(neuSatz(st.hinweise.spiele)).toBe("Neu: das Otter-Sudoku!");
  });
  it("AK-36.25: T-36.25.3 v2 und v1 laden wie heute, dazu S bei 1a; migrateV1 setzt nur M und R", () => {
    const v2 = JSON.stringify({ version: 2, adaptive: false, fish: 42, baseUrl: "", stats: { solved: { M: 3 }, errors: {}, hints: 1 }, M: { station: "2b", geschafft: ["1a"], results: [] } });
    const a = Store.load(mem({ [Store.KEY_V2]: v2 }));
    expect([a.M.station, a.S.station, a.fish]).toEqual(["2b", "1a", 42]);
    const b = Store.load(mem({ [Store.KEY_V1]: JSON.stringify({ levels: { M: 2, R: 1 }, adaptive: true, hist: { M: [3], R: [] }, fish: 12 }) }));
    expect([b.M.station, b.R.station, b.S.station]).toEqual(["2c", "1c", "1a"]);
  });
  it("AK-36.25: T-36.25.4 Rundreise mit S, doppelt und anzeige", () => {
    const st: Store.State = { ...Store.emptyState(), S: { station: "2d", geschafft: ["1a", "1b", "1c", "2a", "2b", "2c"], results: [{ day: 20444, stars: 2, errs: { doppelt: 2 }, revealed: false, station: "2d" }] }, anzeige: { S: "otter" }, fluss: { ...Store.emptyFluss(), offen: "S" } };
    st.stats = { ...st.stats, solved: { ...st.stats.solved, S: 9 }, errors: { ...st.stats.errors, doppelt: 4 } };
    const m = mem();
    Store.save(st, m);
    expect(Store.load(m)).toEqual(st);
  });
  it("AK-36.25: T-36.25.5 kaputte Werte werden bereinigt, der Rest bleibt", () => {
    for (const anzeige of ["blau", 7, [], null, { S: "blau" }, { S: 3 }, { X: "otter" }]) {
      const st = Store.validateV3({ ...JSON.parse(V3_BASIS), anzeige })!;
      expect(st.anzeige, JSON.stringify(anzeige)).toEqual({});
      expect(Store.anzeigeVon(st, "S")).toBe("formen");
      expect(st.fish).toBe(57);
    }
    for (const S of [3, "1b", ["1a"], { station: "1d" }, { station: "4a" }]) expect(Store.validateV3({ ...JSON.parse(V3_BASIS), S })!.S.station, JSON.stringify(S)).toBe("1a");
    for (const d of [-1, "3", NaN]) {
      const roh = JSON.parse(V3_BASIS); roh.stats.errors.doppelt = d;
      const st = Store.validateV3(roh)!;
      expect(st.stats.errors.doppelt).toBe(0);
      expect(st.stats.errors.zehner).toBe(6);
    }
  });
  it("AK-36.25: T-36.25.6 localStorage fehlt, wirft oder enthält Unsinn: kein Absturz, leerer Stand", () => {
    const wirft = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
    expect(Store.load(wirft).S.station).toBe("1a");
    expect(Store.save(Store.anzeigeWaehlen(Store.emptyState(), "S", "otter"), wirft)).toBe(false);
    expect(Store.load(mem({ [Store.KEY_V3]: "{kein json" })).anzeige).toEqual({});
    expect(Store.load(null).S.station).toBe("1a");
    expect(ui).toContain("S.anzeige = Store.anzeigeWaehlen({ anzeige: S.anzeige }, t.type, wert).anzeige;");
  });
  it("AK-36.25: T-36.25.7 nichts vom Gitter gespeichert; alte Schlüssel unverändert", () => {
    const m = mem({ [Store.KEY_V2]: "v2-text", [Store.KEY_V1]: "v1-text" });
    const t = task("1c", "K7P2Q");
    const st = { ...Store.emptyState(), anzeige: { S: "otter" } };
    Store.save(Store.zustandAus({ ...st, game: { M: st.M, R: st.R, H: st.H, K: st.K, U: st.U, Z: st.Z, S: st.S }, tasks: [t] } as Store.UiZustand), m);
    const text = m.data[Store.KEY_V3];
    for (const w of ["sudoku", "sol", "hilfe", "given", "stufe2Bezahlt"]) expect(text, w).not.toContain(`"${w}"`);
    expect(JSON.parse(text).anzeige).toEqual({ S: "otter" });
    expect([m.data[Store.KEY_V2], m.data[Store.KEY_V1]]).toEqual(["v2-text", "v1-text"]);
  });
  it("AK-36.25: T-36.25.8 UiZustand, zustandAus und Laden in ui.ts mit anzeige", () => {
    expect(lies("../src/storage.ts")).toContain("anzeige: cleanAnzeige(S.anzeige),");
    expect(ui).toContain("S.hinweise = st.hinweise; S.anzeige = st.anzeige;");
  });
});

describe("AK-36.26 Zurücksetzen", () => {
  it("AK-36.26: T-36.26.1 zuruecksetzen leert anzeige; Tempo, adaptive und Adresse bleiben", () => {
    const st = { ...Store.emptyState(), anzeige: { S: "otter" }, adaptive: false, baseUrl: "https://x.y/", fluss: { ...Store.emptyFluss(), tempo: "normal" as const, kindTempo: "flott" as const } };
    const z = Store.zuruecksetzen(st);
    expect(z.anzeige).toEqual({});
    expect(Store.anzeigeVon(z, "S")).toBe("formen");
    expect([z.adaptive, z.fluss.tempo, z.baseUrl, z.fluss.kindTempo]).toEqual([false, "normal", "https://x.y/", ""]);
  });
  it("AK-36.26: T-36.26.2 reset2 setzt S.anzeige sofort", () => {
    const r = ui.slice(ui.indexOf('case "reset2"'), ui.indexOf("break;", ui.indexOf('case "reset2"')));
    expect(r).toContain("S.anzeige = st.anzeige;");
  });
});

describe("AK-36.27 Papierblatt", () => {
  it("AK-36.27: T-36.27.1 blattAnzahlFuer und makeSheet", () => {
    expect([SU.blattAnzahlFuer("1a"), SU.blattAnzahlFuer("1c"), SU.blattAnzahlFuer("3c")]).toEqual([6, 4, 2]);
    expect(ZO.makeSheet("S1A-K7P2Q")!.tasks.map((t) => t.station)).toEqual(Array(6).fill("1a"));
    expect(ZO.makeSheet("S1-K7P2Q")!.tasks.map((t) => t.station)).toEqual(Array(4).fill("1c"));
    expect(ZO.makeSheet("S3-K7P2Q")!.tasks.map((t) => t.station)).toEqual(Array(2).fill("3c"));
  });
  it("AK-36.27: T-36.27.2 Blatt 1c: nur Formen, auch bei Otter-Wahl", () => {
    const t = ZO.makeSheet("S1-K7P2Q")!.tasks[0];
    t.anzeige = "otter";
    const h = SV.brettHtml(t, 0, { static: true }, { aktiv: null, hinweis: null });
    expect(h).toMatch(/sd-(kreis|dreieck|quadrat|kreuz)/);
    expect(h).not.toMatch(/sd-(fisch|muschel|stein|seerose)/);
    expect(h).not.toContain("data-act");
    expect(css).toContain(".sd-blatt .sd-z .f,.sd-zeichenzeile .sd-z .f{fill:var(--sd-blatt-fuellung);stroke:var(--druck)}");
  });
  it("AK-36.27: T-36.27.3 Anleitung und Fuss wörtlich je Station", () => {
    const sh = (st: string) => ({ level: info(st).level, station: st });
    for (const s of ST) {
      const a = SV.blattAnleitung(sh(s.id)), f = SV.blattFussFuer(sh(s.id));
      if (FORMEN.has(s.id)) expect(a).toContain("Male in jedes leere Feld das Zeichen, das fehlt. Jedes Zeichen einmal in jeder Zeile und Spalte.");
      else if (KAESTCHEN.has(s.id)) expect(a).toContain("Schreibe in jedes leere Feld die Zahl, die fehlt. Jede Zahl einmal in jeder Zeile, Spalte und jedem Kästchen. Die dicken Linien zeigen die Kästchen.");
      else expect(a).toContain("Schreibe in jedes leere Feld die Zahl, die fehlt. Jede Zahl einmal in jeder Zeile und Spalte.");
      expect(f).toBe(KAESTCHEN.has(s.id) ? "Fertig? Schau jede Zeile, Spalte und jedes Kästchen nochmals an!" : "Fertig? Schau jede Zeile und Spalte nochmals an!");
      expect(a).not.toMatch(/Schreib /);
    }
  });
  it("AK-36.27: T-36.27.4 Zeichenzeile", () => {
    const a1 = SV.blattAnleitung({ level: 1, station: "1a" }), a2 = SV.blattAnleitung({ level: 1, station: "1c" });
    expect(a1).toContain("Diese Zeichen gibt es:");
    expect(a1.match(/class="sd-z sd-\w+"/g)).toEqual(['class="sd-z sd-kreis"', 'class="sd-z sd-dreieck"', 'class="sd-z sd-quadrat"']);
    expect(a2.match(/class="sd-z sd-\w+"/g)).toHaveLength(4);
    for (const n of ["Kreis", "Dreieck", "Quadrat", "Kreuz"]) expect(a2).toContain(n);
    expect(a2).not.toMatch(/[○△□✕]|sd-fisch/);
    expect(SV.blattAnleitung({ level: 2, station: "2b" })).toContain("Diese Zahlen gibt es: 1 2 3 4");
    expect(SV.blattAnleitung({ level: 3, station: "3a" })).toContain("Diese Zahlen gibt es: 1 2 3 4 5 6");
  });
  it("AK-36.27: T-36.27.5 Lösung blau nur in den Lücken; dicke Kästchengrenzen; Feldmasse aus Tokens", () => {
    const t = ZO.makeSheet("S2-K7P2Q")!.tasks[0];
    const h = SV.brettHtml(t, 0, { static: true, sol: true }, { aktiv: null, hinweis: null });
    expect(h.split('class="sol"').length - 1).toBe(lueckenVon(t));
    expect(h).toContain(" kr"); expect(h).toContain(" ku");
    expect(root).toContain("--blatt-sd-3:20mm; --blatt-sd-4:18mm; --blatt-sd-6:15mm;");
    expect(css).toContain(".sheet .sd-blatt .cell.kr{border-right-width:var(--blatt-sd-dick)}");
    expect(css).toContain(".sd-blatt .sol{color:var(--blatt-loesung);display:contents}");
  });
  it("AK-36.27: T-36.27.7 Blatt 1a (3×3, 6 Gitter) eine A4-Seite: engere Abstände nur im Druck und nur beim 3×3-Blatt (Nachbesserung)", () => {
    const druck = css.slice(css.indexOf("@media print{"));
    for (const r of [".sheet:has(.sd-blatt.sd-n3) header{margin-bottom:var(--abstand-xs)}", ".sheet:has(.sd-blatt.sd-n3) .instr{margin-top:var(--abstand-xs)}", ".sheet:has(.sd-blatt.sd-n3) footer{margin-top:var(--abstand-s)}"]) {
      expect(druck).toContain(r);
      expect(css.indexOf(r)).toBe(css.lastIndexOf(r)); // nur einmal, nur im Druck
    }
    // das Feld bleibt 20 mm, es wird nichts verkleinert
    expect(root).toContain("--blatt-sd-3:20mm;");
    expect(ZO.makeSheet("S1A-K7P2Q")!.tasks.length).toBe(6);
  });
  it("AK-36.27: T-36.27.6 Bildschirm Papierblatt: Wahl über ANSICHT, genSheet unverändert", () => {
    expect(ANSICHT.S!.blattWahl).toBe("Otter-Sudoku (2 oder 4 Gitter)");
    expect(ui).toContain('case "genSheet": S.sheet = ZO.makeSheet(ZO.makeCode(S.sheetType, S.sheetLevel)); S.showSol = false; S.printNote = ""; break;');
  });
});

describe("AK-36.28 Prüfmodus, Code und QR", () => {
  it("AK-36.28: T-36.28.1 Code des Blatts ergibt dasselbe Blatt", () => {
    const a = ZO.makeSheet("S2A-T5HQ9")!, p = ZO.parseCode(a.code)!;
    expect(ZO.makeSheet(p.code)!.tasks.map((t) => t.sol)).toEqual(a.tasks.map((t) => t.sol));
  });
  it("AK-36.28: T-36.28.2 Prüfmodus: Formen, keine Zeichenwahl", () => {
    const t = ZO.makeSheet("S1-K7P2Q")!.tasks[0];
    expect(t.anzeige).toBeUndefined();
    expect(html(t)).not.toMatch(/sd-(fisch|muschel|stein|seerose)/);
    expect(SV.tasten(t).map((k) => k.name)).toEqual(["Kreis", "Dreieck", "Quadrat", "Kreuz"]);
    const chk = ui.slice(ui.indexOf("  function checkHtml() {"), ui.indexOf("  function pfadZeile("));
    expect(chk).not.toContain("bannerZusatz");
  });
  it("AK-36.28: T-36.28.3 Alles prüfen wertet wie das Spiel", () => {
    const sh = ZO.makeSheet("S2-K7P2Q")!;
    const a = sh.tasks[0];
    for (let i = 0; i < a.sol.length; i++) if (!a.given[i]) a.val[i] = String(a.sol[i]);
    expect(ZO.checkTask(a).status).toBe("ok");
    const b = setze(sh.tasks[1], L4, L4.map((_, i) => !E3.some(([r, c]) => ix(4, r, c) === i)));
    [2, 3, 2].forEach((v, k) => { b.val[ix(4, 1, k + 1)] = String(v); });
    ZO.checkTask(b);
    expect(b.errLog).toEqual(["doppelt", "doppelt", "doppelt"]);
  });
});

describe("AK-36.29 bis AK-36.31 (Unit-Ebene)", () => {
  it("AK-36.29: T-36.29.1 .spiel-s am Ende der Listen des Querrasters, 5 :has-Regeln", () => {
    expect(css).toContain(".spiel-z,.spiel-m,.spiel-h,.spiel-k,.spiel-s{display:grid;");
    expect(css).toContain(".spiel-k>.leiste,.spiel-z>.leiste,.spiel-m>.leiste,.spiel-h>.leiste,.spiel-s>.leiste{--app-innen:");
    expect(css).toContain("html.mit-leiste:has(#app>.spiel-k,#app>.spiel-z,#app>.spiel-m,#app>.spiel-h,#app>.spiel-s) #app{");
    expect(css.split(":has(#app>").length - 1).toBe(5);
    expect(css).not.toMatch(/\.spiel-s,\.spiel-/);
  });
  it("AK-36.29: T-36.29.2 Formel der Feldgrösse aus Tokens", () => {
    expect(root).toContain("--sd-min:var(--touch);");
    expect(sdBlock).toContain("--sd-feld:clamp(var(--sd-min),min(calc((var(--sd-platz-b) - var(--sd-linien)) / var(--sd-n)),calc((var(--sicht-h) - env(safe-area-inset-bottom) - var(--sd-reserve) - var(--sd-linien-h)) / var(--sd-n))),var(--sd-max));");
    for (const n of ["sd-max-3", "sd-max-4", "sd-max-6", "sd-reserve-quer", "sd-reserve-hoch"]) expect(css).toContain(`var(--${n})`);
  });
  it("AK-36.30: T-36.30.1 Sätze kurz, Zahlen als Ziffern, keine Druckwörter", () => {
    const saetze = (s: string) => s.replace(/^Fast! /, "").split(/(?<=[.!?])\s+/).filter(Boolean).length;
    const AUSNAHMEN = ["Ein grosses Rätsel. Nimm dir Zeit."];
    const alle: string[] = [];
    for (const s of ST) {
      const t = task(s.id, "K7P2Q");
      for (const k of [0, 1, 2]) { alle.push(SV.startSatz(t, k)); t.anzeige = "otter"; alle.push(SV.startSatz(t, k)); t.anzeige = undefined; }
      alle.push(SV.auftrag(t), SV.geloestSatz(t), ...Object.values(SV.SUDOKU_SAETZE).filter(Boolean));
      ZO.applyHint(t, null); const h2 = ZO.applyHint(t, null);
      alle.push(h2.text);
    }
    alle.push(SV.anzeigeSatz(task("1c", "K7P2Q"), "otter")!, SV.anzeigeSatz(task("1c", "K7P2Q"), "formen")!, "Tippe zuerst ein leeres Feld an.", "Alle Felder sind voll. Tippe auf Prüfen.");
    for (const s of alle) {
      if (!AUSNAHMEN.includes(s)) expect(s).not.toMatch(/schnell|Zeit|Rekord|verlierst|Fehler/);
      // «Eins bleibt übrig» (Hilfe 2, wörtlich aus dem Detail-Design) meint ein Zeichen, keine Zahl
      expect(s).not.toMatch(/\b(zwei|drei|vier|fünf|sechs)\b/i);
      // Hilfe 2 hat 3 Sätze (Hinweis, Rest, Angebot «Aufdecken»): Satz aus dem Detail-Design, wörtlich wie in T-36.15.6
      const max = /Drückst du nochmals «Hilfe»/.test(s) ? 3 : 2;
      expect(saetze(s), s).toBeLessThanOrEqual(max);
    }
    const t = bau("1c", L4, E1, [2, 1, 1]); pruefe(t); sd(t).falsch = 2;
    expect(saetze(SV.satz(t, "doppelSpalte")!)).toBeLessThanOrEqual(3);
  });
  it("AK-36.30: T-36.30.2 Startsätze ohne Versprechen", () => {
    const ALT = ["Such eine Zeile mit nur 1 Lücke", "wo nur 1 Zahl fehlt", "Such eine Zeile, in der nur 1 Zahl fehlt", "Such ein Kästchen, in dem nur 1 Zahl fehlt", "Wo kann die 1 in dieser Zeile", "Dann wähle unten ein Zeichen"];
    for (const s of ST) for (const k of [0, 1, 2]) for (const anz of [undefined, "otter"]) {
      const t = task(s.id, "K7P2Q"); t.anzeige = anz;
      const x = SV.startSatz(t, k);
      for (const a of ALT) expect(x).not.toContain(a);
      expect(x).not.toMatch(/nur 1|die 1|dieser Zeile|dieser Spalte|diesem Kästchen/);
      if (k === 2 && FORMEN.has(s.id)) expect(x).not.toContain(anz === "otter" ? "Tippe oben auf den Fisch" : "Tippe oben auf den Kreis");
    }
  });
  it("AK-36.30: T-36.30.3 Bildschirmleser: Gitter und Vorlesetexte; Blase role=status; kein Pulsieren bei weniger Bewegung", () => {
    const t = bau("1c", L4, E1, [2, 1, ""]);
    let h = html(t);
    expect(h).toContain('role="grid" aria-label="Rätsel 4 mal 4"');
    expect(h).toContain('aria-label="Zeile 3, Spalte 1: leer"');
    expect(h).toContain('aria-label="Zeile 1, Spalte 3: Quadrat, vorgegeben"');
    t.val[ix(4, 3, 1)] = "3"; t.val[ix(4, 1, 1)] = "1"; pruefe(t);
    h = html(t);
    expect(h).toContain('aria-label="Zeile 1, Spalte 1: Kreis, richtig"');
    expect(h).toContain('aria-label="Zeile 1, Spalte 2: Kreis, stimmt noch nicht"');
    t.anzeige = "otter";
    expect(html(t)).toContain('aria-label="Zeile 1, Spalte 1: Fisch, richtig"');
    expect(ui).toContain('role="status"');
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.sd-gitter .cell.puls{animation:none}}");
  });
  it("AK-36.31: T-36.31.1 Wächter: LOGIK und ANSICHT, keine Weiche in ui.ts, Importe", () => {
    expect(ZO.LOGIK.S).toBeTruthy(); expect(ANSICHT.S).toBeTruthy();
    expect(ui).not.toContain('"S"');
    expect(ui).not.toMatch(/\bS:/);
    for (const m of sudokuSrc.matchAll(/^import (.*) from "\.\/logic";$/gm)) expect(m[1]).toMatch(/^type /);
    expect(logicSrc).not.toContain("sudoku-ui");
    expect(sudokuUiSrc).not.toMatch(/^import [^\n]*muschel-ui/m);
  });
  it("AK-36.31: T-36.31.2 kein .skip, .only, .todo, xit in den Tests", () => {
    for (const f of ["./sudoku.test.ts", "./leiste.test.ts", "./kiosk.test.ts", "./storage.test.ts", "./start.test.ts", "./zauber.test.ts", "./uhr.test.ts", "./puzzle.test.ts", "./blatt.test.ts", "./fluss-tempo.test.ts"]) {
      const s = lies(f);
      expect(s, f).not.toMatch(/\b(it|describe|test)\.(skip|only|todo)\b|\bxit\(/);
    }
  });
});
