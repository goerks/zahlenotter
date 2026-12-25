// Zauberquadrat (Ticket 31): Generator, Stationen, Lücken, Codes, Doppel, Eingabe, Prüfen, Folgefehler, Sätze, Hilfen, Kosten,
// Schild in 3c, Leuchten, Pfeiltasten, Pfad, Einheit, Startseite, Elternseite, Speicher, Papierblatt, Darstellung, Wächter.
// Testnamen tragen die Nummer des Abnahmekriteriums (AK-31.n) und des Testfalls (T-31.n.m) aus «Tester: Abnahmekriterien und
// Testfälle Zauberquadrat» und «Tester: Testfälle nachgeführt» (8. Dezember 2026). Summen, Lösbarkeit und Folgefehler rechnet der
// Test selbst nach (eigene Linien, eigene Quadrate), nicht mit den Funktionen des Generators.
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import * as ZO from "../src/logic";
import * as ZM from "../src/zauber";
import * as ZU from "../src/zauber-ui";
import * as Store from "../src/storage";
import * as P from "../src/progress";
import * as Pfad from "../src/pfad";
import { ANSICHT } from "../src/spielansicht";
import { SPIELE, NEUESTER_STAND, PFAD_SPIELE, spielName } from "../src/spiele";
import { neuSatz } from "../src/start";
import { feldSenkrecht, type FeldLage } from "../src/navigation";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const zauberSrc = readFileSync(new URL("../src/zauber.ts", import.meta.url), "utf8");
const zauberUiSrc = readFileSync(new URL("../src/zauber-ui.ts", import.meta.url), "utf8");
const cssRoh = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const css = cssRoh.replace(/\s+/g, " ");

afterEach(() => vi.restoreAllMocks());

// ---------- Hilfsmittel des Tests (unabhängig vom Generator) ----------
const ST = ZO.STATIONS.Z;
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => { const r = ZO.rngFrom("zq" + k); return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(""); };
const anzahl = (station: string) => (station === "3b" || station === "3c" ? 3000 : 1500);
const task = (station: string, seed: string) => ZO.makeTask("Z", +station[0] as ZO.Level, seed, station);
const cache: Record<string, ZO.Task[]> = {};
const aufgaben = (station: string) => (cache[station] ||= Array.from({ length: anzahl(station) }, (_, k) => task(station, seedOf(k))));
const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
/** Eigene Linien: Index der Aufgabe (F1 bis F9 = 1 bis 9), Reihen, Spalten, ↘, ↙ */
const L: number[][] = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [1, 4, 7], [2, 5, 8], [3, 6, 9], [1, 5, 9], [3, 5, 7]];
const summe = (f: number[], l: number[]) => l.reduce((a, i) => a + f[i], 0);
const luecken = (t: ZO.Task) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => !t.given[i]);
/** Ausbreiten über die Linien, eigene Fassung; unbekannt: Menge der Indizes 1 bis 9 */
function eigenesAusbreiten(unbekannt: Set<number>): boolean {
  let neu = true;
  while (neu) { neu = false; for (const l of L) { const u = l.filter((i) => unbekannt.has(i)); if (u.length === 1) { unbekannt.delete(u[0]); neu = true; } } }
  return unbekannt.size === 0;
}
const eigenSofort = (g: number[]) => g.every((x) => L.some((l) => l.includes(x) && l.filter((i) => g.includes(i)).length === 1));

/** Feste Beispiele des Testers */
const Q0 = [8, 1, 6, 3, 5, 7, 4, 9, 2];
const Q1 = [9, 14, 7, 8, 10, 12, 13, 6, 11];
const P2 = [2, 8], PK = [2, 4, 6, 8], PE = [1, 2, 4, 5];
/** Aufgabe von Hand: Quadrat q, Lücken (F-Nummern), Station (bestimmt Stufe und ob die Summe gegeben ist) */
function bau(station: string, q: number[], lk: number[]): ZO.Task {
  const t = task(station, "ABCDE");
  const gegeben = ZM.ZAUBER_DIMS[station].summe === "gegeben";
  t.sol = [q[0] + q[1] + q[2], ...q];
  t.given = t.sol.map((_, i) => (i === 0 ? gegeben : !lk.includes(i)));
  t.st = t.given.map((g) => (g ? "given" : ""));
  t.val = t.sol.map(() => "");
  t.zauber = { summeGegeben: gegeben, hilfe: { linie: null, ziel: null, karte: false, karteBezahlt: false } };
  return t;
}
/** Eingaben setzen: Index → Text (grüne Felder bleiben) */
const tippe = (t: ZO.Task, e: Record<number, number | string>) => { for (const [i, v] of Object.entries(e)) if (t.st[+i] !== "ok") t.val[+i] = String(v); };
/** Alle offenen Felder richtig, ausser den genannten */
const richtigAusser = (t: ZO.Task, e: Record<number, number | string>) => { for (const i of ZO.blanksOf(t)) if (t.st[i] !== "ok") t.val[i] = String(t.sol[i]); tippe(t, e); };
const orange = (t: ZO.Task) => t.st.map((s, i) => (s === "bad" ? i : -1)).filter((i) => i >= 0);
const satzNach = (t: ZO.Task) => { const k = ZO.befund(t)!; return ZU.satz(t, k) ?? ZU.ZAUBER_SAETZE[k]; };
const FAST = "Fast! Die orangen Felder stimmen noch nicht.";

/** Alle gültigen Quadrate eines Zahlenraums, eigene Aufzählung über Mitte und Abstände mit echter Prüfung auf Verschiedenheit */
const qCache: Record<string, number[][]> = {};
function alleQuadrate(lo: number, hi: number, f: number): number[][] {
  const k = lo + ":" + hi + ":" + f;
  if (qCache[k]) return qCache[k];
  const out: number[][] = [];
  // c ± a und c ± b sind Zahlen des Quadrats, darum |a|, |b| ≤ Abstand der Mitte zum Rand (nur Grenze, die Prüfung folgt)
  for (let c = lo; c <= hi; c++) { const d = Math.min(c - lo, hi - c); for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) {
    const q = [c - b, c + a + b, c - a, c - a + b, c, c + a - b, c + a, c - a - b, c + b];
    if (q.some((x) => x < lo || x > hi) || new Set(q).size !== 9) continue;
    out.push(q.map((x) => x * f));
  } }
  return (qCache[k] = out);
}
const RAUM: Record<string, [number, number, number]> = { "2a": [1, 9, 1], "2b": [1, 20, 1], "2c": [1, 20, 1], "2d": [1, 20, 1], "3a": [1, 9, 10], "3b": [1, 99, 1], "3c": [1, 99, 1] };

describe("AK-31.1 Generator gültig", () => {
  it("AK-31.1: alle 8 Linien geben die Summe im Schild (T-31.1.1)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) for (const l of L) expect(summe(t.sol, l)).toBe(t.sol[0]);
  });
  it("AK-31.1: die 9 Zahlen sind ganz, positiv, verschieden, höchstens zweistellig (T-31.1.2)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const f = t.sol.slice(1);
      expect(f.every((x) => Number.isInteger(x) && x > 0 && x <= 99)).toBe(true);
      expect(new Set(f).size).toBe(9);
    }
  });
  it("AK-31.1: Zahlenraum je Station; grösste Zahl kommt vor (T-31.1.3)", () => {
    const max: Record<string, number> = {};
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const f = t.sol.slice(1);
      max[s.id] = Math.max(max[s.id] ?? 0, ...f);
      if (s.id === "2a") { expect(f.every((x) => x >= 1 && x <= 9)).toBe(true); expect(t.sol[0]).toBe(15); }
      else if (s.id === "3a") { expect(f.every((x) => x >= 10 && x <= 90 && x % 10 === 0)).toBe(true); expect(t.sol[0]).toBe(150); }
      else if (s.level === 2) expect(f.every((x) => x >= 1 && x <= 20)).toBe(true);
      else expect(f.every((x) => x >= 1 && x <= 99)).toBe(true);
    }
    for (const id of ["2b", "2c", "2d"]) expect(max[id], id).toBe(20);
    for (const id of ["3b", "3c"]) expect(max[id], id).toBe(99);
  });
  it("AK-31.1: Vielfalt: 2a und 3a alle 8 Drehungen und Spiegelungen, 2b bis 2d mindestens 400, 3b und 3c mindestens 2900 verschiedene; Summen 15 bis 48 (T-31.1.4)", () => {
    const versch = (id: string) => new Set(aufgaben(id).map((t) => t.sol.join(","))).size;
    expect(versch("2a")).toBe(8); expect(versch("3a")).toBe(8);
    for (const id of ["2b", "2c", "2d"]) {
      expect(versch(id), id).toBeGreaterThanOrEqual(400);
      for (const t of aufgaben(id)) { expect(t.sol[0]).toBeGreaterThanOrEqual(15); expect(t.sol[0]).toBeLessThanOrEqual(48); }
    }
    for (const id of ["3b", "3c"]) expect(versch(id), id).toBeGreaterThanOrEqual(2900);
  });
  it("AK-31.1: Formel-Probe: Q0 und Q1 gültig; Mitte 10, a = 2, b = 1 hat Doppel und fehlt in jeder Liste (T-31.1.5)", () => {
    for (const q of [Q0, Q1]) { for (const l of L) expect(summe([0, ...q], l)).toBe(summe([0, ...q], L[0])); expect(new Set(q).size).toBe(9); }
    const dd = ZM.quadrat(10, 2, 1);
    expect(new Set(dd).size).toBeLessThan(9);
    expect(ZM.verschieden(2, 1)).toBe(false);
    for (const r of ["loshu", "20", "zehner", "99"] as const) {
      const l = ZM.quadratListe(r);
      for (let k = 0; k < l.length; k++) expect(new Set(ZM.quadratAus(r, k)).size).toBe(9);
    }
  });
  it("AK-31.1: keine leere Liste: für jede Station Quadrate und Muster (T-31.1.6)", () => {
    for (const s of ST) {
      expect(ZM.quadratListe(ZM.ZAUBER_DIMS[s.id].raum).length, s.id).toBeGreaterThan(0);
      expect(ZM.musterListe(s.id).length, s.id).toBeGreaterThan(0);
    }
    expect(ZM.quadratListe("loshu").length).toBe(8);
    expect(ZM.quadratListe("zehner").length).toBe(8);
  });
});

describe("AK-31.2 Deterministisch", () => {
  it("AK-31.2: gleicher Code ergibt dieselbe Aufgabe und denselben Startsatz (T-31.2.1)", () => {
    for (const s of ST) for (let k = 0; k < 50; k++) {
      const a = task(s.id, seedOf(k)), b = task(s.id, seedOf(k));
      expect(a.sol).toEqual(b.sol); expect(a.given).toEqual(b.given); expect(a.zauber).toEqual(b.zauber);
      expect(ZU.startSatz(a, k)).toBe(ZU.startSatz(b, k));
    }
  });
  it("AK-31.2: kein Math.random beim Erzeugen, Lösen und Zeichnen; zweimal zeichnen ergibt dasselbe (T-31.2.2)", () => {
    vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Math.random"); });
    for (const s of ST) for (let k = 0; k < 30; k++) {
      const t = task(s.id, seedOf(k));
      expect(ZM.loeseZauber(t)).toEqual(t.sol);
      const z = { aktiv: null, hinweis: null };
      expect(ZU.brettHtml(t, 0, {}, z)).toBe(ZU.brettHtml(t, 0, {}, z));
      expect(ZU.brettHtml(t, 0, { static: true, sol: true }, z)).toBe(ZU.brettHtml(t, 0, { static: true, sol: true }, z));
    }
    expect(ZO.makeSheet("Z2-K7P2Q")!.tasks).toHaveLength(6);
  });
  it("AK-31.2: Zufallsstart Z2:/Z3: für Standard, Z2a: usw. für die anderen; Fingerabdruck der Z-Codes festgehalten (T-31.2.3)", () => {
    for (const s of ST) {
      const erwartet = ZM.genZauber(ZO.rngFrom(s.standard ? "Z" + s.level + ":K7P2Q" : "Z" + s.id + ":K7P2Q"), s.id);
      expect(task(s.id, "K7P2Q").sol, s.id).toEqual(erwartet.sol);
      expect(task(s.id, "K7P2Q").given, s.id).toEqual(erwartet.given);
    }
    const fest = ZO.makeTask("Z", 2, "K7P2Q");
    expect({ sol: fest.sol, given: fest.given.map(Number).join("") }).toEqual(Z_FESTE_AUFGABE);
    let s = "";
    for (const st of ST) for (let k = 0; k < 100; k++) { const t = ZO.makeTask("Z", st.level, "S" + k, st.id); s += st.id + t.sol.join(",") + t.given.map(Number).join("") + ";"; }
    expect(fnv(s)).toBe(Z_FINGERABDRUCK);
    let b = "";
    for (const c of ["Z2-K7P2Q", "Z3-K7P2Q", "Z2A-ABCDE", "Z2B-T5HQ9", "Z2D-23456", "Z3A-K7P2Q", "Z3B-ABCDE"]) { const sh = ZO.makeSheet(c)!; b += sh.code + ":" + sh.tasks.map((t) => t.sol.join(",") + "|" + t.given.map(Number).join("")).join("/") + ";"; }
    expect(fnv(b)).toBe(Z_BLATT_FINGERABDRUCK);
  });
  it("AK-31.2: Stufe 1 oder unbekannte Station: kein Absturz, Rückfall auf eine Z-Station (T-31.2.4)", () => {
    const a = ZO.makeTask("Z", 1, "ABCDE");
    expect(a.station).toBe("2a");
    expect(ZO.makeTask("Z", 1, "ABCDE", "1a").station).toBe("2a");
    expect(ZO.makeTask("Z", 2, "ABCDE", "9z").station).toBe("2c");
    const z = ZO.ziehAufgabe("Z", "1a", []);
    expect(ST.map((s) => s.id)).toContain(z.task.station);
    expect(ZO.parseCode(z.code)).not.toBeNull();
  });
});
// Stand des Zauberquadrats beim Bau (Ticket 31); ändert er sich, ergeben bestehende Z-Codes andere Aufgaben.
const Z_FINGERABDRUCK = "8cd040e4";
const Z_BLATT_FINGERABDRUCK = "33af12a0";
const Z_FESTE_AUFGABE = { sol: [45, 14, 19, 12, 13, 15, 17, 18, 11, 16], given: "1110111000" };

describe("AK-31.3 Stationen", () => {
  it("AK-31.3: 2a bis 3c mit den Namen aus dem Entwurf, Standard 2c und 3c, keine Station der Klasse 1 (T-31.3.1)", () => {
    expect(ST.map((s) => s.id)).toEqual(["2a", "2b", "2c", "2d", "3a", "3b", "3c"]);
    expect(ST.map((s) => s.name)).toEqual(["Zaubersumme 15", "Zahlen bis 20", "Vier Lücken", "Eins nach dem andern", "Zehnerzahlen", "Zahlen bis 99", "Summe finden"]);
    expect(ST.filter((s) => s.standard).map((s) => s.id)).toEqual(["2c", "3c"]);
    expect(ST.some((s) => s.level === 1)).toBe(false);
    for (const k of [2, 3]) expect(ST.filter((s) => s.level === k).length).toBeLessThanOrEqual(4);
    expect(ZO.standardStation("Z", 1)).toBeUndefined();
  });
  it("AK-31.3: stufenVon: Z nur 2 und 3, die anderen 1 bis 3 (T-31.3.2)", () => {
    expect(ZO.stufenVon("Z")).toEqual([2, 3]);
    for (const ty of ["M", "R", "H", "K", "U"] as const) expect(ZO.stufenVon(ty), ty).toEqual([1, 2, 3]);
  });
  it("AK-31.3: zwischen zwei Stationen ändert sich genau eine Stellschraube (T-31.3.3)", () => {
    const erwartet = ["raum", "luecken", "reihenfolge", "raum", "raum", "summe"];
    for (let k = 1; k < ST.length; k++) {
      const a = ZM.ZAUBER_DIMS[ST[k - 1].id], b = ZM.ZAUBER_DIMS[ST[k].id];
      const diff = (Object.keys(a) as (keyof ZM.ZauberDims)[]).filter((x) => a[x] !== b[x]);
      expect(diff, ST[k].id).toEqual([erwartet[k - 1]]);
    }
  });
});

describe("AK-31.4 Lücken und eindeutige Lösung", () => {
  it("AK-31.4: 2 Lücken in 2a und 2b, sonst 4; Schild gegeben ausser in 3c (T-31.4.1)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      expect(luecken(t).length).toBe(s.id === "2a" || s.id === "2b" ? 2 : 4);
      expect(t.given[0]).toBe(s.id !== "3c");
    }
  });
  it("AK-31.4: 2a bis 2c sofort lösbar, eigene Rechnung (T-31.4.2)", () => {
    for (const id of ["2a", "2b", "2c"]) for (const t of aufgaben(id)) expect(eigenSofort(luecken(t))).toBe(true);
  });
  it("AK-31.4: 2d bis 3c brauchen eine Reihenfolge und sind trotzdem ganz lösbar; PE ist ein Muster für 2d, PK nicht (T-31.4.3)", () => {
    for (const id of ["2d", "3a", "3b", "3c"]) for (const t of aufgaben(id)) {
      expect(eigenSofort(luecken(t))).toBe(false);
      expect(eigenesAusbreiten(new Set(luecken(t)))).toBe(true);
    }
    const als09 = (g: number[]) => g.map((i) => i - 1);
    expect(ZM.musterListe("2d")).toContainEqual(als09(PE));
    expect(ZM.musterListe("2d")).not.toContainEqual(als09(PK));
    expect(ZM.musterListe("2c")).toContainEqual(als09(PK));
  });
  it("AK-31.4: 3c hat mindestens 1 volle Linie, damit sind Schild und Felder lösbar (T-31.4.4)", () => {
    for (const t of aufgaben("3c")) {
      const voll = L.filter((l) => l.every((i) => t.given[i]));
      expect(voll.length).toBeGreaterThanOrEqual(1);
      expect(summe(t.sol, voll[0])).toBe(t.sol[0]);
    }
  });
  it("AK-31.4: der Löser findet sol nur aus den gegebenen Zahlen (T-31.4.5)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const verdeckt = { sol: t.sol.map((v, i) => (t.given[i] ? v : -999)), given: t.given };
      expect(ZM.loeseZauber(verdeckt)).toEqual(t.sol);
    }
  });
  it("AK-31.4: eindeutig: genau ein gültiges Quadrat des Zahlenraums passt zu den gegebenen Zahlen (T-31.4.6)", () => {
    for (const s of ST) {
      const qs = alleQuadrate(...RAUM[s.id]);
      const liste = s.level === 3 && s.id !== "3a" ? aufgaben(s.id).slice(0, 300) : aufgaben(s.id).slice(0, 400);
      for (const t of liste) {
        let n = 0;
        for (const q of qs) {
          if (t.given[0] && q[0] + q[1] + q[2] !== t.sol[0]) continue;
          let ok = true;
          for (let i = 1; i <= 9 && ok; i++) if (t.given[i] && q[i - 1] !== t.sol[i]) ok = false;
          if (ok) n++;
        }
        expect(n, s.id + " " + t.seed).toBe(1);
      }
    }
  }, 30000);
  it("AK-31.4: die 4 Ecken kommen nie vor; Anzahl der Muster 36, 36, 41, 84, 84, 84, 72 (T-31.4.7)", () => {
    expect(ST.map((s) => ZM.musterListe(s.id).length)).toEqual([36, 36, 41, 84, 84, 84, 72]);
    for (const s of ST) expect(ZM.musterListe(s.id).some((m) => m.join() === "0,2,6,8")).toBe(false);
    expect(eigenesAusbreiten(new Set([1, 3, 7, 9]))).toBe(false);
  });
});

describe("AK-31.5 Codes", () => {
  it("AK-31.5: Codes erzeugt und gelesen, Standard ohne Buchstaben (T-31.5.1)", () => {
    for (const s of ST) for (let k = 0; k < 20; k++) {
      const c = ZO.makeCode("Z", s.level, s.id);
      expect(c).toMatch(/^Z[23][ABD]?-[A-HJ-NP-Z2-9]{5}$/);
      expect(c[2] === "-").toBe(s.standard);
      expect(ZO.parseCode(c)).toMatchObject({ type: "Z", level: s.level, station: s.id });
    }
  });
  it("AK-31.5: Z2C wird Z2, Z3C wird Z3; Kleinbuchstaben und Leerzeichen (T-31.5.2)", () => {
    expect(ZO.parseCode("Z2C-K7P2Q")!.code).toBe("Z2-K7P2Q");
    expect(ZO.parseCode("Z3C-K7P2Q")!.code).toBe("Z3-K7P2Q");
    expect(ZO.makeSheet("Z2C-K7P2Q")!.tasks.map((t) => t.sol)).toEqual(ZO.makeSheet("Z2-K7P2Q")!.tasks.map((t) => t.sol));
    expect(ZO.parseCode("z2 - k7p2q")).toEqual({ type: "Z", level: 2, station: "2c", seed: "K7P2Q", code: "Z2-K7P2Q" });
    expect(ZO.parseCode("Z3A-K7P2Q")!.station).toBe("3a");
  });
  it("AK-31.5: ungültige Codes ergeben null (T-31.5.3)", () => {
    for (const bad of ["Z1-K7P2Q", "Z1A-K7P2Q", "Z1B-K7P2Q", "Z1C-K7P2Q", "Z1D-K7P2Q", "Z3D-K7P2Q", "Z2E-K7P2Q", "Z4-K7P2Q", "Z2-ABCD", "Z2-ABCDI"]) {
      expect(ZO.parseCode(bad), bad).toBeNull();
      expect(ZO.makeSheet(bad), bad).toBeNull();
    }
  });
  it("AK-31.5: kein Übersprechen zwischen Z, K und U (T-31.5.4)", () => {
    expect(ZO.parseCode("Z2-K7P2Q")!.type).toBe("Z");
    expect(ZO.parseCode("K2-K7P2Q")!.type).toBe("K");
    expect(ZO.parseCode("U2-K7P2Q")!.type).toBe("U");
    expect(ZO.makeSheet("Z2-K7P2Q")!.tasks[0].zauber).toBeDefined();
    expect(ZO.makeSheet("K2-K7P2Q")!.tasks[0].kiosk).toBeDefined();
    expect(ZO.makeSheet("U2-K7P2Q")!.tasks[0].uhr).toBeDefined();
  });
  it("AK-31.5: Stufe 1 wird für Z nie angeboten (T-31.5.5)", () => {
    expect(ui).toContain('${seg(S.sheetLevel, "sheetLevel", ZO.stufenVon(S.sheetType).map((l) => [l, "Stufe " + l]))}');
    expect(ZO.stufenVon("Z")).not.toContain(1);
  });
});

describe("AK-31.6 Keine Doppel", () => {
  it("AK-31.6: Schlüssel = Summe und Zahlen in ihrer Lage; andere Lücken gleich, gedreht anders (T-31.6.1)", () => {
    const a = bau("2c", Q0, PK), b = bau("2d", Q0, PE);
    expect(ZO.aufgabenSchluessel(a)).toBe(ZO.aufgabenSchluessel(b));
    const gedreht = [4, 3, 8, 9, 5, 1, 2, 7, 6]; // Q0 um 90° gedreht
    for (const l of L) expect(summe([0, ...gedreht], l)).toBe(15);
    expect(ZO.aufgabenSchluessel(bau("2c", gedreht, PK))).not.toBe(ZO.aufgabenSchluessel(a));
  });
  it("AK-31.6: 2000 Einheiten zu 5 je Station ohne Doppel, auch in 2a und 3a (T-31.6.2)", () => {
    for (const s of ST) for (let e = 0; e < 2000; e++) {
      const bisher: string[] = [];
      for (let k = 0; k < 5; k++) { const { task: t } = ZO.ziehAufgabe("Z", s.id, bisher); const key = ZO.aufgabenSchluessel(t); expect(bisher).not.toContain(key); bisher.push(key); }
    }
  }, 30000);
  it("AK-31.6: Blätter: 6 Aufgaben ohne Doppel, alle aus der Station des Codes, gleicher Code gleiches Blatt (T-31.6.3)", () => {
    for (const s of ST) for (let k = 0; k < 1000; k++) {
      const code = "Z" + s.level + (s.standard ? "" : s.id[1].toUpperCase()) + "-" + seedOf(k);
      const sh = ZO.makeSheet(code)!;
      expect(sh.tasks).toHaveLength(6);
      expect(new Set(sh.tasks.map(ZO.aufgabenSchluessel)).size).toBe(6);
      expect(sh.tasks.every((t) => t.station === s.id)).toBe(true);
      if (k < 20) expect(ZO.makeSheet(code)!.tasks.map((t) => t.sol)).toEqual(sh.tasks.map((t) => t.sol));
    }
  }, 30000);
  it("AK-31.6: die Regeln AK-28.1 und AK-18.19 laufen über alle TYPEN, Z ist dabei (T-31.6.4)", () => {
    expect(ZO.TYPEN).toContain("Z");
    expect(ZO.BLATT_ANZAHL.Z).toBe(6);
  });
});

// Fingerabdrücke auf main 1e04e0f (vor Ticket 31), gleiche Rechnung wie in uhr.test.ts, zusätzlich mit der Otter-Uhr
const VORHER_31: Record<string, string> = {
  aufgabenM: "9600358b", verhaltenM: "f9a8af3e", blaetterM: "4e4f7897",
  aufgabenR: "8f087f62", verhaltenR: "9039698e", blaetterR: "55aa792f",
  aufgabenH: "1294fdf7", verhaltenH: "95824b69", blaetterH: "5ffd1828",
  aufgabenK: "6c93a6e8", verhaltenK: "9797ee97", blaetterK: "a431e95d",
  aufgabenU: "c50efa89", verhaltenU: "589f2c05", blaetterU: "c9508c6f",
};
function fingerabdruecke(typen: readonly ZO.TaskType[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const type of typen) {
    let s = "";
    for (const st of ZO.STATIONS[type]) for (let k = 0; k < 200; k++) {
      const t = ZO.makeTask(type, st.level, "F" + k, st.id);
      const { val: _v, st: _s, seen: _n, errLog: _e, revealed: _r, showSteps: _w, ...rest } = t;
      s += JSON.stringify(rest) + ";";
    }
    out["aufgaben" + type] = fnv(s);
    let b = "";
    for (const st of ZO.STATIONS[type]) for (let k = 0; k < 40; k++) {
      const t = ZO.makeTask(type, st.level, "B" + k, st.id);
      t.sol.forEach((v, i) => { if (!t.given[i]) t.val[i] = String(v + (i % 2 ? 1 : 10)); });
      const r1 = ZO.checkTask(t);
      const h1 = ZO.applyHint(t), k1 = ZO.hilfeKosten(t);
      const h2 = ZO.applyHint(t), k2 = ZO.hilfeKosten(t);
      t.sol.forEach((v, i) => { if (!t.given[i] && t.st[i] !== "ok") t.val[i] = String(v); });
      const r2 = ZO.checkTask(t);
      b += JSON.stringify([r1, h1, k1, h2, k2, r2, t.st, t.errors, t.hintsUsed, t.errLog, t.revealed, ZO.starsOf(t), t.kiosk?.hilfe]) + ";";
    }
    out["verhalten" + type] = fnv(b);
    let c = "";
    for (const lv of [1, 2, 3] as const) for (const seed of ["K7P2Q", "ABCDE", "T5HQ9", "23456"]) {
      for (const st of ZO.STATIONS[type].filter((x) => x.level === lv)) {
        const code = type + lv + (st.standard ? "" : st.id[1].toUpperCase()) + "-" + seed;
        const sh = ZO.makeSheet(code)!;
        c += sh.code + ":" + sh.tasks.map((t) => t.sol.join(",") + "|" + t.given.map((x) => (x ? 1 : 0)).join("") + JSON.stringify(t.kiosk ?? t.zellen ?? t.diffs ?? null)).join("/") + ";";
      }
    }
    out["blaetter" + type] = fnv(c);
  }
  return out;
}

describe("AK-31.7 Bisheriges bitgleich", () => {
  it("AK-31.7: Aufgaben, Verhalten und Blätter von M, R, H, K, U genau wie auf main 1e04e0f (T-31.7.1)", () => {
    expect(fingerabdruecke(["M", "R", "H", "K", "U"])).toEqual(VORHER_31);
  });
  it("AK-31.7: uhr.test.ts mit VORHER, U_FINGERABDRUCK und U_BLATT_FINGERABDRUCK unverändert (T-31.7.2)", () => {
    const uhrTest = readFileSync(new URL("./uhr.test.ts", import.meta.url), "utf8");
    expect(uhrTest).toContain('const U_FINGERABDRUCK = "4e8cbf11";');
    expect(uhrTest).toContain('const U_BLATT_FINGERABDRUCK = "0674f976";');
    expect(uhrTest).toContain('aufgabenK: "6c93a6e8", verhaltenK: "9797ee97", blaetterK: "a431e95d",');
  });
  it("AK-31.7: checkTask ohne Haken folgefehler: Mauer und Kiosk mit 2 falschen Feldern zählen 2 Fehler (T-31.7.3)", () => {
    for (const ty of ["M", "R", "H", "K", "U"] as const) expect(ZO.LOGIK[ty]?.folgefehler, ty).toBeUndefined();
    const m = ZO.makeTask("M", 2, "ABCDE");
    const bl = ZO.blanksOf(m);
    bl.forEach((i, k) => { m.val[i] = String(k < 2 ? m.sol[i] + 1 : m.sol[i]); });
    ZO.checkTask(m);
    expect(m.errors).toBe(2); expect(Object.keys(m.seen)).toHaveLength(2);
    const k = ZO.makeTask("K", 2, "ABCDE");
    const kb = ZO.blanksOf(k);
    if (kb.length >= 2) {
      kb.forEach((i, j) => { k.val[i] = String(j < 2 ? k.sol[i] + 5 : k.sol[i]); });
      ZO.checkTask(k);
      expect(k.errors).toBe(orange(k).length);
    }
  });
  it("AK-31.7: applyHint ohne zweites Argument wie vorher; Kiosk und Uhr mit Argument gleich wie ohne (T-31.7.4)", () => {
    for (const ty of ["K", "U"] as const) for (const st of ZO.STATIONS[ty]) {
      const a = ZO.makeTask(ty, st.level, "HINTS", st.id), b = ZO.makeTask(ty, st.level, "HINTS", st.id);
      for (let k = 0; k < 3; k++) expect(ZO.applyHint(a, 0)).toEqual(ZO.applyHint(b));
      expect(a.hintsUsed).toBe(b.hintsUsed);
    }
  });
});

describe("AK-31.8 Eingabe", () => {
  it("AK-31.8: Feld höchstens 2 Ziffern, Schild in 3c höchstens 3 (T-31.8.1)", () => {
    const t = bau("3c", Q0, PE);
    for (const d of ["1", "2", "3"]) t.val[1] = ZO.tippeZiffer(t, 1, d);
    expect(t.val[1]).toBe("12");
    for (const d of ["1", "5", "0", "7"]) t.val[0] = ZO.tippeZiffer(t, 0, d);
    expect(t.val[0]).toBe("150");
  });
  it("AK-31.8: keine führende Null (T-31.8.2)", () => {
    const t = bau("2c", Q1, PK);
    t.val[2] = ZO.tippeZiffer(t, 2, "0"); t.val[2] = ZO.tippeZiffer(t, 2, "5");
    expect(t.val[2]).toBe("5");
    expect(ZM.ZAUBER_LOGIK.fuehrendeNull).toBeUndefined();
  });
  it("AK-31.8: Löschen nimmt die letzte Ziffer, leeres Feld bleibt leer (T-31.8.3)", () => {
    expect(ui).toContain('if (t.st[a.i] === "bad") { t.st[a.i] = ""; t.val[a.i] = ""; return; }');
    expect(ui).toMatch(/t\.val\[a\.i\] = t\.val\[a\.i\]\.slice\(0, -1\)/);
  });
  it("AK-31.8: Start: erstes offenes Feld aktiv, in 3c das Schild (T-31.8.4)", () => {
    expect(ZO.blanksOf(bau("2c", Q1, PK))[0]).toBe(2);
    expect(ZO.blanksOf(bau("3c", Q0, PE))[0]).toBe(0);
    expect(ui).toContain("S.tasks = [t]; S.active = null; step(1);");
  });
  it("AK-31.8: Reihenfolge der offenen Felder in 3c: S, F1, F2, F4, F5; nach Prüfen ohne grüne (T-31.8.5)", () => {
    const t = bau("3c", Q0, PE);
    const offen = () => ZO.blanksOf(t).filter((i) => t.st[i] !== "ok");
    expect(offen()).toEqual([0, 1, 2, 4, 5]);
    tippe(t, { 0: 16, 1: 9, 2: 1, 4: 2, 5: 6 });
    ZO.checkTask(t);
    expect(t.st[2]).toBe("ok");
    expect(offen()).toEqual([0, 1, 4, 5]);
  });
  it("AK-31.8: oranges Feld wird beim ersten Tippen ersetzt, grünes nimmt nichts an (T-31.8.6)", () => {
    expect(ui).toContain('if (t.st[a.i] === "bad") { t.st[a.i] = ""; t.val[a.i] = ""; } // falsche Zahl wird ersetzt, nicht erweitert');
    const t = bau("2c", Q1, PK);
    richtigAusser(t, { 8: 7 });
    ZO.checkTask(t);
    const h = ZU.brettHtml(t, 0, {}, { aktiv: 8, hinweis: null });
    expect(h).not.toMatch(/<button[^>]*data-i="2"/);
    expect(h).toMatch(/<button class="cell blank bad active"[^>]*data-i="8"/);
  });
});

describe("AK-31.9 Prüfen und Orange", () => {
  it("AK-31.9: Prüfen erst, wenn alles voll ist; Satz, nichts gefärbt, nichts gezählt (T-31.9.1)", () => {
    const t = bau("2c", Q1, PK);
    tippe(t, { 2: 14, 4: 8, 6: 12 });
    expect(ZO.vorpruefung(t)).toBe("leer");
    expect(ZO.checkTask(t).status).toBe("incomplete");
    expect(orange(t)).toEqual([]); expect(t.errors).toBe(0);
    expect(ZU.ZAUBER_SAETZE.leer).toBe("Fülle erst alle Felder aus, dann prüfe ich.");
    const c = bau("3c", Q0, PE);
    richtigAusser(c, { 0: "" });
    expect(ZO.vorpruefung(c)).toBe("leerSchild");
    expect(ZU.ZAUBER_SAETZE.leerSchild).toBe("Fülle erst das Schild und alle Felder aus, dann prüfe ich.");
  });
  it("AK-31.9: ein Feld falsch: orange, Rest grün, 1 Fehler, aktiv das orange Feld (T-31.9.2)", () => {
    const t = bau("2c", Q1, PK);
    tippe(t, { 2: 14, 4: 8, 6: 12, 8: 7 });
    expect(ZO.checkTask(t).status).toBe("wrong");
    expect(orange(t)).toEqual([8]);
    expect([2, 4, 6].map((i) => t.st[i])).toEqual(["ok", "ok", "ok"]);
    expect(t.errors).toBe(1);
    expect(ZO.fokusNachFehler(t)).toBe(8);
  });
  it("AK-31.9: dieselbe falsche Zahl zählt einmal, eine andere nochmals (T-31.9.3)", () => {
    const t = bau("2c", Q1, PK);
    tippe(t, { 2: 14, 4: 8, 6: 12, 8: 7 });
    ZO.checkTask(t); ZO.checkTask(t);
    expect(t.errors).toBe(1);
    tippe(t, { 8: 5 }); ZO.checkTask(t);
    expect(t.errors).toBe(2);
  });
  it("AK-31.9: alles richtig: gelöst ohne Fehler (T-31.9.4)", () => {
    const t = bau("2c", Q1, PK);
    richtigAusser(t, {});
    expect(ZO.checkTask(t).status).toBe("ok");
    expect(t.solved).toBe(true); expect(t.errors).toBe(0);
  });
});

describe("AK-31.10 Folgefehler", () => {
  const t1 = () => { const t = bau("2c", Q1, PK); tippe(t, { 2: 14, 4: 5, 6: 15, 8: 6 }); ZO.checkTask(t); return t; };
  const t4 = () => { const t = bau("2d", Q0, PE); tippe(t, { 5: 4, 4: 4, 2: 2, 1: 7 }); ZO.checkTask(t); return t; };
  const t6 = () => { const t = bau("3c", Q0, PE); tippe(t, { 0: 16, 5: 6, 4: 3, 2: 1, 1: 9 }); ZO.checkTask(t); return t; };
  it("AK-31.10: zwei Felder erklären sich: Ursache F4 (prüfbar), F6 Folgefehler, 1 Fehler, Satz mit beiden Zahlen (T-31.10.1)", () => {
    const t = t1();
    expect(orange(t)).toEqual([4, 6]);
    expect(t.st[2]).toBe("ok"); expect(t.st[8]).toBe("ok");
    expect(ZM.folgefehler(t)).toEqual([6]);
    expect(t.errors).toBe(1);
    expect(ZO.fokusNachFehler(t)).toBe(4);
    expect(ZO.befund(t)).toBe("folge");
    expect(satzNach(t)).toBe(FAST + " Die 15 passt zu deiner 5. Prüf zuerst die 5.");
  });
  it("AK-31.10: Folgefehler bleibt nach Korrektur der Ursache: jetzt Ursache, aber derselbe Wert zählt nicht nochmals (T-31.10.2)", () => {
    const t = t1();
    tippe(t, { 4: 8 }); ZO.checkTask(t);
    expect(t.st[4]).toBe("ok"); expect(orange(t)).toEqual([6]);
    expect(t.errors).toBe(1);
    expect(ZO.fokusNachFehler(t)).toBe(6);
    expect(satzNach(t)).toBe(FAST + " Zähl die Linie zusammen. Gibt sie 30?");
  });
  it("AK-31.10: gleiche Zahl zweimal: allgemeiner Satz, 1 Fehler, Fokus F4 (T-31.10.3)", () => {
    const t = bau("2c", Q1, PK);
    richtigAusser(t, { 4: 10, 6: 10 }); ZO.checkTask(t);
    expect(orange(t)).toEqual([4, 6]);
    expect(t.errors).toBe(1);
    expect(ZO.fokusNachFehler(t)).toBe(4);
    expect(ZO.befund(t)).toBe("folgeAllgemein");
    expect(satzNach(t)).toBe(FAST + " Zwei orange Zahlen passen zusammen. Prüf zuerst das Feld mit dem dicken Rand.");
  });
  it("AK-31.10: Kette: nur F5 ist prüfbar und wird Ursache, 1 Fehler, allgemeiner Satz (T-31.10.4)", () => {
    const t = t4();
    expect(orange(t)).toEqual([1, 2, 4, 5]);
    const a = ZM.folgeAnalyse(t);
    expect(a.ursachen).toEqual([5]); expect(a.folge).toEqual([1, 2, 4]);
    expect(t.errors).toBe(1);
    expect(ZO.fokusNachFehler(t)).toBe(5);
    expect(ZO.befund(t)).toBe("folgeAllgemein");
  });
  it("AK-31.10: Folgefehler und unabhängiger Fehler: Ursachen F4 und F8, 2 Fehler, Fokus und Satz bei F4 (T-31.10.5)", () => {
    const t = bau("2c", Q1, PK);
    tippe(t, { 2: 14, 4: 5, 6: 15, 8: 7 }); ZO.checkTask(t);
    const a = ZM.folgeAnalyse(t);
    expect(a.ursachen).toEqual([4, 8]); expect(a.folge).toEqual([6]);
    expect(t.errors).toBe(2);
    expect(ZO.fokusNachFehler(t)).toBe(4);
    expect(satzNach(t)).toBe(FAST + " Die 15 passt zu deiner 5. Prüf zuerst die 5.");
  });
  it("AK-31.10: 3c, Schild falsch: Ursache S, F1 und F5 Folgefehler, 1 Fehler, Fokus S, Satz zum Schild (T-31.10.6)", () => {
    const t = t6();
    expect(orange(t)).toEqual([0, 1, 5]);
    expect(t.st[2]).toBe("ok"); expect(t.st[4]).toBe("ok");
    expect(ZM.folgeAnalyse(t).ursachen).toEqual([0]);
    expect(t.errors).toBe(1);
    expect(ZO.fokusNachFehler(t)).toBe(0);
    expect(satzNach(t)).toBe(FAST + " Prüf zuerst das Schild: Zähl die volle Linie zusammen.");
  });
  it("AK-31.10: danach S = 15: F1 und F5 werden Ursache, ihre Werte sind schon gesehen, zusammen 1 Fehler, 2 Sterne (T-31.10.7)", () => {
    const t = t6();
    tippe(t, { 0: 15 }); ZO.checkTask(t);
    expect(t.st[0]).toBe("ok");
    expect(ZM.folgeAnalyse(t).ursachen).toEqual([1, 5]);
    expect(t.errors).toBe(1);
    expect(ZO.starsOf(t)).toBe(2);
    expect(ZO.fokusNachFehler(t)).toBe(1);
    expect(satzNach(t)).toBe(FAST + " Nur 1 daneben. Rechne nochmals nach.");
  });
  it("AK-31.10: jedes orange Feld setzt seen, ein Folgefehler zählt nicht in errors und errLog (T-31.10.8)", () => {
    const t = t1();
    expect(t.seen).toEqual({ "4:5": 1, "6:15": 1 });
    expect(t.errLog).toEqual(["andere"]);
    const r = ZO.checkTask(t1());
    void r;
    const x = bau("2c", Q1, PK); tippe(x, { 2: 14, 4: 5, 6: 15, 8: 6 });
    expect(ZO.checkTask(x).errs).toEqual([ZO.classifyError(5, 8)]);
  });
  it("AK-31.10: S ist nie Folgefehler (T-31.10.9)", () => {
    // S = 16, F1 = 9 passt mit 16 in Reihe 1; trotzdem ist S Ursache
    const t = t6();
    expect(ZM.folgefehler(t)).not.toContain(0);
    for (let k = 0; k < 2000; k++) {
      const r = ZO.rngFrom("s" + k);
      const x = bau("3c", k % 2 ? Q0 : Q1, k % 4 < 2 ? PE : PK);
      for (const i of ZO.blanksOf(x)) x.val[i] = String(r() < 0.5 ? x.sol[i] : x.sol[i] + Math.floor(r() * 5) - 2 || x.sol[i] + 3);
      ZO.checkTask(x);
      expect(ZM.folgefehler(x)).not.toContain(0);
    }
  });
  it("AK-31.10: Blatt prüfen mit den Eingaben aus T-31.10.1: gleiche Färbung, kein Absturz (T-31.10.10)", () => {
    const sh = ZO.makeSheet("Z2-K7P2Q")!;
    const t = sh.tasks[0];
    Object.assign(t, bau("2c", Q1, PK));
    tippe(t, { 2: 14, 4: 5, 6: 15, 8: 6 });
    expect(ZO.checkTask(t).status).toBe("wrong");
    expect(orange(t)).toEqual([4, 6]);
    expect(ui).not.toMatch(/screen === "check"[^\n]*data-act="hint"/);
  });
  it("AK-31.10: Kette weiter: F5 = 5, dann ist F1 Ursache, Satz «Die 2 passt zu deiner 7.», Fehler bleibt 1 (T-31.10.11)", () => {
    const t = t4();
    tippe(t, { 5: 5 }); ZO.checkTask(t);
    expect(t.st[5]).toBe("ok"); expect(orange(t)).toEqual([1, 2, 4]);
    expect(ZM.folgeAnalyse(t).ursachen).toEqual([1]);
    expect(t.errors).toBe(1);
    expect(ZO.fokusNachFehler(t)).toBe(1);
    expect(satzNach(t)).toBe(FAST + " Die 2 passt zu deiner 7. Prüf zuerst die 7.");
    tippe(t, { 1: 8, 2: 1, 4: 3 }); expect(ZO.checkTask(t).status).toBe("ok");
    expect(t.errors).toBe(1);
  });
  it("AK-31.10: ein anderer falscher Wert im früheren Folgefehler zählt (T-31.10.12)", () => {
    const t = t1();
    tippe(t, { 4: 8 }); ZO.checkTask(t);
    tippe(t, { 6: 13 }); ZO.checkTask(t);
    expect(orange(t)).toEqual([6]);
    expect(t.errors).toBe(2);
    expect(satzNach(t)).toBe(FAST + " Nur 1 daneben. Rechne nochmals nach.");
  });
  it("AK-31.10: Schnittstelle: Haken folgefehler und fokusNachFehler; ohne Haken der bisherige Durchgang (T-31.10.13)", () => {
    expect(typeof ZO.LOGIK.Z!.folgefehler).toBe("function");
    expect(typeof ZO.LOGIK.Z!.fokusNachFehler).toBe("function");
    expect(ZO.fokusNachFehler(t4())).toBe(5);
    const t5 = bau("2c", Q1, PK); tippe(t5, { 2: 14, 4: 5, 6: 15, 8: 7 }); ZO.checkTask(t5);
    expect(ZO.fokusNachFehler(t5)).toBe(4);
    expect(ZO.fokusNachFehler(t6())).toBe(0);
    const k = ZO.makeTask("K", 2, "ABCDE");
    expect(ZO.fokusNachFehler(k)).toBeNull();
  });
  it("AK-31.10: Massenprobe: mindestens 1 Fehler, nie mehr neue Fehler als orange Felder, oranges S immer Ursache, Fokus = erste Ursache (T-31.10.14)", () => {
    const faelle: [number[], number[]][] = [[Q0, PK], [Q0, PE], [Q1, PK], [Q1, PE]];
    for (const [q, p] of faelle) {
      const r = ZO.rngFrom("masse" + q[0] + p.join(""));
      for (let k = 0; k < 20000; k++) {
        const t = bau(k % 2 ? "3c" : "2d", q, p);
        const zufall = (i: number) => String(r() < 0.45 ? t.sol[i] : Math.max(1, t.sol[i] + Math.floor(r() * 9) - 4));
        for (const i of ZO.blanksOf(t)) t.val[i] = zufall(i);
        for (let runde = 0; runde < 2; runde++) {
          const vorher = t.errors;
          const res = ZO.checkTask(t);
          const o = orange(t);
          if (runde === 0 && o.length) expect(t.errors - vorher).toBeGreaterThanOrEqual(1);
          expect(t.errors - vorher).toBeLessThanOrEqual(o.length);
          if (res.status !== "wrong") break;
          const a = ZM.folgeAnalyse(t);
          if (t.st[0] === "bad") expect(a.ursachen).toContain(0);
          expect(ZO.fokusNachFehler(t)).toBe(a.ursachen[0]);
          for (const i of o) t.val[i] = zufall(i);
        }
      }
    }
  }, 30000);
});

describe("AK-31.11 Sätze nach «falsch»", () => {
  const q0 = (e: Record<number, number>) => { const t = bau("2a", Q0, P2); richtigAusser(t, e); ZO.checkTask(t); return t; };
  it("AK-31.11: Summe statt Lücke (T-31.11.1)", () => {
    expect(satzNach(q0({ 2: 14 }))).toBe(FAST + " Das ist die Summe. Gesucht ist die Zahl, die noch fehlt bis 15.");
    expect(satzNach(q0({ 2: 15 }))).toBe(FAST + " Das ist die Summe. Gesucht ist die Zahl, die noch fehlt bis 15.");
  });
  it("AK-31.11: Zehner (T-31.11.2)", () => {
    const t = bau("2c", Q1, PK); richtigAusser(t, { 2: 4 }); ZO.checkTask(t);
    expect(ZO.befund(t)).toBe("zehner");
    expect(satzNach(t)).toBe(FAST + " Schau die Zehner nochmals an.");
  });
  it("AK-31.11: knapp (T-31.11.3)", () => {
    expect(satzNach(q0({ 2: 2 }))).toBe(FAST + " Nur 1 daneben. Rechne nochmals nach.");
  });
  it("AK-31.11: Dreher in 3b: 61 statt 16 (T-31.11.4)", () => {
    const t = aufgaben("3b").find((x) => luecken(x).some((i) => x.sol[i] === 16))!;
    const i = luecken(t).find((j) => t.sol[j] === 16)!;
    const x = task("3b", t.seed);
    richtigAusser(x, { [i]: 61 }); ZO.checkTask(x);
    expect(ZO.befund(x)).toBe("dreher");
    expect(satzNach(x)).toBe(FAST + " Sind 2 Ziffern vertauscht?");
  });
  it("AK-31.11: sonst: Zähl die Linie zusammen (T-31.11.5)", () => {
    expect(satzNach(q0({ 2: 4 }))).toBe(FAST + " Zähl die Linie zusammen. Gibt sie 15?");
  });
  it("AK-31.11: Vorrang: Schild vor allem, Folgefehler vor Summe (T-31.11.6)", () => {
    // Folgefehler vor Summe: F4 = 5 und F6 = 15 in Q1; F6 wäre sonst nicht «Summe», darum Probe am Schild
    const t = bau("3c", Q0, PE); tippe(t, { 0: 16, 5: 6, 4: 3, 2: 1, 1: 9 }); ZO.checkTask(t);
    expect(ZO.befund(t)).toBe("schild");
    // F4 = 22 (= 9 + 13, Summe der Spalte 1) und F6 = 0 erklären sich in Reihe 2: Folgefehler-Satz statt Summe
    const s = bau("2c", Q1, PK); tippe(s, { 2: 14, 4: 22, 6: 18, 8: 6 }); ZO.checkTask(s);
    expect(orange(s)).toEqual([4, 6]);
    expect(22 + 10 + 18).not.toBe(30);
    const f = bau("2c", Q1, PK); tippe(f, { 2: 14, 4: 30, 6: 12, 8: 6 }); ZO.checkTask(f);
    expect(ZO.befund(f)).toBe("summe");
    const g = bau("2c", Q1, PK); tippe(g, { 2: 14, 4: 1, 6: 19, 8: 6 }); ZO.checkTask(g);
    expect(ZO.befund(g)).toBe("folge");
  });
  it("AK-31.11: Sätze beginnen mit «Fast! Die orangen Felder stimmen noch nicht.», Zahlen aus der Aufgabe (T-31.11.7)", () => {
    for (const k of ["schild", "folgeAllgemein", "zehner", "dreher"]) expect(ZU.ZAUBER_SAETZE[k].startsWith(FAST), k).toBe(true);
    const t = bau("2c", Q1, PK); richtigAusser(t, { 2: 3 }); ZO.checkTask(t);
    expect(satzNach(t)).toBe(FAST + " Zähl die Linie zusammen. Gibt sie 30?");
    expect(ZU.satz(t, "summe")).toContain("bis 30.");
  });
  it("AK-31.11: Fehlerarten im Speicher bleiben die vier bekannten (T-31.11.8)", () => {
    expect(Object.keys(Store.emptyStats().errors)).toEqual(["zehner", "knapp", "dreher", "andere", "doppelt"]); // Ticket 36: Fehlerart «doppelt» dazu
    const t = q0({ 2: 14 });
    expect(t.errLog).toEqual([ZO.classifyError(14, 1)]);
    for (let a = 1; a < 120; a++) for (let s = 1; s < 120; s++) expect(ZM.fehlerEinteilung(a, s)).toBe(ZO.classifyError(a, s));
  });
  it("AK-31.11: gegebene Zahlen zählen nicht als zweites Feld: zwei Ursachen, Satz zur Fehlerart von F2 (T-31.11.9)", () => {
    const t = bau("2a", Q0, P2); tippe(t, { 2: 4, 8: 7 }); ZO.checkTask(t);
    expect(ZM.folgeAnalyse(t).ursachen).toEqual([2, 8]);
    expect(t.errors).toBe(2);
    expect(ZO.fokusNachFehler(t)).toBe(2);
    expect(ZO.befund(t)).toBe("sonst");
    expect(satzNach(t)).toBe(FAST + " Zähl die Linie zusammen. Gibt sie 15?");
  });
});

describe("AK-31.12 Hilfen", () => {
  const karte = (t: ZO.Task) => { const k = ZM.karteTeile(t)!; return [...k.zahlen, k.summe].map((v) => (v == null ? "?" : v)).reduce((s, v, i) => s + (i === 0 ? "" : i === 3 ? " = " : " + ") + v, ""); };
  it("AK-31.12: Stufe 1: Linie durch das gewählte Feld, Lücke aktiv, gratis (T-31.12.1)", () => {
    const t = bau("2a", Q0, P2);
    expect(ZO.applyHint(t, 2)).toEqual({ cell: 2, text: "Schau hier: Da fehlt nur 1 Zahl." });
    expect(t.zauber!.hilfe.linie).toBe(0); expect(t.hintsUsed).toBe(0);
    const u = bau("2a", Q0, P2);
    expect(ZO.applyHint(u, 8).cell).toBe(8);
    expect(u.zauber!.hilfe.linie).toBe(2);
  });
  it("AK-31.12: Stufe 2: Rechenkarte «8 + ? + 6 = 15» (T-31.12.2)", () => {
    const t = bau("2a", Q0, P2);
    ZO.applyHint(t, 2);
    expect(ZO.applyHint(t, 2)).toEqual({ cell: 2, text: "8 und 6 sind schon da. Wie viel fehlt bis 15?" });
    expect(karte(t)).toBe("8 + ? + 6 = 15");
    const u = bau("2a", Q0, P2);
    ZO.applyHint(u, 8); ZO.applyHint(u, 8);
    expect(karte(u)).toBe("4 + ? + 2 = 15");
  });
  it("AK-31.12: keine Linie durch das gewählte Feld: ↙ mit F5, «Hier geht es noch nicht.» (T-31.12.3)", () => {
    const t = bau("2d", Q0, PE);
    expect(ZO.applyHint(t, 1)).toEqual({ cell: 5, text: "Hier geht es noch nicht. Fang da an: Da fehlt nur 1 Zahl." });
    expect(t.zauber!.hilfe.linie).toBe(7);
    ZO.applyHint(t, 1);
    expect(karte(t)).toBe("6 + ? + 4 = 15");
  });
  it("AK-31.12: getippte, nicht geprüfte Zahlen zählen nicht; nach Prüfen Reihe 2 (T-31.12.4)", () => {
    const t = bau("2d", Q0, PE);
    tippe(t, { 5: 5 });
    expect(ZO.applyHint(t, 4).cell).toBe(5);
    expect(t.zauber!.hilfe.linie).toBe(7);
    t.st[5] = "ok"; t.hintStage = 0; // wie nach dem Prüfen (ui.ts setzt hintStage zurück)
    expect(ZO.applyHint(t, 4)).toEqual({ cell: 4, text: "Schau hier: Da fehlt nur 1 Zahl." });
    expect(t.zauber!.hilfe.linie).toBe(1);
    ZO.applyHint(t, 4);
    expect(karte(t)).toBe("? + 5 + 7 = 15");
  });
  it("AK-31.12: 3c mit leerem Schild: erste volle Linie, Schild aktiv, Karte «4 + 9 + 2 = ?» (T-31.12.5)", () => {
    const t = bau("3c", Q0, PE);
    expect(ZO.applyHint(t, 0)).toEqual({ cell: 0, text: "Diese Linie ist voll. Zähl sie zusammen." });
    expect(t.zauber!.hilfe).toMatchObject({ linie: 2, ziel: 0 });
    expect(ZO.applyHint(t, 0)).toEqual({ cell: 0, text: "4 + 9 + 2. Wie viel gibt das zusammen?" });
    expect(karte(t)).toBe("4 + 9 + 2 = ?");
  });
  it("AK-31.12: Stufe 3 deckt das erste nicht grüne Feld auf, in 3c das Schild (T-31.12.6)", () => {
    const t = bau("2c", Q1, PK);
    ZO.applyHint(t, 2); ZO.applyHint(t, 2);
    expect(ZO.applyHint(t, 2)).toEqual({ cell: 2, text: "Ich habe dir ein Feld verraten. Jetzt du!" });
    expect(t.st[2]).toBe("ok"); expect(t.val[2]).toBe("14"); expect(t.revealed).toEqual([2]); expect(t.hintsUsed).toBe(1);
    const c = bau("3c", Q0, PE);
    ZO.applyHint(c, 0); ZO.applyHint(c, 0);
    expect(ZO.applyHint(c, 0).cell).toBe(0);
    expect(c.st[0]).toBe("ok"); expect(c.val[0]).toBe("15");
  });
  it("AK-31.12: Linie und Karte verschwinden, wenn die Lücke grün ist; nach Prüfen wieder Stufe 1 (T-31.12.7)", () => {
    const t = bau("2a", Q0, P2);
    ZO.applyHint(t, 2); ZO.applyHint(t, 2);
    expect(ZM.linieSichtbar(t)).toBe(true); expect(ZM.karteSichtbar(t)).toBe(true);
    t.st[2] = "ok"; t.val[2] = "1";
    expect(ZM.linieSichtbar(t)).toBe(false); expect(ZM.karteSichtbar(t)).toBe(false);
    expect(ZU.brettHtml(t, 0, {}, { aktiv: 8, hinweis: null })).not.toContain("zq-linie");
    expect(ui).toContain("recordErrors(r.errs);\n    t.hintStage = 0; S.hintCell = null;");
  });
  it("AK-31.12: «Aufdecken» schliesst Linie und Rechenkarte, auch wenn es ein anderes Feld aufdeckt; bezahlte Karte bleibt bezahlt (Nachbesserung)", () => {
    const t = bau("3b", Q1, PK);
    ZO.applyHint(t, 8); ZO.applyHint(t, 8);
    expect(t.zauber!.hilfe).toMatchObject({ linie: 2, ziel: 8, karte: true, karteBezahlt: true });
    expect(ZM.karteSichtbar(t)).toBe(true);
    expect(ZO.applyHint(t, 8)).toEqual({ cell: 2, text: "Ich habe dir ein Feld verraten. Jetzt du!" });
    expect(ZM.karteSichtbar(t)).toBe(false); expect(ZM.linieSichtbar(t)).toBe(false);
    expect(t.zauber!.hilfe).toMatchObject({ linie: null, ziel: null, karte: false, karteBezahlt: true });
    const h = ZU.brettHtml(t, 0, {}, { aktiv: null, hinweis: null });
    expect(h).not.toContain("rechnung"); expect(h).not.toContain("zq-linie");
    // nächste Hilfe beginnt wieder bei Stufe 1, die Karte kostet nicht noch einmal
    ZO.applyHint(t, 8); expect(ZM.linieSichtbar(t)).toBe(true);
    expect(ZO.hilfeKosten(t)).toBe(0);
    // andere Spiele haben keinen Haken: Aufdecken wie bisher
    for (const ty of ["M", "R", "H", "K", "U"] as const) expect(ZO.LOGIK[ty]?.aufgedeckt, ty).toBeUndefined();
  });
  it("AK-31.12: nie Hilfe zu einem grünen Feld; passt die Linie nicht mehr, wird sie neu gewählt (T-31.12.8)", () => {
    for (const s of ST) for (const t of aufgaben(s.id).slice(0, 200)) {
      for (let runde = 0; runde < 12 && !t.solved; runde++) {
        const offen = ZO.blanksOf(t).filter((i) => t.st[i] !== "ok");
        const r = ZO.applyHint(t, offen[runde % offen.length] ?? null);
        if (r.cell != null && t.hintStage !== 0) expect(t.st[r.cell], s.id).not.toBe("ok");
        if (ZM.linieSichtbar(t)) { const z = t.zauber!.hilfe.ziel!; expect(t.st[z]).not.toBe("ok"); }
        if (!ZO.blanksOf(t).some((i) => t.st[i] !== "ok")) break;
      }
    }
    // Linie aus Stufe 1 passt nicht mehr (Lücke inzwischen grün): Stufe 2 wählt neu
    const t = bau("2a", Q0, P2);
    ZO.applyHint(t, 2);
    t.st[2] = "ok"; t.val[2] = "1";
    expect(ZO.applyHint(t, 2).cell).toBe(8);
    expect(t.zauber!.hilfe.linie).toBe(2);
  });
});

describe("AK-31.13 Kosten und Sterne", () => {
  it("AK-31.13: Klasse 2: Stufe 1 und 2 gratis, Stufe 3 1 Hilfepunkt (T-31.13.1)", () => {
    const t = bau("2c", Q1, PK);
    expect(ZO.hilfeKosten(t)).toBe(0); ZO.applyHint(t, 2); expect(t.hintsUsed).toBe(0);
    expect(ZO.hilfeKosten(t)).toBe(0); ZO.applyHint(t, 2); expect(t.hintsUsed).toBe(0);
    expect(ZO.hilfeKosten(t)).toBe(1); ZO.applyHint(t, 2); expect(t.hintsUsed).toBe(1);
  });
  it("AK-31.13: Klasse 3: Karte 1 Hilfepunkt einmal je Aufgabe, Aufdecken 1; neue Aufgabe neu (T-31.13.2)", () => {
    const t = bau("3b", Q1, PK);
    ZO.applyHint(t, 2); expect(t.hintsUsed).toBe(0);
    expect(ZO.hilfeKosten(t)).toBe(1);
    ZO.applyHint(t, 2); expect(t.hintsUsed).toBe(1);
    t.hintStage = 0; // wie nach dem Prüfen
    ZO.applyHint(t, 2); ZO.applyHint(t, 2); expect(t.hintsUsed).toBe(1);
    ZO.applyHint(t, 2); expect(t.hintsUsed).toBe(2);
    expect(bau("3b", Q1, PK).zauber!.hilfe.karteBezahlt).toBe(false);
    expect(task("3b", "ABCDE").zauber!.hilfe.karteBezahlt).toBe(false);
  });
  it("AK-31.13: Karte schon bezahlt: Schild vor Stufe 2 «gratis», vor Aufdecken immer 1 (T-31.13.3)", () => {
    const t = bau("3b", Q1, PK);
    ZO.applyHint(t, 2); ZO.applyHint(t, 2);
    t.hintStage = 0; ZO.applyHint(t, 2);
    expect(ZO.hilfeKosten(t)).toBe(0);
    ZO.applyHint(t, 2);
    expect(ZO.hilfeKosten(t)).toBe(1);
  });
  it("AK-31.13: Sterne aus Fehlern und Hilfepunkten (T-31.13.4)", () => {
    const a = bau("2c", Q1, PK); richtigAusser(a, {}); ZO.checkTask(a); expect(ZO.starsOf(a)).toBe(3);
    const b = bau("3b", Q1, PK); ZO.applyHint(b, 2); ZO.applyHint(b, 2); richtigAusser(b, { 4: 7 }); ZO.checkTask(b); expect(ZO.starsOf(b)).toBe(2);
    const c = bau("2c", Q1, PK); tippe(c, { 2: 14, 4: 5, 6: 15, 8: 6 }); ZO.checkTask(c); expect(ZO.starsOf(c)).toBe(2);
    const d = bau("2c", Q1, PK); richtigAusser(d, { 2: 1, 4: 1, 6: 1, 8: 1 }); ZO.checkTask(d); expect(d.errors).toBeGreaterThanOrEqual(3); expect(ZO.starsOf(d)).toBe(1);
  });
});

describe("AK-31.14 3c Schild als Eingabe", () => {
  it("AK-31.14: im Schild ein Knopf .cell mit data-i=\"0\" nur in 3c (T-31.14.1)", () => {
    const h = ZU.brettHtml(bau("3c", Q0, PE), 0, {}, { aktiv: 0, hinweis: null });
    const schild = h.slice(h.indexOf('<div class="schild'), h.indexOf('<div class="zq-feldrand'));
    expect(schild).toMatch(/<button class="cell blank active" data-act="cell" data-t="0" data-i="0" aria-label="Zaubersumme" data-lage-x="rahmen">/);
    for (const id of ["2a", "2b", "2c", "2d", "3a", "3b"]) {
      const x = ZU.brettHtml(task(id, "ABCDE"), 0, {}, { aktiv: null, hinweis: null });
      expect(x, id).not.toContain('data-i="0"');
      expect(x).toContain('role="img" aria-label="Zaubersumme ');
    }
  });
  it("AK-31.14: Schild nimmt 3 Ziffern, wird grün oder orange (T-31.14.2)", () => {
    const t = bau("3c", Q0, PE); richtigAusser(t, { 0: 16 }); ZO.checkTask(t);
    expect(t.st[0]).toBe("bad");
    expect(ZU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null })).toContain('<button class="cell blank bad active" data-act="cell" data-t="0" data-i="0"');
    tippe(t, { 0: 15 }); ZO.checkTask(t);
    expect(t.st[0]).toBe("ok");
    expect(ZU.brettHtml(t, 0, {}, { aktiv: null, hinweis: null })).toContain('role="img" aria-label="Zaubersumme: 15"');
    expect(ZO.maxStellen(t, 0)).toBe(3); expect(ZO.maxStellen(t, 1)).toBe(2);
  });
  it("AK-31.14: Vorprüfung «leerSchild», wenn nur S leer ist; Schlüssel beginnen mit «leer» (T-31.14.3)", () => {
    const t = bau("3c", Q0, PE); richtigAusser(t, { 0: "" });
    expect(ZO.vorpruefung(t)).toBe("leerSchild");
    expect(ui).toContain('const vp = ZO.vorpruefung(t);');
  });
});

describe("AK-31.15 Nach dem Lösen", () => {
  const geloest = () => { const t = bau("2c", ZM.quadrat(9, 1, 3), PK); richtigAusser(t, {}); ZO.checkTask(t); return t; };
  it("AK-31.15: Wartezeit 4800 ms, bei weniger Bewegung 1500 ms; andere Spiele ohne Wartezeit (T-31.15.1)", () => {
    const t = geloest();
    expect(ZU.nachLoesenMs(t, false)).toBe(4800);
    expect(ZU.nachLoesenMs(t, true)).toBe(1500);
    for (const ty of ["K", "U"]) expect(ANSICHT[ty]!.nachLoesenMs).toBeUndefined();
    expect(ui).toContain("const ms = a && a.nachLoesenMs ? a.nachLoesenMs(t, wenigerBewegung()) : 0;");
  });
  it("AK-31.15: gelöst: 8 Summen in der Reihenfolge der Linien, Diagonalen gestrichelt; vorher keine (T-31.15.2)", () => {
    const t = geloest();
    const h = ZU.brettHtml(t, 0, {}, { aktiv: null, hinweis: null, leuchten: true });
    const s = [...h.matchAll(/<div class="zq-summe( diag)?" style="[^"]*--k:(\d)"><b>(\d+)<\/b><\/div>/g)];
    expect(s.map((m) => +m[2])).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(s.every((m) => +m[3] === 27)).toBe(true);
    expect(s.map((m) => !!m[1])).toEqual([false, false, false, false, false, false, true, true]);
    expect((h.match(/zq-linie [zsd] fertig/g) || []).length).toBe(8);
    expect(h).toContain('class="zq-feldrand leuchtet"');
    // Endstand ohne Leuchten: Summen ja, Bänder nein
    const e = ZU.brettHtml(t, 0, {}, { aktiv: null, hinweis: null });
    expect((e.match(/zq-summe/g) || []).length).toBe(8); expect(e).not.toContain("fertig");
    const offen = bau("2c", Q1, PK);
    expect(ZU.brettHtml(offen, 0, {}, { aktiv: 2, hinweis: null })).not.toContain("zq-summe");
    expect(css).toContain("animation-delay:calc(var(--k) * var(--zq-takt))");
    expect(css).toContain(".zq-summe.diag b{border-style:dashed}");
  });
  it("AK-31.15: Satz nach dem Lösen und Fensterzeile mit der Summe (T-31.15.3)", () => {
    const t = geloest();
    expect(ZU.geloestSatz(t)).toBe("Alle 8 Linien geben 27. Du hast gezaubert!");
    expect(ZU.fensterZeile(t)).toBe("Zaubersumme: <b>27</b>");
    expect(ANSICHT.K!.geloestSatz).toBeUndefined();
    expect(ui).toContain("S.msg = (a && a.geloestSatz && a.geloestSatz(t)) || OKMSG[stars - 1] || OKMSG[0];");
  });
  it("AK-31.15: gespeichert vor dem Leuchten; Zeitgeber bei go, continue, newTask und Blatt prüfen gelöscht (T-31.15.4)", () => {
    const d = ui.slice(ui.indexOf("  function doCheck() {"), ui.indexOf("  function doHint() {"));
    expect(d.indexOf("save(); // gespeichert wird vor dem Leuchten")).toBeGreaterThan(d.indexOf("S.stats.solved[type]++"));
    expect(d.indexOf("S.leuchten = { overlay: S.overlay }")).toBeGreaterThan(d.indexOf("save(); // gespeichert wird vor dem Leuchten"));
    expect(d).toContain('if (S.screen === "play") { S.overlay = o; render(); }');
    expect(ui).toContain('case "go": leuchtenStopp();');
    expect(ui).toContain('case "continue":\n        leuchtenStopp();');
    expect(ui.slice(ui.indexOf("function newTask("), ui.indexOf("function newTask(") + 600)).toContain("leuchtenStopp();");
    expect(ui.slice(ui.indexOf("function openCheck("), ui.indexOf("function openCheck(") + 300)).toContain("leuchtenStopp();");
    expect(ui).toContain('const LEUCHTEN_GESPERRT = ["key", "back", "next", "prev", "cell", "hint", "check"');
    expect(ui).toContain("if (S.leuchten && LEUCHTEN_GESPERRT.includes(a)) { leuchtenEnde(); return; }");
  });
  it("AK-31.15: Tippen auf «Hilfe», «Prüfen» oder den Ziffernblock während dem Leuchten zeigt sofort das Fenster und löst sonst nichts aus (Entscheid 9.12.)", () => {
    const f = ui.slice(ui.indexOf("  function act(a, d) {"), ui.indexOf("    switch (a) {", ui.indexOf("  function act(a, d) {")));
    expect(f).toContain("if (S.leuchten && LEUCHTEN_GESPERRT.includes(a)) { leuchtenEnde(); return; }");
    // Knöpfe «Hilfe» und «Prüfen» und alle Tasten des Ziffernblocks stehen in der Liste
    const liste = JSON.parse(ui.slice(ui.indexOf("const LEUCHTEN_GESPERRT = ") + 26, ui.indexOf("];", ui.indexOf("const LEUCHTEN_GESPERRT = ")) + 1));
    for (const a of ["hint", "check", "key", "back", "prev", "next"]) expect(liste).toContain(a);
    // leuchtenEnde zeigt das Fenster genau einmal und zeichnet selbst
    const e = ui.slice(ui.indexOf("  function leuchtenEnde() {"), ui.indexOf("  function leuchtenStopp()"));
    expect(e).toContain("if (!S.leuchten) return;");
    expect(e).toContain('if (S.screen === "play") { S.overlay = o; render(); }');
  });
});

describe("AK-31.16 Tastatur und ↑/↓ (AK-24.1)", () => {
  // Lage wie im UX-Design: Feldkante 104, Lücke 12, Schild mittig über F2
  const W = 104, G = 12;
  function lagen(t: ZO.Task): FeldLage<number>[] {
    const out: FeldLage<number>[] = [];
    for (const i of ZO.blanksOf(t)) {
      if (t.st[i] === "ok") continue;
      if (i === 0) out.push({ key: 0, x: (W + G) * 1, y: -100, h: 83 });
      else out.push({ key: i, x: ((i - 1) % 3) * (W + G), y: Math.floor((i - 1) / 3) * (W + G), h: W });
    }
    return out;
  }
  const geh = (t: ZO.Task, von: number, r: "auf" | "ab") => { const l = lagen(t); return feldSenkrecht(l, l.find((f) => f.key === von)!, r)?.key ?? von; };
  it("AK-31.16: 3c: ↑ aus Reihe 1 erreicht das Schild (T-31.16.1)", () => {
    const t = bau("3c", Q0, PE);
    expect(geh(t, 1, "auf")).toBe(0); expect(geh(t, 2, "auf")).toBe(0);
  });
  it("AK-31.16: 3c: ↓ aus dem Schild zur Mitte der nächsten Reihe (T-31.16.2)", () => {
    expect(geh(bau("3c", Q0, PE), 0, "ab")).toBe(2);
  });
  it("AK-31.16: ↓ aus dem Schild: F1 und F3 offen ergibt F1, F2 und F3 offen ergibt F2 (T-31.16.2, T-31.16.5)", () => {
    const a = bau("3c", Q0, [1, 3, 5]);
    expect(geh(a, 0, "ab")).toBe(1);
    const b = bau("3c", Q0, [2, 3, 5]);
    expect(geh(b, 0, "ab")).toBe(2);
  });
  it("AK-31.16: Das Schild zählt für ↑/↓ in der Mitte der Bühne, nicht an der Lage seines Eingabefelds (Nachbesserung)", () => {
    const h = ZU.brettHtml(bau("3c", Q0, PE), 0, {}, { aktiv: 0, hinweis: null });
    expect(h).toContain('<div class="zq-buehne" data-lage-rahmen>');
    expect(h).toContain('aria-label="Zaubersumme" data-lage-x="rahmen"');
    expect((h.match(/data-lage-x=/g) || []).length).toBe(1);
    const f = ui.slice(ui.indexOf("function pfeilSenkrecht(richtung)"), ui.indexOf("function feldZeigen()"));
    expect(f).toContain('const rahmen = el.dataset.lageX === "rahmen" && el.closest("[data-lage-rahmen]");');
    expect(f).toContain("x: mitteX(el, r)");
    // Ohne das Merkmal bleibt die Mitte des Felds selbst (alle anderen Spiele, Felder des Quadrats)
    expect(f).toContain("const b = rahmen ? rahmen.getBoundingClientRect() : r;");
  });
  it("AK-31.16: Reihen ohne offenes Feld werden übersprungen (T-31.16.3)", () => {
    const t = bau("2a", Q0, P2);
    expect(geh(t, 2, "ab")).toBe(8); expect(geh(t, 8, "auf")).toBe(2);
  });
  it("AK-31.16: ohne Ziel bleibt das aktive Feld (T-31.16.4)", () => {
    const t = bau("2a", Q0, P2);
    expect(geh(t, 2, "auf")).toBe(2); expect(geh(t, 8, "ab")).toBe(8);
  });
  it("AK-31.16: Gleichstand: das linke; ist es grün, das rechte (T-31.16.5)", () => {
    const t = bau("2c", Q1, PK);
    expect(geh(t, 2, "ab")).toBe(4);
    t.st[4] = "ok";
    expect(geh(t, 2, "ab")).toBe(6);
  });
  it("AK-31.16: Prüfmodus: ↑/↓ zur Aufgabe darüber bzw. darunter; pfeilSenkrecht ohne Weiche für Z; offene Felder sind button.cell (T-31.16.6)", () => {
    const blatt = [0, 1, 2].map((a) => ({ key: a + ":2", x: 300, y: 200 + a * 400, h: 60 }));
    expect(feldSenkrecht(blatt, blatt[1], "auf")!.key).toBe("0:2");
    expect(feldSenkrecht(blatt, blatt[1], "ab")!.key).toBe("2:2");
    const f = ui.slice(ui.indexOf("function pfeilSenkrecht(richtung)"), ui.indexOf("function feldZeigen()"));
    expect(f).not.toContain('"Z"');
    const h = ZU.brettHtml(bau("3c", Q0, PE), 3, {}, { aktiv: null, hinweis: null });
    expect((h.match(/<button class="cell[^"]*"[^>]*data-act="cell" data-t="3" data-i="\d"/g) || []).length).toBe(5);
    expect(ui).toContain('if (S.leuchten) { if (e.key === "Enter") { e.preventDefault(); act("leuchtenWeiter", {}); } return; }');
  });
});

describe("AK-31.17 Pfad", () => {
  it("AK-31.17: Fluss beginnt bei 2a, leere Klasse 1 mit «ab Klasse 2» (T-31.17.1)", () => {
    expect(Pfad.flussPfad("Z").startsWith("M 12 280")).toBe(true);
    expect(Pfad.zeilen("Z").map((z) => z.length)).toEqual([0, 4, 3]);
    expect(Pfad.klassenLage("Z")).toEqual([
      { klasse: 1, x: Pfad.SLOT_X[0], y: Pfad.ZEILE_Y[0], leer: true, ab: 2 },
      { klasse: 2, x: Pfad.SLOT_X[0], y: Pfad.ZEILE_Y[1], leer: false, ab: null },
      { klasse: 3, x: Pfad.SLOT_X[0], y: Pfad.ZEILE_Y[2], leer: false, ab: null },
    ]);
  });
  it("AK-31.17: Fluss und Klassen-Schilder von M, R, H, K, U genau wie auf main 1e04e0f (T-31.17.2)", () => {
    const ALT: Record<string, string> = {
      M: "M 12 110 L 37 110 C 51 190, -2 200, 12 280 L 88 280 C 102 360, -2 370, 12 450 L 63 450",
      R: "M 12 110 L 63 110 C 77 190, -2 200, 12 280 L 63 280 C 77 360, -2 370, 12 450 L 88 450",
      H: "M 12 110 L 37 110 C 51 190, -2 200, 12 280 L 88 280 C 102 360, -2 370, 12 450 L 37 450",
      K: "M 12 110 L 63 110 C 77 190, -2 200, 12 280 L 63 280 C 77 360, -2 370, 12 450 L 88 450",
      U: "M 12 110 L 88 110 C 102 190, -2 200, 12 280 L 63 280 C 77 360, -2 370, 12 450 L 88 450",
    };
    for (const ty of ["M", "R", "H", "K", "U"] as const) {
      expect(Pfad.flussPfad(ty), ty).toBe(ALT[ty]);
      // alte Formel: über dem ersten Platz der Zeile
      const pl = Pfad.plaetze(ty);
      expect(Pfad.klassenLage(ty)).toEqual(Pfad.zeilen(ty).map((z, r) => { const f = pl.find((q) => q.id === z[0].id)!; return { klasse: r + 1, x: f.x, y: f.y, leer: false, ab: null }; }));
    }
  });
  it("AK-31.17: Pille ohne data-act mit Bildschirmleser-Text, 7 Stationen, Flagge auf Platz 4, «Station 1 von 7» (T-31.17.3)", () => {
    expect(ui).toContain('<span class="ab-klasse" style="top:${k.y}px" role="img" aria-label="Klasse ${k.klasse}: Dieses Spiel beginnt ab Klasse ${k.ab}.">${abStern}<span aria-hidden="true">ab Klasse ${k.ab}</span></span>');
    expect(Pfad.plaetze("Z")).toHaveLength(7);
    expect(Pfad.zeilen("Z")[2].length).toBeLessThan(Pfad.SLOT_X.length);
    expect(Pfad.stationLabel("Z", "2a", "now")).toBe("Station 1 von 7, Zaubersumme 15: aktuell");
    expect(Store.emptyGame("Z").station).toBe("2a");
  });
});

describe("AK-31.18 Einheit, Aufstieg, Angebot", () => {
  it("AK-31.18: Einheit, Fahrt «Z» erlaubt und gespeichert (T-31.18.1)", () => {
    expect(Store.fahrtOeffnen(Store.emptyFluss(), "Z").offen).toBe("Z");
    const st = Store.emptyState(); st.fluss.offen = "Z";
    expect(Store.validateV3(JSON.parse(JSON.stringify(st)))!.fluss.offen).toBe("Z");
  });
  it("AK-31.18: Aufstieg nach 5 gelöst und 4 sicher, 3c bleibt (T-31.18.2)", () => {
    const r = (stars: 1 | 2 | 3, station = "2a") => ({ day: 1, stars, errs: {}, revealed: false, station });
    expect(P.aufstieg([r(3), r(3), r(2), r(3), r(1)], "2a")).toBe(true);
    expect(P.aufstieg([r(3), r(3), r(1), r(3), r(1)], "2a")).toBe(false);
    expect(P.naechsteStation("Z", "2a")).toBe("2b");
    expect(P.naechsteStation("Z", "2d")).toBe("3a");
    expect(P.naechsteStation("Z", "3c")).toBeNull();
  });
  it("AK-31.18: leichtere Aufgabe: 3a → 2d, 2b → 2a, 2a bleibt (T-31.18.3)", () => {
    expect(P.leichtereStation("Z", "3a")).toBe("2d");
    expect(P.leichtereStation("Z", "2b")).toBe("2a");
    expect(P.leichtereStation("Z", "2a")).toBe("2a");
    expect(ZO.makeTask("Z", 2, "ABCDE", P.leichtereStation("Z", "2a")).station).toBe("2a");
  });
});

describe("AK-31.19 Startseite", () => {
  it("AK-31.19: sechste Karte Zauberquadrat, seit 5, Artikel «das»; neuester Stand 5 (T-31.19.1)", () => {
    expect(SPIELE[5]).toMatchObject({ id: "Z", name: "Zauberquadrat", satz: "Jede Linie gibt gleich viel.", pfad: true, seit: 5, artikel: "das" });
    expect(NEUESTER_STAND).toBe(6); // Ticket 36: Otter-Sudoku mit Stand 6
    expect(PFAD_SPIELE).toContain("Z");
    expect(spielName("Z")).toBe("Zauberquadrat");
  });
  it("AK-31.19: Satz «Neu» (T-31.19.2)", () => {
    // Ticket 36: Register bis zum Zauberquadrat (danach kam das Otter-Sudoku mit Stand 6)
    const bisZ = SPIELE.slice(0, 6);
    expect(neuSatz(4, bisZ)).toBe("Neu: das Zauberquadrat!");
    expect(neuSatz(3, bisZ)).toBe("Neu: die Otter-Uhr und das Zauberquadrat!");
    expect(neuSatz(5, bisZ)).toBe("");
  });
  it("AK-31.19: neues Kind ohne Satz (T-31.19.3)", () => {
    expect(Store.emptyState().hinweise.spiele).toBe(6); // Ticket 36
    expect(ui).toContain("S.hinweise.spiele = NEUESTER_STAND; save();");
  });
  it("AK-31.19: Kartenbild nur mit den erlaubten Klassen, Schmuck (T-31.19.4)", () => {
    const b = SPIELE[5].bild;
    expect(b).toContain('aria-hidden="true"');
    expect(b).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|fill="[^n]|stroke="[^n]/);
    for (const m of b.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(" ")) expect(["spiel-bild", "flaeche", "linie", "luecke", "ziffer", "akzent"]).toContain(c);
  });
});

describe("AK-31.20 Elternseite", () => {
  it("AK-31.20: Kachel «Zauberquadrate gelöst», Fehlertabelle über die Register-Liste, Station setzen aus STATIONS.Z (T-31.20.1)", () => {
    expect(ANSICHT.Z!.geloest).toBe("Zauberquadrate gelöst");
    expect(ui).toContain("for (const [id, a] of Object.entries(ANSICHT)) GELOEST[id] = a.geloest;");
    expect(ui).toContain("<td>${spielName(type)} ${k + 1}</td>");
    expect(ui).toContain("if (ZO.TYPEN.includes(typ)) S.eltSel[typ] = e.target.value;");
    expect(ST.map((s) => s.id)).toEqual(["2a", "2b", "2c", "2d", "3a", "3b", "3c"]);
  });
});

describe("AK-31.21 Speicher", () => {
  const mem = (init: Record<string, string> = {}): Store.StorageLike & { data: Record<string, string> } => {
    const data = { ...init };
    return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
  };
  // echter v3-Stand wie auf main 1e04e0f (mit Mauer, Reihe, Puzzle, Kiosk, Uhr, Fluss, Fischen, Futter), ohne Z
  const V3_U = JSON.stringify({
    version: 3, adaptive: true, fish: 81, futter: 4, baseUrl: "",
    stats: { solved: { M: 20, R: 11, H: 6, K: 8, U: 12 }, errors: { zehner: 4, knapp: 3, dreher: 1, andere: 5 }, hints: 11 },
    M: { station: "2b", geschafft: ["1a", "1b", "2a"], results: [{ day: 20420, stars: 3, errs: {}, revealed: false, station: "2b" }] },
    R: { station: "1c", geschafft: ["1a", "1b"], results: [{ day: 20420, stars: 2, errs: { knapp: 1 }, revealed: false, station: "1c" }] },
    H: { station: "2a", geschafft: ["1a", "1b"], results: [{ day: 20421, stars: 3, errs: {}, revealed: false, station: "2a" }] },
    K: { station: "2b", geschafft: ["1a", "1b", "1c", "2a"], results: [{ day: 20425, stars: 1, errs: { andere: 2 }, revealed: true, station: "2b" }] },
    U: { station: "1d", geschafft: ["1a", "1b", "1c"], results: [{ day: 20428, stars: 2, errs: { knapp: 1 }, revealed: false, station: "1d" }] },
    fluss: { fahrten: 5, frueh: 1, gegessen: 25, entdeckt: 6, gezaehlt: 5, gezaehltRichtig: 4, offen: "U", tempo: "flott" },
    hinweise: { korb: true, ersteFahrt: true, spiele: 4 },
  });
  it("AK-31.21: leerer Stand: Z bei 2a, solved.Z = 0 (T-31.21.1)", () => {
    const e = Store.emptyState();
    expect(e.Z).toEqual({ station: "2a", geschafft: [], results: [] });
    expect(e.stats.solved.Z).toBe(0);
    expect(e.version).toBe(3);
  });
  it("AK-31.21: v3-Stand von main 1e04e0f ohne Z lädt ohne Verlust, Z leer bei 2a (T-31.21.2)", () => {
    const st = Store.load(mem({ [Store.KEY_V3]: V3_U }));
    const roh = JSON.parse(V3_U);
    // Ticket 38: im Block «fluss» wird «kindTempo» (Wahl des Kindes) leer ergänzt, sonst gleich (AK-38.14, T-38.14.8)
    for (const k of ["M", "R", "H", "K", "U", "fluss", "fish", "futter", "adaptive", "hinweise", "baseUrl"]) expect(st[k as keyof Store.State], k).toEqual(k === "fluss" ? { ...roh.fluss, kindTempo: "" } : roh[k]);
    expect(st.stats).toEqual({ ...roh.stats, solved: { ...roh.stats.solved, Z: 0, S: 0 }, errors: { ...roh.stats.errors, doppelt: 0 } }); // Ticket 36: S und «doppelt» leer ergänzt
    expect(st.Z).toEqual(Store.emptyGame("Z"));
  });
  it("AK-31.21: v3 ohne H/K/U/Z, v2 und v1 laden wie bisher plus Z; migrateV1 setzt nur M und R (T-31.21.3)", () => {
    const alt = JSON.parse(V3_U); for (const k of ["H", "K", "U"]) { delete alt[k]; delete alt.stats.solved[k]; }
    const a = Store.load(mem({ [Store.KEY_V3]: JSON.stringify(alt) }));
    expect(a.Z).toEqual(Store.emptyGame("Z")); expect(a.M.station).toBe("2b");
    const v2 = JSON.stringify({ version: 2, adaptive: false, fish: 5, stats: { solved: { M: 1, R: 2 }, errors: {}, hints: 0 }, baseUrl: "", M: { station: "1b", geschafft: ["1a"], results: [] }, R: { station: "1a", geschafft: [], results: [] } });
    const v1 = JSON.stringify({ levels: { M: 2, R: 1 }, fish: 3, hist: { M: [3], R: [] }, stats: { solved: { M: 1, R: 0 } } });
    const m = mem({ [Store.KEY_V2]: v2, [Store.KEY_V1]: v1 });
    const b = Store.load(m);
    expect(b.Z).toEqual(Store.emptyGame("Z"));
    Store.save(b, m);
    expect(m.data[Store.KEY_V2]).toBe(v2); expect(m.data[Store.KEY_V1]).toBe(v1);
    const c = Store.load(mem({ [Store.KEY_V1]: v1 }));
    expect(c.Z).toEqual(Store.emptyGame("Z"));
    expect(c.M.station).toBe(ZO.standardStation("M", 2)!.id);
  });
  it("AK-31.21: Rundreise mit Z (T-31.21.4)", () => {
    const st = Store.emptyState();
    st.Z = { station: "2d", geschafft: ["2a", "2b"], results: Array.from({ length: 7 }, (_, i) => ({ day: 20440 + i, stars: ((i % 3) + 1) as 1 | 2 | 3, errs: i % 2 ? { knapp: 1 } : {}, revealed: i === 3, station: i < 4 ? "2c" : "2d" })) };
    st.stats.solved.Z = 9;
    const m = mem();
    expect(Store.save(st, m)).toBe(true);
    expect(Store.load(m)).toEqual(st);
    expect(Object.keys(m.data)).toEqual([Store.KEY_V3]);
  });
  it("AK-31.21: kaputtes Z wird bereinigt, der Rest bleibt (T-31.21.5)", () => {
    for (const kaputt of [5, "x", null, [1, 2]]) {
      const st = Store.validateV3({ ...JSON.parse(V3_U), Z: kaputt })!;
      expect(st.Z).toEqual(Store.emptyGame("Z")); expect(st.U.station).toBe("1d");
    }
    for (const station of ["1a", "3d"]) expect(Store.validateV3({ ...JSON.parse(V3_U), Z: { station, geschafft: [], results: [] } })!.Z.station).toBe("2a");
    const roh = { ...JSON.parse(V3_U), Z: { station: "2b", geschafft: ["2a", "1a"], results: [{ day: 1, stars: 2, errs: {}, revealed: false, station: "1d" }, { day: 2, stars: 3, errs: {}, revealed: false, station: "2a" }] } };
    roh.stats.solved.Z = -3;
    const st = Store.validateV3(roh)!;
    expect(st.Z.geschafft).toEqual(["2a"]);
    expect(st.Z.results).toEqual([{ day: 2, stars: 3, errs: {}, revealed: false, station: "2a" }]);
    expect(st.stats.solved.Z).toBe(0);
    expect(Store.validateV3({ ...JSON.parse(V3_U), stats: { ...JSON.parse(V3_U).stats, solved: { Z: "7" } } })!.stats.solved.Z).toBe(0);
  });
  it("AK-31.21: fehlender, werfender oder kaputter Speicher: leerer Stand, Zauberquadrat spielbar (T-31.21.6)", () => {
    const wirft: Store.StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("gesperrt"); } };
    for (const s of [null, wirft, mem({ [Store.KEY_V3]: "kaputt" })]) expect(Store.load(s).Z).toEqual(Store.emptyGame("Z"));
    expect(Store.save(Store.emptyState(), wirft)).toBe(false);
    expect(ZO.makeTask("Z", 2, "ABCDE", Store.emptyGame("Z").station).sol).toHaveLength(10);
  });
  it("AK-31.21: nichts vom Quadrat wird gespeichert; alte Schlüssel unverändert (T-31.21.7)", () => {
    const st = Store.emptyState();
    const m = mem({ [Store.KEY_V2]: "alt2", [Store.KEY_V1]: "alt1" });
    Store.save(st, m);
    expect(m.data[Store.KEY_V3]).not.toMatch(/zauber|karteBezahlt|summeGegeben|"hilfe"/);
    expect(m.data[Store.KEY_V2]).toBe("alt2"); expect(m.data[Store.KEY_V1]).toBe("alt1");
  });
});

describe("AK-31.22 Papierblatt und QR", () => {
  it("AK-31.22: Blätter rein je Station, 6 Aufgaben, Aufgabe i aus Code/i (T-31.22.1)", () => {
    const a = ZO.makeSheet("Z2-K7P2Q")!;
    expect(a.tasks).toHaveLength(6); expect(a.tasks.every((t) => t.station === "2c")).toBe(true);
    expect(ZO.makeSheet("Z2-K7P2Q")!.tasks.map((t) => t.sol)).toEqual(a.tasks.map((t) => t.sol));
    expect(ZO.makeSheet("Z3-K7P2Q")!.tasks.every((t) => t.station === "3c")).toBe(true);
    expect(ZO.makeSheet("Z2A-K7P2Q")!.tasks.every((t) => t.station === "2a")).toBe(true);
    a.tasks.forEach((t, i) => { if (t.seed.split("/").length === 2) expect(t.sol).toEqual(ZO.makeTask("Z", 2, "Z2-K7P2Q/" + (i + 1), "2c").sol); });
    expect(ANSICHT.Z!.blattWahl).toBe("Zauberquadrat (6 Quadrate)");
  });
  it("AK-31.22: Blatt-HTML: Schild mit Summe (3c leer), Anleitung, Fuss, ohne Knöpfe (T-31.22.2)", () => {
    const t = ZO.makeSheet("Z2-K7P2Q")!.tasks[0];
    const h = ZU.brettHtml(t, 0, { static: true }, { aktiv: null, hinweis: null });
    expect(h).toContain(`<b class="zs-zahl">${t.sol[0]}</b>`);
    expect(h).not.toContain("data-act"); expect(h).not.toContain("sol\">");
    expect((h.match(/class="cell /g) || []).length).toBe(9);
    const c = ZO.makeSheet("Z3-K7P2Q")!.tasks[0];
    expect(ZU.brettHtml(c, 0, { static: true }, { aktiv: null, hinweis: null })).toContain('<span class="leer"></span>');
    expect(ZU.blattAnleitung({ level: 2, station: "2c" })).toBe('<p class="instr">Jede Linie gibt die Zahl im Schild: quer, hoch und schräg. Fülle die Lücken.</p>');
    expect(ZU.blattAnleitung({ level: 3, station: "3c" })).toBe('<p class="instr">Zähl die volle Linie zusammen und schreib die Summe ins Schild. Dann fülle die Lücken.</p>');
    expect(ANSICHT.Z!.blattFuss).toBe("Fertig? Rechne jede Linie nach!");
    const blattCss = css.slice(css.indexOf(".sheet .zq-blatt{"), css.indexOf("@media print{"));
    expect(blattCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it("AK-31.22: Lösung blau in Lücken und im Schild von 3c (T-31.22.3)", () => {
    const c = ZO.makeSheet("Z3-K7P2Q")!.tasks[0];
    const h = ZU.brettHtml(c, 0, { static: true, sol: true }, { aktiv: null, hinweis: null });
    expect(h).toContain(`<span class="leer"><b class="sol">${c.sol[0]}</b></span>`);
    expect((h.match(/<span class="sol">/g) || []).length).toBe(4);
    expect(css).toContain(".sheet .zq-blatt .sol{color:var(--blatt-loesung);");
    expect(css).toContain("--blatt-zq-feld:16mm;");
  });
  it("AK-31.22: Code der Adresse ergibt dasselbe Blatt (T-31.22.4)", () => {
    for (const code of ["Z2-K7P2Q", "Z3-T5HQ9", "Z2D-ABCDE"]) {
      const a = ZO.makeSheet(code)!;
      const adr = "https://goerks.github.io/zahlenotter/#" + encodeURIComponent(a.code);
      const b = ZO.makeSheet(ZO.parseCode(decodeURIComponent(adr.split("#")[1]))!.code)!;
      expect(b.tasks.map((t) => [t.sol, t.given])).toEqual(a.tasks.map((t) => [t.sol, t.given]));
    }
  });
  it("AK-31.22: Stufenwahl nur 2 und 3; Wechsel setzt die Stufe; genSheet-Zeile unverändert (T-31.22.5)", () => {
    expect(ZO.stufenVon("Z")).toEqual([2, 3]);
    expect(ui).toContain('case "sheetType": S.sheetType = d.v; if (!ZO.stufenVon(S.sheetType).includes(S.sheetLevel)) S.sheetLevel = ZO.stufenVon(S.sheetType)[0]; break;');
    expect(ui).toContain('case "genSheet": S.sheet = ZO.makeSheet(ZO.makeCode(S.sheetType, S.sheetLevel)); S.showSol = false; S.printNote = ""; break;');
  });
  it("AK-31.22: Prüfmodus: alles richtig grün, ein Feld falsch nur dieses orange (T-31.22.6)", () => {
    const sh = ZO.makeSheet("Z2-T5HQ9")!;
    sh.tasks.forEach((t) => { t.val = t.sol.map((v, i) => (t.given[i] ? "" : String(v))); });
    const f = sh.tasks[1], i = ZO.blanksOf(f)[0];
    f.val[i] = String(f.sol[i] + 1);
    expect(sh.tasks.map((t) => ZO.checkTask(t).status)).toEqual(["ok", "wrong", "ok", "ok", "ok", "ok"]);
    expect(orange(f)).toEqual([i]);
  });
});

describe("AK-31.23 bis AK-31.25 Darstellung, Kind-Sicht, Bestehendes", () => {
  const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
  it("AK-31.23: Tokens in :root, --uhr-hilfe* zeigen auf --hilfe*, keine Farbwerte in zauber-ui.ts und im Zauber-Block, .spiel-z im Querformat-Block (T-31.23.1)", () => {
    for (const n of ["hilfe", "hilfe-l", "hilfe-ink", "zq-feld", "zq-luecke", "zq-rand", "zq-halo", "zq-summe-schrift", "zq-schild-zahl", "zq-stern", "zq-linie-rand", "zq-linie", "zq-linie-l", "zq-linie-ink", "zq-takt", "blatt-zq-feld"]) expect(root, n).toContain(`--${n}:`);
    expect(root).toContain("--uhr-hilfe:var(--hilfe); --uhr-hilfe-l:var(--hilfe-l); --uhr-hilfe-ink:var(--hilfe-ink);");
    expect(zauberUiSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    const block = css.slice(css.indexOf(".zq-buehne{"), css.indexOf("/* Natel (schmaler als 600 px)"));
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(block).not.toContain("--orange");
    const quer = css.slice(css.indexOf("@media (orientation:landscape) and (min-width:900px) and (max-height:1000px){"), css.indexOf("@media (max-width:600px){"));
    expect(quer).toContain(".spiel-z>.coach,.spiel-u>.coach,.spiel-k>.coach,.spiel-s>.coach{"); // Ticket 36: .spiel-s am Ende der Liste
    expect(css.slice(css.indexOf("@media (max-width:600px){"))).toContain("--zq-feld:72px");
  });
  it("AK-31.23: Prüfmodus: Quadrat als eigene Ebene, klebender Ziffernblock mit Ebene als Token über den Brettern (Nachbesserung)", () => {
    expect(root).toContain("--ebene-pad:5;");
    expect(css).toContain(".zq-feldrand{position:relative;isolation:isolate;");
    // Ticket 33: statt des klebenden Ziffernblocks die Ziffernleiste fest unten, auf derselben Ebene
    expect(css).toContain(".leiste{position:fixed;left:0;right:0;bottom:0;z-index:var(--ebene-pad);");
    expect(css).not.toContain(".pad.sticky");
    // Fenster und Meldung bleiben darüber
    expect(css).toContain("z-index:10;overflow-y:auto");
  });
  it("AK-31.23: Querformat: Reserve für Schild, Knöpfe und Code-Zeile, damit 3c nicht scrollt (Nachbesserung)", () => {
    const quer = css.slice(css.indexOf("@media (orientation:landscape) and (min-width:900px) and (max-height:1000px){"), css.indexOf("@media (max-width:600px){"));
    // Ticket 33: Untergrenze 72 px, Reserve als Token, ohne --leiste-h (die Leiste steht rechts)
    expect(quer).toContain(":root{--zq-feld:clamp(72px,calc((var(--sicht-h) - env(safe-area-inset-bottom) - var(--zq-reserve-quer)) / 3),104px)}");
  });
  it("AK-31.22: Blatt: innere Linien einfach (je Zelle rechts und unten, nicht am Rand), Ränder als Token (Nachbesserung)", () => {
    expect(root).toContain("--blatt-rand:2px; --blatt-linie-fein:1px;");
    const blattCss = css.slice(css.indexOf(".sheet .zq-blatt{"), css.indexOf("@media print{"));
    expect(blattCss).toContain(".sheet .zq-raster{display:grid;grid-template-columns:repeat(3,var(--blatt-zq-feld));grid-auto-rows:var(--blatt-zq-feld);gap:0;border:var(--blatt-rand) solid var(--druck)}");
    expect(blattCss).toContain("border-right:var(--blatt-linie-fein) solid var(--druck);border-bottom:var(--blatt-linie-fein) solid var(--druck)}");
    expect(blattCss).toContain(".sheet .zq-raster .cell:nth-child(3n){border-right:0} .sheet .zq-raster .cell:nth-child(n+7){border-bottom:0}");
    expect(blattCss).not.toContain("box-shadow:inset");
    expect(blattCss).not.toMatch(/\b\d+px\b/);
    expect(css).toContain("border-bottom:var(--blatt-rand) solid var(--druck)");
  });
  it("AK-31.24: Sätze kurz (höchstens 2 nach dem einleitenden «Fast!»-Satz), Ziffern, «Linie», ohne Zeitdruck (T-31.24.1)", () => {
    const t = bau("2c", Q1, PK);
    const saetze = [...Object.values(ZU.ZAUBER_SAETZE), ...[0, 1, 2].map((k) => ZU.startSatz(t, k)), ZU.startSatz(bau("3c", Q0, PE), 0), ZU.geloestSatz(t), ZU.auftrag(t), ZU.auftrag(bau("3c", Q0, PE)),
      ZU.satz(t, "summe")!, ZU.satz(t, "sonst")!, ZU.satz(t, "knapp")!, ANSICHT.Z!.blattFuss, "Schau hier: Da fehlt nur 1 Zahl.", "Hier geht es noch nicht. Fang da an: Da fehlt nur 1 Zahl.", "Diese Linie ist voll. Zähl sie zusammen."];
    for (const s of saetze) {
      const kern = s.startsWith(FAST) ? s.slice(FAST.length) : s;
      // «Wie viel?» im Startsatz von 3c ist eine Rückfrage im festgelegten Satz von UX (Detail-Design, Zustand «Start 3c»), kein dritter Satz
      expect((kern.replace(" Wie viel?", "").match(/[.!?](\s|$)/g) || []).length, s).toBeLessThanOrEqual(2);
      // «Zwei orange Zahlen …» ist der festgelegte Satz von UX und Pädagogin (Sätze zum Folgefehler); sonst Zahlen als Ziffern
      if (s !== ZU.ZAUBER_SAETZE.folgeAllgemein) expect(s).not.toMatch(/\b(eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)\b/i);
      expect(s).not.toMatch(/Zeile|Spalte|Diagonale|schnell|Zeit|Rekord|verlierst/);
    }
  });
  it("AK-31.24: Startsatz im Wechsel, nur von der Nummer abhängig; 3c eigener Satz (T-31.24.2)", () => {
    const t = bau("2c", Q1, PK);
    expect(ZU.startSatz(t, 0)).toBe("Jede Linie gibt zusammen 30: quer, hoch und schräg.");
    expect(ZU.startSatz(t, 1)).toBe("Such eine Linie, in der nur 1 Zahl fehlt.");
    expect(ZU.startSatz(t, 2)).toBe("Du kannst zaubern! Fang bei einer Linie mit nur 1 Lücke an.");
    expect(ZU.startSatz(t, 3)).toBe(ZU.startSatz(t, 0));
    expect(ZU.startSatz(bau("3c", Q0, PE), 1)).toBe("Alle Linien geben gleich viel. Wie viel? Schreib es oben ins Schild.");
  });
  it("AK-31.24: Bildschirmleser: Gruppe, Felder «Reihe r, Feld k», Schild, Rechenkarte vorlesbar (T-31.24.3)", () => {
    const t = bau("2a", Q0, P2);
    const h = ZU.brettHtml(t, 0, {}, { aktiv: 2, hinweis: null });
    expect(h).toContain('role="group" aria-label="Zauberquadrat"');
    expect(h).toContain('role="img" aria-label="Reihe 1, Feld 1: 8"');
    expect(h).toContain('aria-label="Reihe 1, Feld 2">');
    expect(h).toContain('role="img" aria-label="Zaubersumme 15"');
    expect(ZU.brettHtml(bau("3c", Q0, PE), 0, {}, { aktiv: 0, hinweis: null })).toContain('aria-label="Zaubersumme"');
    ZO.applyHint(t, 2); ZO.applyHint(t, 2);
    expect(ZU.karteHtml(t)).toContain('role="status" aria-label="8 plus Fragezeichen plus 6 gleich 15"');
    expect(ZU.feldName(9)).toBe("Reihe 3, Feld 3");
    // Plitschs Blase ist eine Statusmeldung in allen Spielen, im Spiel und beim Prüfen eines Blatts (AK-31.24, Entscheid 9.12.)
    expect((ui.match(/<div class="bubble msg" role="status">\$\{esc\(S\.msg\)\}<\/div>/g) || []).length).toBe(2);
    expect(ui).not.toContain('<div class="bubble msg">${esc(S.msg)}');
  });
  it("AK-31.25: Wächter: Z über LOGIK und ANSICHT, kein \"Z\" und kein Z: in ui.ts, zauber.ts holt aus logic.ts nur Typen (T-31.25.1)", () => {
    expect(ZO.LOGIK.Z).toBeDefined(); expect(ANSICHT.Z).toBeDefined();
    expect(ui).not.toContain('"Z"'); expect(ui).not.toMatch(/\bZ:/);
    expect(zauberSrc).toMatch(/import type \{[^}]*\} from "\.\/logic";/);
    expect(zauberSrc).not.toMatch(/^import \{[^}]*\} from "\.\/logic";/m);
    expect(ui).toContain("const f = ZO.fokusNachFehler(t); const b = f != null ? [0, f] : blanksList().find(([, i]) => t.st[i] === \"bad\");");
  });
  it("AK-31.25: jede Stelle mit standardStation ist gegen fehlende Stufe 1 geschützt (T-31.25.2)", () => {
    for (const f of ["logic", "storage", "pfad", "progress", "start", "spiele"]) {
      const src = readFileSync(new URL(`../src/${f}.ts`, import.meta.url), "utf8");
      for (const m of src.matchAll(/standardStation\(([^)]*)\)/g)) {
        const ende = src.indexOf("\n", m.index!);
        const zeile = src.slice(src.lastIndexOf("\n", m.index!) + 1, ende);
        const danach = src.slice(ende + 1, src.indexOf("\n", ende + 1));
        expect(zeile.includes("||") || danach.includes("if (!info) return null;") || zeile.includes("export const standardStation") || zeile.includes("migrateV1") || /levels\[type\]/.test(zeile), f + ": " + zeile).toBe(true);
      }
    }
    expect(ui).not.toContain("standardStation(");
  });
});
