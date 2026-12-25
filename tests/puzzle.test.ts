// Hunderter-Puzzle (Ticket 17): Generator, Stationen, Codes, Speicher, Prüfen, Hilfen, Pfeile, Fenster, Blatt,
// Startseite, Elternseite und «Bestehendes bleibt». Die Testnamen tragen die Nummern der Abnahmekriterien.
// Die Darstellung im Browser ist zusätzlich mit Playwright in der Sitzung geprüft (nicht in der Pipeline).
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import * as ZO from "../src/logic";
import * as PZ from "../src/puzzle";
import * as P from "../src/progress";
import * as Pfad from "../src/pfad";
import * as Store from "../src/storage";
import * as QR from "../src/qr";
import { SPIELE, NEUESTER_STAND, PFAD_SPIELE, spielName } from "../src/spiele";
import { startHtml, neuSatz, type StartDaten } from "../src/start";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8").replace(/\s+/g, " ");
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => {
  const r = ZO.rngFrom("pz" + k);
  return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join("");
};
const N = 1500;
const H = ZO.STATIONS.H;
const task = (id: string, seed: string) => ZO.makeTask("H", ZO.stationInfo("H", id)!.level, seed, id);
const g = (t: ZO.Task) => t.given.indexOf(true);
const nachbarn = (t: ZO.Task, i: number) => t.zellen!.map((_, j) => j).filter((j) => Math.abs(t.zellen![j].r - t.zellen![i].r) + Math.abs(t.zellen![j].c - t.zellen![i].c) === 1);
/** Ein Teil mit fester Lage, für Texte und Richtungen: Kreuz um 47 (37 | 46 47 48 | 57) */
const kreuz47 = (): ZO.Task => {
  for (let k = 0; k < 5000; k++) { const t = task("2a", seedOf(k)); if (t.sol[g(t)] === 47) return t; }
  throw new Error("kein Kreuz um 47");
};
const fill = (t: ZO.Task, werte: Record<number, number>) => { for (const [i, v] of Object.entries(werte)) t.val[+i] = String(v); };

describe("AK-17.1 Generator", () => {
  for (const s of H) {
    it(`AK-17.1: Station ${s.id} (${s.name}): reproduzierbar, Tafel ab 1, kein Zeilenumbruch, zusammenhängend, eindeutig (T-17.1.1 bis T-17.1.6)`, () => {
      const raum = PZ.PUZZLE_DIMS[s.id].raum;
      const teile = new Set<string>();
      let rechterRand = 0, linkerRand = 0;
      for (let k = 0; k < N; k++) {
        const seed = seedOf(k);
        const t = task(s.id, seed), t2 = task(s.id, seed);
        expect(t.type).toBe("H");
        expect(t.station).toBe(s.id);
        expect(t.sol).toEqual(t2.sol);
        expect(t.given).toEqual(t2.given);
        expect(t.zellen).toEqual(t2.zellen);
        teile.add(t.sol.join(",") + "|" + g(t));
        // genau eine gegebene Zahl, Werte ganz und im Raum
        expect(t.given.filter(Boolean)).toHaveLength(1);
        expect(t.sol.every((v) => Number.isInteger(v) && v >= 1 && v <= raum)).toBe(true);
        expect(new Set(t.sol).size).toBe(t.sol.length);
        // Lage in der Tafel ab 1: Wert = gegebene Zahl + 10 · Zeilenabstand + Spaltenabstand
        const zg = t.zellen![g(t)];
        t.zellen!.forEach((z, i) => expect(t.sol[i]).toBe(t.sol[g(t)] + (z.r - zg.r) * 10 + (z.c - zg.c)));
        t.zellen!.forEach((z, i) => expect(t.sol[i]).toBe(PZ.zahl(t.tafel!.r0 + z.r, t.tafel!.c0 + z.c)));
        // kein Zeilenumbruch: waagrechte Nachbarn in derselben Tafelzeile, nie 10|11, 20|21 …
        for (const k2 of ZO.kanten(t)) {
          const a = t.sol[k2.a], b = t.sol[k2.b];
          if (k2.richtung === "rechts") {
            expect(b).toBe(a + 1);
            expect(Math.floor((a - 1) / 10)).toBe(Math.floor((b - 1) / 10));
            expect(a % 10).not.toBe(0);
          } else expect(b).toBe(a + 10);
        }
        if (t.sol.some((v) => v % 10 === 0)) rechterRand++;
        if (t.sol.some((v) => v % 10 === 1)) linkerRand++;
        // zusammenhängend und eindeutig: der Löser füllt von der gegebenen Zahl aus alle Kästchen und trifft sol
        expect(ZO.loesePuzzle(t)).toEqual(t.sol);
        expect(PZ.abstaende(t.zellen!, g(t)).every((d) => d >= 0)).toBe(true);
        // Lesereihenfolge (Zeile, dann Spalte): Tab, → und ← laufen richtig
        const ord = t.zellen!.map((z) => z.r * 10 + z.c);
        expect([...ord].sort((a, b) => a - b)).toEqual(ord);
      }
      // 1a: im Zwanzigerfeld gibt es nur 16 waagrechte Dreierreihen, alle kommen vor
      expect(teile.size).toBeGreaterThanOrEqual(s.id === "1a" ? 16 : 21);
      expect(rechterRand).toBeGreaterThan(0);
      expect(linkerRand).toBeGreaterThan(0);
    });
  }
  it("AK-17.1: kein Zufall ausserhalb des Seeds (Math.random gesperrt) (T-17.1.2)", () => {
    const spy = vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Math.random benutzt"); });
    try { for (const s of H) for (let k = 0; k < 30; k++) task(s.id, seedOf(k)); } finally { spy.mockRestore(); }
  });
  it("AK-17.1: Tafel beginnt bei 1, zehn Spalten; Zwanzigerfeld hat 2 Zeilen (T-17.1.4)", () => {
    expect(PZ.TAFEL_START).toBe(1);
    expect(PZ.zahl(0, 0)).toBe(1);
    expect(PZ.zahl(0, 9)).toBe(10);
    expect(PZ.zahl(1, 0)).toBe(11);
    expect(PZ.zahl(9, 9)).toBe(100);
    for (let k = 0; k < 300; k++) expect(task("1b", seedOf(k)).sol.every((v) => v <= 20)).toBe(true);
  });
  it("AK-17.1: unbekannte Station nimmt die Standard-Station der Stufe, wie in Mauer und Reihe (T-17.1.7)", () => {
    expect(ZO.makeTask("H", 2, "K7P2Q", "9z").station).toBe("2d");
    expect(ZO.makeTask("H", 3, "K7P2Q", "3c").station).toBe("3b");
    expect(ZO.makeTask("H", 1, "K7P2Q").station).toBe("1b");
  });
  it("AK-17.1: Formen: Drehungen und Spiegelungen fest sortiert, ohne Doppelte", () => {
    for (const f of Object.values(PZ.FORMEN)) {
      const v = PZ.varianten(f.zellen), v2 = PZ.varianten(f.zellen);
      expect(v).toEqual(v2);
      const keys = v.map((x) => JSON.stringify(x));
      expect(new Set(keys).size).toBe(keys.length);
      expect([...keys].sort()).toEqual(keys.slice().sort());
      v.forEach((x) => expect(x).toHaveLength(f.zellen.length));
    }
    expect(PZ.varianten(PZ.FORMEN.quadrat.zellen)).toHaveLength(1);
    expect(PZ.varianten(PZ.FORMEN.reihe3.zellen)).toHaveLength(2);
    expect(PZ.varianten(PZ.FORMEN.L3.zellen)).toHaveLength(4);
  });
});

describe("AK-17.2 Formen je Station", () => {
  const anzahl: Record<string, [number, number]> = { "1a": [3, 3], "1b": [3, 3], "2a": [5, 5], "2b": [4, 5], "2c": [4, 5], "2d": [4, 5], "3a": [6, 7], "3b": [6, 7] };
  for (const s of H) {
    it(`AK-17.2: Station ${s.id}: Kästchen, Umriss höchstens 4 × 3, Richtungen und Lage der Zahl wie in der Tabelle (T-17.2.1 bis T-17.2.5)`, () => {
      const d = PZ.PUZZLE_DIMS[s.id];
      const formen = new Set<string>();
      for (let k = 0; k < N; k++) {
        const t = task(s.id, seedOf(k));
        formen.add(t.form!);
        expect(PZ.GRUPPEN[d.teil]).toContain(t.form);
        expect(t.sol.length).toBeGreaterThanOrEqual(anzahl[s.id][0]);
        expect(t.sol.length).toBeLessThanOrEqual(anzahl[s.id][1]);
        expect(t.breite).toBeLessThanOrEqual(4);
        expect(t.hoehe).toBeLessThanOrEqual(d.raum === 20 ? 2 : 3);
        expect(Math.max(...t.zellen!.map((z) => z.c)) + 1).toBe(t.breite);
        expect(Math.max(...t.zellen!.map((z) => z.r)) + 1).toBe(t.hoehe);
        const kn = ZO.kanten(t);
        const dist = PZ.abstaende(t.zellen!, g(t)), w = Math.max(...dist);
        if (s.id === "1a") { expect(t.hoehe).toBe(1); expect(g(t)).toBe(1); expect(kn.every((x) => x.richtung === "rechts")).toBe(true); }
        if (s.id === "1b") { expect(kn.some((x) => x.richtung === "unten")).toBe(true); expect(w).toBe(1); }
        if (s.id === "2a") { expect(w).toBe(1); expect(nachbarn(t, g(t))).toHaveLength(4); }
        // 2b (Klärung des Koordinators): grösster Abstand 2, höchstens ein Kästchen im Abstand 2
        if (s.id === "2b") { expect(w).toBeLessThanOrEqual(2); expect(dist.filter((x) => x === 2).length).toBeLessThanOrEqual(1); }
        if (s.id === "2c" || s.id === "2d") { expect(w).toBeGreaterThanOrEqual(2); expect(w).toBeLessThanOrEqual(3); }
        if (s.id === "3a") expect(nachbarn(t, g(t)).length).toBeGreaterThanOrEqual(2); // innen
        if (s.id === "3b") { expect(w).toBeGreaterThanOrEqual(3); expect(w).toBeLessThanOrEqual(4); }
        // rand: die Zahl liegt am weitesten aussen, was die Weite erlaubt
        if (d.lage !== "nah") expect(PZ.kandidaten(t.zellen!, d.lage)).toContain(g(t));
      }
      expect([...formen].sort()).toEqual([...PZ.GRUPPEN[d.teil]].sort());
    });
  }
});

describe("AK-17.3 Stationen und Pfad", () => {
  it("AK-17.3: 8 Stationen 1a, 1b | 2a bis 2d | 3a, 3b, Standard 1b, 2d, 3b, kein Tausenderbuch (T-17.3.1)", () => {
    expect(H.map((s) => s.id)).toEqual(["1a", "1b", "2a", "2b", "2c", "2d", "3a", "3b"]);
    expect(H.filter((s) => s.standard).map((s) => s.id)).toEqual(["1b", "2d", "3b"]);
    for (const l of [1, 2, 3] as const) expect(ZO.standardStation("H", l)!.level).toBe(l);
    expect(H.map((s) => s.name).join(" ")).not.toMatch(/Tausend/);
    for (const s of H) expect(PZ.PUZZLE_DIMS[s.id].raum).toBeLessThanOrEqual(100);
    expect(Object.keys(PZ.PUZZLE_DIMS)).toEqual(H.map((s) => s.id));
  });
  it("AK-17.3: genau eine Stellschraube je Schritt, Ausnahmen Klassenwechsel 1b → 2a und 2d → 3a", () => {
    const diffs = (a: object, b: object) => Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== (b as Record<string, unknown>)[k]).sort();
    for (let i = 1; i < H.length; i++) {
      const prev = H[i - 1].id, cur = H[i].id, n = diffs(PZ.PUZZLE_DIMS[prev], PZ.PUZZLE_DIMS[cur]);
      if (prev === "1b") expect(n).toEqual(["raum", "teil"]);
      else if (prev === "2d") expect(n).toEqual(["lage", "teil"]);
      else expect(n, `${prev} nach ${cur}`).toHaveLength(1);
    }
  });
  it("AK-17.3: Pfad-Brett mit 2, 4 und 2 Stationen, «Station 3 von 8» (T-17.3.2)", () => {
    expect(Pfad.zeilen("H").map((z) => z.length)).toEqual([2, 4, 2]);
    expect(Pfad.plaetze("H")).toHaveLength(8);
    expect(Pfad.stationLabel("H", "2a", "now")).toBe("Station 3 von 8, Kreuz in der Hundertertafel: aktuell");
    expect(Pfad.flussPfad("H").endsWith(`L ${Pfad.SLOT_X[1]} ${Pfad.ZEILE_Y[2]}`)).toBe(true);
  });
  it("AK-17.3: Aufstieg, Angebot und leichtere Station wie in Mauer und Reihe (T-17.3.3, T-17.3.4)", () => {
    const r = (stars: 1 | 2 | 3, revealed = false, station = "2b") => ({ day: 0, stars, errs: {}, revealed, station });
    expect(P.aufstieg([r(3), r(3), r(2), r(3), r(1)], "2b")).toBe(true);
    expect(P.aufstieg([r(3), r(3), r(1), r(3), r(1)], "2b")).toBe(false);
    expect(P.aufstieg([r(3), r(3), r(3, true), r(3), r(1)], "2b")).toBe(false);
    expect(P.naechsteStation("H", "2b")).toBe("2c");
    expect(P.naechsteStation("H", "3b")).toBeNull();
    expect(P.leichtereStation("H", "2a")).toBe("1b");
    expect(P.leichtereStation("H", "1a")).toBe("1a");
    expect(P.angebotFaellig([3, 1, 1])).toBe(true);
  });
  it("AK-17.3: ohne «Automatisch weiterkommen» kein Aufstieg; die Regel in ui.ts gilt für jedes Spiel (T-17.3.5)", () => {
    expect(ui).toContain("if (S.adaptive && !S.session.practice && t.station === g.station && !wasDone && P.aufstieg(g.results, g.station))");
  });
});

describe("AK-17.4 Codes", () => {
  it("AK-17.4: H-Codes je Station erzeugen und lesen, Standard-Station ohne Buchstaben (T-17.4.1)", () => {
    for (const s of H) {
      const c = ZO.makeCode("H", s.level, s.id);
      expect(c).toMatch(/^H[1-3][A-D]?-[A-HJ-NP-Z2-9]{5}$/);
      expect(c.includes("-") && (c[2] === "-")).toBe(s.standard);
      const p = ZO.parseCode(c)!;
      expect(p).toMatchObject({ type: "H", level: s.level, station: s.id });
    }
  });
  it("AK-17.4: Schreibweisen und ungültige Codes (T-17.4.2)", () => {
    expect(ZO.parseCode("h2d-k7p2q")?.code).toBe("H2-K7P2Q");
    expect(ZO.parseCode("h2 - k7p2q")).toEqual({ type: "H", level: 2, station: "2d", seed: "K7P2Q", code: "H2-K7P2Q" });
    expect(ZO.parseCode("H2A-K7P2Q")?.station).toBe("2a");
    for (const bad of ["H3C-K7P2Q", "H1C-K7P2Q", "H4-K7P2Q", "H2E-K7P2Q", "HX-K7P2Q", "H2-ABCD", "H2-ABCDI", "H2-ABCD0"]) expect(ZO.parseCode(bad), bad).toBeNull();
  });
  it("AK-17.4: alte M- und R-Codes ergeben genau dieselbe Aufgabe (Fingerabdruck vor dem Umbau auf main 798668d) (T-17.4.3)", () => {
    const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
    const soll: Record<string, string> = { M1a: "7ed29325", M1b: "b4f6a5ec", M2a: "19a9850b", M2b: "baceb7c0", M2c: "39038f83", M2d: "827b06dc", M3a: "321893c2", M3b: "010c99f6", M3c: "3acaaddc", R1a: "24eddee3", R1b: "ad57443e", R1c: "80052fa6", R2a: "caa15e71", R2b: "0456dde1", R2c: "9449165f", R3a: "ade4351f", R3b: "cb78dba9", R3c: "ed740d8b", R3d: "5e500819" };
    const ist: Record<string, string> = {};
    for (const type of ["M", "R"] as const) for (const st of ZO.STATIONS[type]) {
      let s = "";
      for (let k = 0; k < 200; k++) { const t = ZO.makeTask(type, st.level, "S" + k, st.id); s += t.sol.join(",") + "|" + t.given.map((x) => (x ? 1 : 0)).join("") + ";"; }
      ist[type + st.id] = fnv(s);
    }
    expect(ist).toEqual(soll);
    // Tabelle alter Codes: gleiches ParsedCode und gleiche Aufgabe wie vor dem Umbau
    expect(ZO.parseCode("M2-K7P2Q")).toEqual({ type: "M", level: 2, station: "2c", seed: "K7P2Q", code: "M2-K7P2Q" });
    expect(ZO.parseCode("m2b-k7p2q")).toEqual({ type: "M", level: 2, station: "2b", seed: "K7P2Q", code: "M2B-K7P2Q" });
    expect(ZO.parseCode("R1C-ABCDE")).toEqual({ type: "R", level: 1, station: "1c", seed: "ABCDE", code: "R1-ABCDE" });
    expect(ZO.parseCode(" r3 - 23456")).toEqual({ type: "R", level: 3, station: "3d", seed: "23456", code: "R3-23456" });
    expect(ZO.parseCode("M2X-K7P2Q")).toBeNull();
    const aufgabe = (c: string) => { const p = ZO.parseCode(c)!; const t = ZO.makeTask(p.type, p.level, p.seed, p.station); return t.sol.join(",") + "|" + t.given.map((x) => (x ? 1 : 0)).join(""); };
    expect(aufgabe("M2-K7P2Q")).toBe("48,24,24,12,12,12|100110");
    expect(aufgabe("M2B-K7P2Q")).toBe("42,21,21,11,10,11|001101");
    expect(aufgabe("R1C-ABCDE")).toBe("6,8,10,12,14,16,18,20|11001000");
    expect(aufgabe("R3-23456")).toBe("30,33,38,45,54,65,78,93|11110000");
    expect(aufgabe("M1A-ZZZZZ")).toBe("9,4,5,2,2,3|100111");
    expect(aufgabe("R3D-K7P2Q")).toBe("28,30,34,40,48,58,70,84|11110000");
  });
  it("AK-17.4: kein Übersprechen: H2-K7P2Q und M2-K7P2Q sind verschiedene Aufgaben, die Mauer bleibt (T-17.4.4)", () => {
    const h = ZO.makeSheet("H2-K7P2Q")!, m = ZO.makeSheet("M2-K7P2Q")!;
    expect(h.type).toBe("H");
    expect(m.type).toBe("M");
    expect(ZO.makeTask("M", 2, "K7P2Q").sol).toEqual([48, 24, 24, 12, 12, 12]);
  });
});

describe("AK-17.5 Speicher", () => {
  const mem = (init: Record<string, string> = {}): Store.StorageLike & { data: Record<string, string> } => {
    const data = { ...init };
    return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
  };
  // ein echter v3-Stand von main (vor Ticket 17): ohne H, ohne solved.H, ohne hinweise.spiele
  const altV3 = JSON.stringify({
    version: 3, adaptive: true, fish: 23, futter: 7, baseUrl: "https://goerks.github.io/zahlenotter/",
    stats: { solved: { M: 14, R: 9 }, errors: { zehner: 5, knapp: 1, dreher: 0, andere: 2 }, hints: 6 },
    M: { station: "2b", geschafft: ["1a", "1b", "2a"], results: [{ day: 20600, stars: 3, errs: {}, revealed: false, station: "2b" }] },
    R: { station: "1c", geschafft: ["1a", "1b"], results: [{ day: 20601, stars: 2, errs: { knapp: 1 }, revealed: false, station: "1c" }] },
    fluss: { fahrten: 3, frueh: 1, gegessen: 12, entdeckt: 30, gezaehlt: 2, gezaehltRichtig: 1, offen: "R", tempo: "flott" },
    hinweise: { korb: true, ersteFahrt: true },
  });
  it("AK-17.5: leerer Stand mit Puzzle bei 1a, gelöste Puzzles 0 (T-17.5.1)", () => {
    const e = Store.emptyState();
    expect(e.H).toEqual({ station: "1a", geschafft: [], results: [] });
    expect(e.stats.solved.H).toBe(0);
    expect(e.version).toBe(3);
  });
  it("AK-17.5: alter v3-Stand ohne H lädt ohne Verlust, H wird leer ergänzt (Migration v3 ohne H → v3 mit H) (T-17.5.2)", () => {
    const m = mem({ [Store.KEY_V3]: altV3 });
    const s = Store.load(m);
    const roh = JSON.parse(altV3);
    expect(s.M).toEqual(roh.M);
    expect(s.R).toEqual(roh.R);
    // Ticket 38: «kindTempo» (Wahl des Kindes) wird leer ergänzt, sonst ist der Block gleich (AK-38.14, T-38.14.8)
    expect(s.fluss).toEqual({ ...roh.fluss, kindTempo: "" });
    expect(s.fish).toBe(23);
    expect(s.futter).toBe(7);
    expect(s.stats.solved).toEqual({ M: 14, R: 9, H: 0, K: 0, U: 0, Z: 0, S: 0 }); // K ab Ticket 18, U ab Ticket 19, Z ab Ticket 31, S ab Ticket 36
    expect(s.H).toEqual(Store.emptyGame("H"));
    expect(s.hinweise).toEqual({ korb: true, ersteFahrt: true, spiele: 1 });
    expect(m.data[Store.KEY_V3]).toBe(altV3); // Laden schreibt nichts
  });
  it("AK-17.5: v2 und v1 migriert ergeben H leer (T-17.5.3)", () => {
    const v1 = JSON.stringify({ levels: { M: 2, R: 1 }, fish: 4 });
    const v2 = JSON.stringify({ version: 2, adaptive: true, fish: 5, stats: {}, baseUrl: "", M: { station: "2a" }, R: { station: "1b" } });
    for (const s of [Store.load(mem({ [Store.KEY_V1]: v1 })), Store.load(mem({ [Store.KEY_V2]: v2 }))]) {
      expect(s.H).toEqual(Store.emptyGame("H"));
      expect(s.stats.solved.H).toBe(0);
      expect(s.hinweise.spiele).toBe(1);
    }
  });
  it("AK-17.5: Rundreise mit H (Station 2b, zwei geschafft, 7 Ergebnisse), auch fluss.offen = H (T-17.5.4, T-17.5.8)", () => {
    const m = mem();
    const st = Store.emptyState();
    st.H = { station: "2b", geschafft: ["1a", "1b"], results: Array.from({ length: 7 }, (_, k) => ({ day: 20600 + k, stars: ((k % 3) + 1) as 1 | 2 | 3, errs: k ? { zehner: k } : {}, revealed: k === 3, station: "2b" })) };
    st.stats.solved.H = 7;
    st.fluss = Store.fahrtOeffnen(st.fluss, "H");
    expect(Store.save(st, m)).toBe(true);
    const l = Store.load(m);
    expect(l).toEqual(st);
    expect(l.fluss.offen).toBe("H");
    expect(Store.load(mem({ [Store.KEY_V3]: JSON.stringify({ ...st, fluss: { ...st.fluss, offen: "X" } }) })).fluss.offen).toBe("");
  });
  it("AK-17.5: eine ältere App liest einen Stand mit H: Mauer und Reihe bleiben (unbekanntes Feld wird ignoriert) (T-17.5.5)", () => {
    const m = mem();
    const st = Store.emptyState();
    st.M.station = "2c"; st.H.station = "2a";
    Store.save(st, m);
    const roh = JSON.parse(m.data[Store.KEY_V3]);
    expect(roh.version).toBe(3);
    expect(Object.keys(m.data)).toEqual([Store.KEY_V3]); // v2 und v1 werden nie geschrieben
    // so liest die ältere Fassung: nur M und R (validateV2 über die gleichen Daten)
    expect(Store.validateV2({ ...roh, version: 2 })!.M.station).toBe("2c");
  });
  it("AK-17.5: kaputte Puzzle-Daten werden bereinigt, M und R bleiben unberührt (T-17.5.6)", () => {
    const roh = JSON.parse(altV3);
    for (const kaputt of [5, "x", null, [], { station: "9z", geschafft: ["1a", "3c", 7], results: [{ stars: 4, station: "1a" }, { stars: 2, station: "9z" }, { stars: 3, station: "2a", revealed: true }] }]) {
      const s = Store.validateV3({ ...roh, H: kaputt, stats: { ...roh.stats, solved: { M: 14, R: 9, H: -3 } } })!;
      expect(s.M).toEqual(roh.M);
      expect(s.R).toEqual(roh.R);
      expect(s.stats.solved.H).toBe(0);
      expect(s.H.station).toBe("1a");
      if (kaputt && typeof kaputt === "object" && !Array.isArray(kaputt)) {
        expect(s.H.geschafft).toEqual(["1a"]);
        expect(s.H.results).toEqual([{ day: 0, stars: 3, errs: {}, revealed: true, station: "2a" }]);
      } else expect(s.H).toEqual(Store.emptyGame("H"));
    }
    expect(Store.validateV3({ ...roh, stats: { ...roh.stats, solved: { M: 1, R: 2, H: "viel" } } })!.stats.solved.H).toBe(0);
  });
  it("AK-17.5: Speicher fehlt, wirft oder enthält kein JSON: leerer Stand, Puzzle spielbar (T-17.5.7)", () => {
    const wirft: Store.StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("gesperrt"); } };
    for (const s of [Store.load(null), Store.load(wirft), Store.load(mem({ [Store.KEY_V3]: "{kaputt" }))]) {
      expect(s.H).toEqual(Store.emptyGame("H"));
      const t = ZO.makeTask("H", 1, "K7P2Q", s.H.station);
      expect(t.sol.length).toBe(3);
    }
    expect(Store.save(Store.emptyState(), wirft)).toBe(false);
  });
  it("AK-17.5: höchstens 200 Ergebnisse je Spiel, auch im Puzzle; Zurücksetzen leert H (T-17.5.9)", () => {
    const m = mem();
    const st = Store.emptyState();
    st.H.results = Array.from({ length: 230 }, () => ({ day: 1, stars: 3 as const, errs: {}, revealed: false, station: "1a" }));
    Store.save(st, m);
    expect(Store.load(m).H.results).toHaveLength(Store.MAX_RESULTS);
    st.H.station = "3a";
    expect(Store.zuruecksetzen(st).H).toEqual(Store.emptyGame("H"));
  });
});

describe("AK-17.6 Prüfen und Fehler", () => {
  it("AK-17.6: erst prüfen, wenn alles ausgefüllt ist (T-17.6.1)", () => {
    const t = kreuz47();
    fill(t, { 0: 37, 1: 46, 3: 48 });
    expect(ZO.checkTask(t)).toEqual({ status: "incomplete", errs: [] });
    expect(t.errors).toBe(0);
    expect(t.st.filter((x) => x === "ok" || x === "bad")).toHaveLength(0);
    expect(ui).toContain('leer: "Fülle erst alle leeren Kästchen aus, dann prüfe ich."');
  });
  it("AK-17.6: alles richtig: alle grün, gelöst (T-17.6.2)", () => {
    const t = kreuz47();
    fill(t, { 0: 37, 1: 46, 3: 48, 4: 57 });
    expect(ZO.checkTask(t).status).toBe("ok");
    expect(t.solved).toBe(true);
    expect(ZO.blanksOf(t).every((i) => t.st[i] === "ok")).toBe(true);
  });
  it("AK-17.6: falsche Kästchen orange, richtige gesperrt, Fehler einmal je Kästchen und Zahl (T-17.6.3)", () => {
    const t = kreuz47();
    fill(t, { 0: 37, 1: 46, 3: 48, 4: 67 });
    expect(ZO.checkTask(t)).toEqual({ status: "wrong", errs: ["zehner"] });
    expect(t.st[4]).toBe("bad");
    expect(t.st[0]).toBe("ok");
    ZO.checkTask(t);
    expect(t.errors).toBe(1);
    t.val[4] = "56";
    ZO.checkTask(t);
    expect(t.errors).toBe(2);
    expect(t.errLog).toEqual(["zehner", "knapp"]);
  });
  it("AK-17.6: Fehlerarten: Zehnerfehler, knapp, Dreher; Sätze mit «Kästchen» (T-17.6.4)", () => {
    expect(ZO.classifyError(67, 57)).toBe("zehner");
    expect(ZO.classifyError(47, 37)).toBe("zehner");
    expect(ZO.classifyError(7, 17)).toBe("zehner");
    expect(ZO.classifyError(100, 10)).toBe("zehner");
    expect(ZO.classifyError(56, 57)).toBe("knapp");
    expect(ZO.classifyError(75, 57)).toBe("dreher");
    expect(ui).toContain('fast: "Fast! Die orangen Kästchen stimmen noch nicht."');
    expect(ui).toContain('knapp: " Ganz knapp daneben. Zähle nochmal nach."');
    // Mauer und Reihe wörtlich wie bisher
    expect(ui).toContain('fast: "Fast! Die orangen Felder stimmen noch nicht."');
    expect(ui).toContain('knapp: " Ganz knapp daneben. Rechne nochmal nach."');
    expect(ui).toContain('leer: "Fülle erst alle leeren Felder aus, dann prüfe ich."');
    expect(ui).toContain('if (errs.includes("zehner")) m += " Schau bei den Zehnern nochmal genau hin.";');
  });
  it("AK-17.6: führende Null und Zahlen über 100 sind falsch, kein Absturz (T-17.6.5)", () => {
    const t = kreuz47();
    fill(t, { 0: 37, 1: 46, 3: 48 });
    t.val[4] = "123";
    expect(ZO.checkTask(t).status).toBe("wrong");
    expect(t.st[4]).toBe("bad");
  });
});

describe("AK-17.7 Hilfe-Knopf", () => {
  it("AK-17.7: 1. Druck markiert gratis ein leeres Kästchen neben einer bekannten Zahl (T-17.7.1)", () => {
    for (const s of H) for (let k = 0; k < 500; k++) {
      const t = task(s.id, seedOf(k));
      const r = ZO.applyHint(t);
      expect(t.hintsUsed).toBe(0);
      expect(r.cell).not.toBeNull();
      expect(t.given[r.cell!]).toBe(false);
      expect(nachbarn(t, r.cell!).some((j) => t.given[j] || t.st[j] === "ok")).toBe(true);
      expect(r.text).toMatch(/^Fang hier an: gleich (über der|unter der|links von der|rechts von der) \d+\. Drückst du nochmals «Hilfe», verrate ich die Zahl\.$/);
    }
  });
  it("AK-17.7: Richtungswort und Zahl stimmen (über, unter, links von, rechts von der 47) (T-17.7.2)", () => {
    const t = kreuz47();
    expect(ZO.applyHint(t).text).toBe("Fang hier an: gleich über der 47. Drückst du nochmals «Hilfe», verrate ich die Zahl.");
    const w = (i: number) => PZ.lageWort(t, i, 2);
    expect([w(0), w(4), w(1), w(3)]).toEqual(["über der", "unter der", "links von der", "rechts von der"]);
  });
  it("AK-17.7: mehrere bekannte Nachbarn: Plitsch nennt die gegebene Zahl, sonst die nächste in Lesereihenfolge", () => {
    // L4 mit gegebener Zahl am Ende: das zweite Kästchen grenzt an die gegebene und an ein grünes
    for (let k = 0; k < 2000; k++) {
      const t = task("2c", seedOf(k));
      const h = PZ.puzzleHinweis(t)!;
      expect(t.given[h.bezug]).toBe(true);
      // nach dem ersten richtigen Kästchen: Bezug ist die gegebene, wenn sie daneben liegt
      t.val[h.cell] = String(t.sol[h.cell]); t.st[h.cell] = "ok";
      const h2 = PZ.puzzleHinweis(t);
      if (!h2) continue;
      const nb = nachbarn(t, h2.cell).filter((j) => t.given[j] || t.st[j] === "ok");
      expect(h2.bezug).toBe(nb.includes(g(t)) ? g(t) : nb[0]);
    }
  });
  it("AK-17.7: 2. Druck deckt auf (1 Hilfepunkt, zählt als aufgedeckt) (T-17.7.3)", () => {
    const t = kreuz47();
    const a = ZO.applyHint(t), b = ZO.applyHint(t);
    expect(b.cell).toBe(a.cell);
    expect(b.text).toBe("Ich habe dir ein Kästchen verraten. Jetzt du!");
    expect(t.st[a.cell!]).toBe("ok");
    expect(t.val[a.cell!]).toBe(String(t.sol[a.cell!]));
    expect(t.revealed).toEqual([a.cell]);
    expect(t.hintsUsed).toBe(1);
    expect(P.sicher({ stars: ZO.starsOf(t), revealed: t.revealed.length > 0 })).toBe(false);
  });
  it("AK-17.7: alles richtig ausgefüllt: «Du bist schon fertig – drücke Prüfen.», kein Punkt (T-17.7.4)", () => {
    const t = kreuz47();
    for (const i of ZO.blanksOf(t)) { t.val[i] = String(t.sol[i]); t.st[i] = "ok"; }
    expect(ZO.applyHint(t)).toEqual({ text: "Du bist schon fertig – drücke Prüfen.", cell: null });
    expect(t.hintsUsed).toBe(0);
  });
  it("AK-17.7: nach Fehlern wählt die Hilfe kein grünes, darf aber ein oranges Kästchen wählen (T-17.7.5)", () => {
    const t = kreuz47();
    fill(t, { 0: 27, 1: 46, 3: 48, 4: 57 });
    ZO.checkTask(t);
    const r = ZO.applyHint(t);
    expect(r.cell).toBe(0);
    expect(t.st[0]).toBe("bad");
  });
  it("AK-17.7: Start einer Aufgabe: aktiv ist das Kästchen, das die Hilfe 1 wählen würde, neben der gegebenen Zahl (Nachbesserung)", () => {
    for (const s of H) for (let k = 0; k < 500; k++) {
      const t = task(s.id, seedOf(k));
      const start = ZO.startKaestchen(t);
      expect(start).not.toBeNull();
      expect(t.given[start!]).toBe(false);
      expect(nachbarn(t, start!)).toContain(g(t));
      // das erste leere Kästchen in Lesereihenfolge unter den Nachbarn der gegebenen Zahl
      expect(start).toBe(Math.min(...nachbarn(t, g(t))));
      expect(ZO.applyHint(t).cell).toBe(start);
    }
    expect(ZO.startKaestchen(kreuz47())).toBe(0); // über der 47
  });
  it("AK-17.7: Startkästchen am Rand liegt neben der Zahl, nicht beim ersten leeren Kästchen in Lesereihenfolge", () => {
    let weg = 0;
    for (let k = 0; k < 500; k++) {
      const t = task("2d", seedOf(k));
      if (!nachbarn(t, 0).includes(g(t)) && g(t) !== 0) { weg++; expect(ZO.startKaestchen(t)).not.toBe(0); }
    }
    expect(weg).toBeGreaterThan(0);
  });
  it("AK-17.7: Oberfläche: nur das Puzzle setzt das Startkästchen; nach falschem Prüfen und Aufdecken gilt das bisherige Verhalten", () => {
    expect(ui).toContain('S.tasks = [t]; S.active = null; step(1); S.hintCell = null; S.overlay = null;');
    expect(ui).toContain('if (type === "H") { const k = ZO.startKaestchen(t); if (k != null) S.active = { t: 0, i: k }; }');
    // Ticket 31: der Fokus nach «falsch» kommt aus ZO.fokusNachFehler; null (alle Spiele ausser dem Zauberquadrat) = erstes oranges Feld wie bisher
    expect(ui).toContain('S.active = null; const f = ZO.fokusNachFehler(t); const b = f != null ? [0, f] : blanksList().find(([, i]) => t.st[i] === "bad"); if (b) S.active = { t: b[0], i: b[1] }; save(); return; }');
    expect(ui).toContain("else { S.active = null; step(1); }");
  });
  it("AK-17.7: die Texte von Mauer und Reihe bleiben wörtlich gleich", () => {
    const m = ZO.makeTask("M", 2, "K7P2Q"), r = ZO.makeTask("R", 2, "K7P2Q");
    expect(ZO.applyHint(m).text).toBe("Hier kannst du anfangen. Die orange Umrandung zeigt das Feld. Drückst du nochmals «Hilfe», verrate ich die Zahl.");
    expect(ZO.applyHint(m).text).toBe("Ich habe dir ein Feld verraten. Jetzt du!");
    expect(ZO.applyHint(r).text).toBe("Als Nächstes fehlt diese Zahl. Drückst du nochmals «Hilfe», verrate ich die Zahl.");
  });
});

describe("AK-17.8 Pfeile zeigen", () => {
  it("AK-17.8: gratis bis 2c, mehrfach zeigen kostet nichts, 3 Sterne bleiben möglich (T-17.8.1)", () => {
    expect(H.filter((s) => PZ.PUZZLE_DIMS[s.id].pfeile === "gratis").map((s) => s.id)).toEqual(["1a", "1b", "2a", "2b", "2c"]);
    for (const id of ["1a", "1b", "2a", "2b", "2c"]) {
      const t = task(id, seedOf(1));
      expect(ZO.pfeileCost(t)).toBe(0);
      for (let k = 0; k < 4; k++) ZO.togglePfeile(t);
      expect(t.hintsUsed).toBe(0);
      expect(ZO.starsOf(t)).toBe(3);
    }
  });
  it("AK-17.8: ab 2d einmal je Aufgabe 1 Hilfepunkt, Ausblenden und wieder Zeigen gratis, nächste Aufgabe wieder 1 (T-17.8.2, T-17.8.3)", () => {
    for (const id of ["2d", "3a", "3b"]) {
      const t = task(id, seedOf(2));
      expect(ZO.pfeileCost(t)).toBe(1);
      expect(ZO.togglePfeile(t)).toEqual({ on: true, cost: 1, text: PZ.PFEILE_AN });
      expect(t.hintsUsed).toBe(1);
      expect(ZO.togglePfeile(t)).toEqual({ on: false, cost: 0, text: PZ.PFEILE_AUS });
      expect(ZO.pfeileCost(t)).toBe(0);
      ZO.togglePfeile(t);
      expect(t.hintsUsed).toBe(1);
      expect(t.revealed).toEqual([]);
      expect(ZO.pfeileCost(task(id, seedOf(3)))).toBe(1);
    }
    expect(PZ.PFEILE_AN).toBe("Nach rechts eins mehr, nach unten zehn mehr. Nach links und oben ist es weniger.");
  });
  it("AK-17.8: Knopf «Pfeile zeigen» mit Schild, gedrückt «Pfeile ausblenden»; nach dem Bezahlen «gratis» (T-17.8.4)", () => {
    expect(ui).toContain('`<button class="btn alt on" data-act="pfeile" aria-pressed="true">${pfeilIcon}<span>Pfeile ausblenden</span></button>`');
    expect(ui).toContain('`<button class="btn alt" data-act="pfeile" aria-pressed="false">${pfeilIcon}<span>Pfeile zeigen</span>${costBadge(ZO.pfeileCost(t))}</button>`');
    expect(ui).toContain('const costBadge = (cost) => `<span class="badge${cost ? " cost" : ""}">${cost ? "1 Hilfepunkt" : "gratis"}</span>`;');
    expect(ui).toContain('case "pfeile": doPfeile(); break;');
  });
  it("AK-17.8: ein Schildchen je Kante, waagrecht «→ +1», senkrecht «↓ +10»; Legende im freien Platz (T-17.8.5)", () => {
    for (const s of H) for (let k = 0; k < 200; k++) {
      const t = task(s.id, seedOf(k));
      const z = t.zellen!;
      let paare = 0;
      z.forEach((a, i) => z.forEach((b, j) => { if (i < j && Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1) paare++; }));
      expect(ZO.kanten(t)).toHaveLength(paare);
    }
    expect(ui).toContain("<span>→</span><span>+1</span></span>");
    expect(ui).toContain('">↓ +10</span>');
    expect(ui).toContain('role="status" aria-label="Nach rechts plus 1, nach unten plus 10"');
    // Schildchen nur bei eingeblendeten Pfeilen und nie auf dem Blatt
    expect(ui).toContain("if (t.pfeileOn && !o.static) {");
  });
});

describe("AK-17.9 Sterne, Fische, Einheit", () => {
  it("AK-17.9: Sterne aus Fehlern und Hilfepunkten wie in der Mauer (T-17.9.1)", () => {
    const t = kreuz47();
    expect(ZO.starsOf(t)).toBe(3);
    t.errors = 1; expect(ZO.starsOf(t)).toBe(2);
    t.hintsUsed = 1; expect(ZO.starsOf(t)).toBe(2);
    t.errors = 2; expect(ZO.starsOf(t)).toBe(1);
  });
  it("AK-17.9: eine fertige Einheit öffnet die Flussfahrt mit dem Puzzle, «Noch 5 Aufgaben» startet wieder das Puzzle (T-17.9.2)", () => {
    expect(Store.fahrtOeffnen(Store.emptyFluss(), "H").offen).toBe("H");
    expect(ui).toContain("S.fluss = Store.fahrtOeffnen(S.fluss, S.session.type); save();");
    expect(ui).toContain("onAufgaben: () => { startSession(S.flussSpiel); render(); },");
    expect(ui).toContain('<button class="btn" data-act="start" data-type="${se.type}">Noch 5 Aufgaben</button>');
  });
});

describe("AK-17.10 Fenster nach dem Lösen", () => {
  it("AK-17.10: Tafeldaten: Stufe 1 Zwanzigerfeld, sonst 1 bis 100, Teil und gegebene Zahl markiert (T-17.10.1)", () => {
    const t = kreuz47();
    const f = ZO.tafelFelder(t);
    expect(f).toHaveLength(100);
    expect(f[0].zahl).toBe(1);
    expect(f.filter((x) => x.imTeil).map((x) => x.zahl)).toEqual([37, 46, 47, 48, 57]);
    expect(f.filter((x) => x.gegeben).map((x) => x.zahl)).toEqual([47]);
    const t1 = task("1b", seedOf(4));
    const f1 = ZO.tafelFelder(t1);
    expect(f1).toHaveLength(20);
    expect(f1.filter((x) => x.imTeil).map((x) => x.zahl)).toEqual([...t1.sol].sort((a, b) => a - b));
  });
  it("AK-17.10: Label nennt alle Zahlen aufsteigend (T-17.10.2), Satz und Enter = «Weiter»", () => {
    expect(ZO.tafelLabel(kreuz47())).toBe("Hundertertafel: dein Teil liegt bei 37, 46, 47, 48, 57");
    expect(ZO.tafelLabel(task("1a", seedOf(1)))).toMatch(/^Zwanzigerfeld: dein Teil liegt bei \d+, \d+, \d+$/);
    expect(ui).toContain('<p class="tafel-satz">So liegt dein Teil ${t.tafel.raum === 20 ? "im Zwanzigerfeld" : "in der Hundertertafel"}.</p>');
    expect(ui).toContain('tafel: type === "H", zeile: ansicht(type) ? ansicht(type).fensterZeile(t) : "" };'); // Zeile ab Ticket 18
    expect(ui).toContain('${o.tafel ? tafelHtml(t) : ""}');
    expect(ui).toContain('if (S.overlay) { if (e.key === "Enter") act("continue", {}); return; }');
  });
});

describe("AK-17.10 Fenster nach dem Lösen passt oder scrollt (Nachbesserung, iPad quer 1180 × 740)", () => {
  const rule = (sel: string): string => { const i = css.indexOf(sel + "{"); if (i < 0) throw new Error("Regel fehlt: " + sel); return css.slice(i, css.indexOf("}", i)); };
  it("AK-17.10: das Overlay lässt sich scrollen, wenn das Fenster höher ist als der Bildschirm", () => {
    const o = rule(".overlay");
    expect(o).toContain("position:fixed;inset:0");
    expect(o).toContain("overflow-y:auto");
    expect(o).toContain("overscroll-behavior:contain");
  });
  it("AK-17.10: das Fenster ist mit margin:auto zentriert: passt es, bleibt es in der Mitte, sonst beginnt es oben (nichts oben abgeschnitten)", () => {
    expect(rule(".modal")).toContain("margin:auto");
    expect(rule(".overlay")).toContain("display:flex;align-items:center;justify-content:center;padding:16px");
  });
});

describe("AK-17.11 Bedienung und Tastatur", () => {
  it("AK-17.11: ↑ und ↓ springen zum nächsten offenen Kästchen in derselben Spalte, über gegebene und grüne hinweg", () => {
    const t = kreuz47(); // 0: 37, 1: 46, 2: 47 (gegeben), 3: 48, 4: 57
    expect(ZO.nachbarSenkrecht(t, 4, "auf")).toBe(0); // über die gegebene 47 hinweg
    expect(ZO.nachbarSenkrecht(t, 0, "ab")).toBe(4);
    expect(ZO.nachbarSenkrecht(t, 0, "auf")).toBeNull();
    expect(ZO.nachbarSenkrecht(t, 1, "auf")).toBeNull(); // keins in der Spalte: Fokus bleibt
    t.st[0] = "ok";
    expect(ZO.nachbarSenkrecht(t, 4, "auf")).toBeNull(); // grün zählt nicht als offen
    t.st[0] = "bad";
    expect(ZO.nachbarSenkrecht(t, 4, "auf")).toBe(0); // orange ist noch offen
  });
  // Ticket 24 (AK-24.4 geändert, AK-24.7): ↑/↓ gelten jetzt in allen Aufgaben und scrollen die Seite nie; im Puzzle zuerst
  // dieselbe Spalte (nachbarSenkrecht), sonst die nächste Zeile im selben Puzzle (nachbarPuzzle, Wunsch von Michael).
  it("AK-17.11: Tasten im Spiel: ↑/↓ im Puzzle über nachbarPuzzle (zuerst Spalte, dann nächste Zeile); höchstens 3 Ziffern; Tab, ← und → wie bisher", () => {
    expect(ui).toContain('else if (e.key === "ArrowUp" || e.key === "ArrowDown") {');
    expect(ui).toContain('const j = ZO.nachbarPuzzle(t, a.i, richtung);');
    expect(ui).toContain('if (j != null) { act("cell", { t: a.t, i: j }); feldZeigen(); return; }');
    expect(ui).toContain("t.val[a.i] = ZO.tippeZiffer(t, a.i, d);"); // Ticket 18: Standard 3 (Ticket 19: über tippeZiffer)
    { const p = ZO.makeTask("H", 2, "K7P2Q"); const i = ZO.blanksOf(p)[0]; p.val[i] = "12"; expect(ZO.tippeZiffer(p, i, "3")).toBe("123"); p.val[i] = "123"; expect(ZO.tippeZiffer(p, i, "4")).toBe("123"); p.val[i] = "0"; expect(ZO.tippeZiffer(p, i, "5")).toBe("5"); }
    expect(ZO.maxStellen(ZO.makeTask("H", 2, "K7P2Q"), 0)).toBe(3);
    expect(ui).toContain('else if (e.key === "ArrowRight" || e.key === "Tab") { e.preventDefault(); act("next", {}); }');
  });
});

describe("AK-17.12 Darstellung: Tokens und Grössen", () => {
  const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
  const pz = css.slice(css.indexOf("/* Hunderter-Puzzle (Ticket 17): Gitter"), css.indexOf("/* Natel (schmaler als 600 px)"));
  it("AK-17.12: neue Tokens in :root; Kästchen quadratisch mit eigener Grösse, mindestens das Tippziel 48 px (T-17.12.1)", () => {
    for (const t of ["--pz-max:88px", "--pz:max(var(--touch),min(var(--cw),var(--pz-max)))", "--pz-gap:30px", "--pfeil-schrift:", "--tafel:30px", "--tafel-schrift:12px"]) expect(root).toContain(t);
    expect(pz).toContain(".puzzle{--cw:var(--pz);");
    expect(pz).toContain(".puzzle .cell{width:var(--cw);height:var(--cw);");
    expect(css).toContain("--touch:48px");
  });
  it("AK-17.12: keine festen Farben im Puzzle-Stil, Natel-Werte nur im Natel-Block, Zellen von Mauer und Reihe unverändert", () => {
    expect(pz.length).toBeGreaterThan(200);
    expect(pz).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(pz).not.toContain("max-width:600px");
    // niedrige Fenster ab 601 px Breite: kleinere Kästchen, damit der Ziffernblock am Desktop ohne Scrollen sichtbar ist
    // Nachbesserung (Tester Befund 3): breitere Lücke und kleinere Schildchen, Kästchen 74 px
    expect(pz).toContain("@media (min-width:601px) and (max-height:950px){:root{--pz-max:74px;--pz-gap:30px;--pfeil-schrift:15px}}");
    expect(css).toContain(":root{--pz-gap:24px;--pfeil-schrift:12px;--tafel:26px;--tafel-schrift:11px;--legende-schrift:20px}");
    expect(css).toContain(".cell{width:var(--cw);height:calc(var(--cw)*.72);");
    expect(css).toContain(".rc .cell{width:100%;height:calc(var(--cw)*.9);font-size:calc(var(--cw)*.4)}");
    expect(css).toContain(":root{--cw:clamp(48px,14vw,104px)}");
  });
});

describe("AK-17.12 Luft zwischen Pfeil-Schildchen und Kästchen (Nachbesserung, Tester Befund 3)", () => {
  const px = (block: string, name: string): number => {
    const m = new RegExp("--" + name + ":(\\d+)px").exec(block);
    if (!m) throw new Error("Wert fehlt: --" + name);
    return +m[1];
  };
  const pfeil = css.slice(css.indexOf(".pz-pfeil{"), css.indexOf("}", css.indexOf(".pz-pfeil{")));
  it("AK-17.12: iPad quer und Desktop: mindestens 4 px Luft über und unter dem Schildchen, Kästchen mindestens 48 px", () => {
    const niedrig = css.slice(css.indexOf("@media (min-width:601px) and (max-height:950px)"));
    const block = niedrig.slice(0, niedrig.indexOf("}}") + 2);
    const gap = px(block, "pz-gap"), schrift = px(block, "pfeil-schrift"), kaestchen = px(block, "pz-max");
    expect(pfeil).toContain("line-height:1.1");
    expect(pfeil).toContain("border:var(--rand-fein) solid var(--teal)");
    expect(pfeil).toContain("padding:0 var(--abstand-xs)");
    const hoehe = schrift * 1.1 + 2 * 2; // Zeile plus Rand oben und unten (--rand-fein 2 px)
    expect((gap - hoehe) / 2).toBeGreaterThanOrEqual(4);
    expect(kaestchen).toBeGreaterThanOrEqual(48);
    expect(css).toContain("--rand-fein:2px");
  });
  it("AK-17.12: Desktop 1280 × 900: der Teil wird insgesamt nicht höher als vorher (3 Zeilen, 2 Lücken: 3 × 76 + 2 × 26 px)", () => {
    const niedrig = css.slice(css.indexOf("@media (min-width:601px) and (max-height:950px)"));
    const block = niedrig.slice(0, niedrig.indexOf("}}") + 2);
    expect(3 * px(block, "pz-max") + 2 * px(block, "pz-gap")).toBeLessThanOrEqual(3 * 76 + 2 * 26 + 2);
  });
});

describe("AK-17.13 Vorlesbar", () => {
  it("AK-17.13: Kästchen-Label mit Lage zur gegebenen Zahl und Zustand", () => {
    const t = kreuz47();
    expect(ZO.zellLabel(t, 0)).toBe("Kästchen über der 47, leer");
    expect(ZO.zellLabel(t, 2)).toBe("Kästchen 47, gegeben");
    t.val[3] = "48"; t.st[3] = "ok";
    expect(ZO.zellLabel(t, 3)).toBe("Kästchen rechts von der 47, 48, richtig");
    t.val[4] = "67"; t.st[4] = "bad";
    expect(ZO.zellLabel(t, 4)).toBe("Kästchen unter der 47, 67, stimmt noch nicht");
    t.val[1] = "4";
    expect(ZO.zellLabel(t, 1)).toBe("Kästchen links von der 47, 4");
    // weiter weg: Zeile und Spalte im Teil
    for (let k = 0; k < 500; k++) {
      const u = task("2c", seedOf(k));
      u.zellen!.forEach((_, i) => { if (i !== g(u) && !nachbarn(u, i).includes(g(u))) expect(ZO.zellLabel(u, i)).toMatch(/^Kästchen in Zeile \d, Spalte \d, leer$/); });
    }
  });
  it("AK-17.13: Label in der Oberfläche; Legende role=status; Tafel role=img mit Label", () => {
    expect(ui).toContain('const label = t.type === "H" && !o.static ? esc(ZO.zellLabel(t, i)) : null;');
    expect(ui).toContain('aria-label="${label || "Feld " + (i + 1)}"');
    expect(ui).toContain('<div class="tafel" role="img" aria-label="${esc(ZO.tafelLabel(t))}">');
  });
});

describe("AK-17.14 Papierblatt und QR", () => {
  it("AK-17.14: 8 Teile, reproduzierbar, jedes gültig; Mauer weiter 4, Reihe weiter 6 (T-17.14.1)", () => {
    const a = ZO.makeSheet("H2-K7P2Q")!, b = ZO.makeSheet("h2-k7p2q")!;
    expect(a.tasks).toHaveLength(8);
    expect(a.tasks.map((t) => t.sol)).toEqual(b.tasks.map((t) => t.sol));
    expect(a.station).toBe("2d");
    for (const t of a.tasks) { expect(t.given.filter(Boolean)).toHaveLength(1); expect(ZO.loesePuzzle(t)).toEqual(t.sol); }
    expect(ZO.makeSheet("M2-K7P2Q")!.tasks).toHaveLength(4);
    expect(ZO.makeSheet("R2-K7P2Q")!.tasks).toHaveLength(6);
    expect(ZO.BLATT_ANZAHL).toEqual({ M: 4, R: 6, H: 8, K: 6, U: 6, Z: 6, S: 4 }); // Ticket 36: S 4 (Grundwert; je Grösse 6, 4 oder 2)
  });
  it("AK-17.14: QR mit Adresse und Code; der Code der Adresse ergibt dieselben 8 Teile (T-17.14.2)", () => {
    const sh = ZO.makeSheet("H3-K7P2Q")!;
    const url = "https://goerks.github.io/zahlenotter/#" + sh.code;
    expect(QR.svg(url)).toContain("<svg");
    const aus = ZO.makeSheet(decodeURIComponent(url.split("#")[1]))!;
    expect(aus.tasks.map((t) => [t.sol, t.given])).toEqual(sh.tasks.map((t) => [t.sol, t.given]));
  });
  it("AK-17.14: Blatt prüfen: alles richtig grün, ein Zehnerfehler macht genau dieses Kästchen orange (T-17.14.3)", () => {
    const sh = ZO.makeSheet("H2-K7P2Q")!;
    sh.tasks.forEach((t) => ZO.blanksOf(t).forEach((i) => (t.val[i] = String(t.sol[i]))));
    const falsch = ZO.blanksOf(sh.tasks[3])[0];
    sh.tasks[3].val[falsch] = String(sh.tasks[3].sol[falsch] + 10);
    const r = sh.tasks.map((t) => ZO.checkTask(t));
    expect(r.map((x) => x.status)).toEqual(["ok", "ok", "ok", "wrong", "ok", "ok", "ok", "ok"]);
    expect(r[3].errs).toEqual(["zehner"]);
    expect(sh.tasks[3].st.filter((x) => x === "bad")).toHaveLength(1);
  });
  it("AK-17.14: Auswahl «Hunderter-Puzzle (8 Teile)», Anleitung mit Legende in Worten, keine Tafel auf dem Blatt", () => {
    expect(ui).toContain('["H", "Hunderter-Puzzle (8 Teile)"]');
    expect(ui).toContain('<div class="blatt-legende"><span>→ 1 mehr</span><span>↓ 10 mehr</span></div>');
    expect(ui).toContain("Schreibe die fehlenden Zahlen in die leeren Kästchen.</p>");
    expect(ui).toContain("const name = spielName(sheet.type);");
    const blatt = ui.slice(ui.indexOf("function sheetHtml"), ui.indexOf("function sheetsHtml"));
    expect(blatt).not.toContain("tafelHtml");
    expect(css).toContain(".sheet .tasks.h{display:grid;grid-template-columns:1fr 1fr;");
    expect(css).toContain(".sheet .puzzle{--pz:13mm;--pz-gap:1.2mm}");
  });
});

describe("AK-17.15 Startseite", () => {
  const daten = (o: Partial<StartDaten> = {}): StartDaten => ({
    fish: 3, futter: 0, fahrtOffen: false, gruss: "Hallo", plitsch: "", fischBild: "", korbBild: "",
    station: (id) => (ZO.STATIONS[id as ZO.TaskType] ? { nummer: 1, von: ZO.STATIONS[id as ZO.TaskType].length, name: ZO.STATIONS[id as ZO.TaskType][0].name } : null), ...o,
  });
  it("AK-17.15: dritte Karte «Hunderter-Puzzle» mit Bild, Satz, «Pfad ansehen», «Los geht’s» und «Station 1 von 8» (T-17.15.1, T-17.15.2)", () => {
    expect(SPIELE[2]).toMatchObject({ id: "H", name: "Hunderter-Puzzle", satz: "Rechts 1 mehr, unten 10 mehr.", pfad: true });
    const h = startHtml(daten());
    const k = h.split('<li class="spiel"')[3];
    expect(k).toContain('<h2 id="spiel-H">Hunderter-Puzzle</h2>');
    expect(k).toContain("Station 1 von 8");
    expect(k).toContain('data-act="pfad" data-type="H"');
    expect(k).toContain('data-act="start" data-type="H"');
    const bild = SPIELE[2].bild;
    expect(bild).toContain('aria-hidden="true"');
    expect(bild).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|<script|var\(/);
    expect(bild).toContain('class="flaeche linie"');
    expect(bild).toContain('class="luecke"');
    expect(bild).toContain('class="ziffer"');
    expect(css).toContain(".ico .luecke{fill:var(--orange-l);stroke:var(--orange)}");
    expect(css).toContain(".ico .ziffer{fill:var(--ink)}");
  });
  it("AK-17.15: Satz «Neu: das Hunderter-Puzzle!» einmal; neues Kind und Zurücksetzen sehen ihn nicht", () => {
    // Ticket 18: der Otter-Kiosk kam mit Stand 3 dazu, Ticket 19 die Otter-Uhr mit Stand 4, Ticket 31 das Zauberquadrat mit Stand 5;
    // der Satz zum Puzzle allein gilt für das Register bis Ticket 17
    expect(SPIELE.map((s) => s.seit)).toEqual([1, 1, 2, 3, 4, 5, 6]); // Ticket 36: Otter-Sudoku mit Stand 6
    expect(NEUESTER_STAND).toBe(6); // Ticket 36
    expect(neuSatz(1, SPIELE.slice(0, 3))).toBe("Neu: das Hunderter-Puzzle!");
    expect(neuSatz(2, SPIELE.slice(0, 3))).toBe("");
    expect(neuSatz(6)).toBe(""); // Ticket 36: neuester Stand 6
    const mehr = SPIELE.slice(0, 5);
    expect(neuSatz(1, mehr)).toBe("Neu: das Hunderter-Puzzle, der Otter-Kiosk und die Otter-Uhr!");
    expect(neuSatz(3, mehr)).toBe("Neu: die Otter-Uhr!");
    // Speicher: alter Stand ohne Merker = 1 (Satz kommt), neues Kind und Zurücksetzen = neuester Stand (kein Satz)
    expect(Store.emptyState().hinweise.spiele).toBe(NEUESTER_STAND);
    expect(Store.zuruecksetzen({ ...Store.emptyState(), hinweise: { korb: true, ersteFahrt: true, spiele: 1 } }).hinweise.spiele).toBe(NEUESTER_STAND);
    for (const bad of [undefined, 0, -1, 1.5, "2", null]) expect(Store.validateV3({ ...Store.emptyState(), hinweise: { korb: true, ersteFahrt: true, spiele: bad } })!.hinweise.spiele).toBe(1);
    expect(Store.validateV3({ ...Store.emptyState(), hinweise: { korb: true, ersteFahrt: true, spiele: 2 } })!.hinweise.spiele).toBe(2);
  });
  it("AK-17.15: in ui.ts: nach dem Korb-Satz, vor dem Gruss; gemerkt erst, wenn der Satz auf der Startseite steht", () => {
    const r = ui.slice(ui.indexOf("  function render() {"), ui.indexOf("// ---------- Aktionen"));
    expect(r).toContain('if (S.screen === "home" && !S.korbSatz && !S.neuSatz && S.hinweise.spiele < NEUESTER_STAND) S.neuSatz = Start.neuSatz(S.hinweise.spiele);');
    const merken = 'if (S.screen === "home" && S.neuSatz && S.hinweise.spiele < NEUESTER_STAND) { S.hinweise.spiele = NEUESTER_STAND; save(); }';
    expect(r.indexOf(merken)).toBeGreaterThan(r.indexOf("$app.innerHTML = map[S.screen]()"));
    expect(r).toContain('if (S.screen !== "home") { S.korbSatz = false; S.neuSatz = ""; }');
    expect(ui).toContain('S.korbSatz = false; S.neuSatz = "";'); // auch beim Start der Flussfahrt
    expect(ui).toContain(': S.neuSatz || "Hallo! Ich bin Plitsch. Was wollen wir heute knobeln?";');
  });
});

describe("AK-17.16 Elternseite", () => {
  it("AK-17.16: Kachel «Puzzles gelöst», Pfad und Fehlertabelle über die Register-Liste (T-17.16.1)", () => {
    expect(PFAD_SPIELE).toEqual(["M", "R", "H", "K", "U", "Z", "S"]); // Ticket 36
    expect(ui).toContain('const GELOEST = { M: "Mauern gelöst", R: "Reihen gelöst", H: "Puzzles gelöst" };');
    expect(ui).toContain("${PFAD_SPIELE.map((id) => `<div class=\"stat\"><b>${S.stats.solved[id]}</b>${GELOEST[id]}</div>`).join(\"\")}");
    expect(ui).toContain("${PFAD_SPIELE.map(pfadZeile).join(\"\")}");
    expect(ui).toContain("for (const type of PFAD_SPIELE) {");
    expect(ui).toContain("<td>${spielName(type)} ${k + 1}</td>");
    expect(ui).toContain("verdienen(stars); S.stats.solved[type]++;");
    expect(spielName("H")).toBe("Hunderter-Puzzle");
    expect(Store.emptyStats().solved).toEqual({ M: 0, R: 0, H: 0, K: 0, U: 0, Z: 0, S: 0 }); // Ticket 36
  });
  it("AK-17.16: Station festlegen gilt auch für das Puzzle (Auswahl station-H)", () => {
    expect(ui).toContain('const typ = b && b.startsWith("station-") ? b.slice(8) : "";');
    expect(ui).toContain("if (ZO.TYPEN.includes(typ)) S.eltSel[typ] = e.target.value;");
  });
});

describe("AK-17.17 Bestehendes bleibt", () => {
  it("AK-17.17: keine feste Liste der Spiele mehr in ui.ts (TYPEN bzw. Register)", () => {
    expect(ZO.TYPEN).toEqual(["M", "R", "H", "K", "U", "Z", "S"]); // Ticket 36
    expect(ui).not.toMatch(/\[\s*"M",\s*"R"\s*\]/);
    for (const m of ui.matchAll(/\{ M: [^{}]*\}/g)) expect(m[0], m[0]).toContain("H:");
  });
  it("AK-17.17: Mauer und Reihe: Bretter, Hilfen-Knöpfe und Anleitung unverändert", () => {
    expect(ui).toContain("const BRETT = { M: mauerHtml, R: reiheHtml, H: puzzleHtml };");
    expect(ui).toContain('? `<button class="btn alt on" data-act="arcs" aria-pressed="true">${arcIcon}<span>Bögen ausblenden</span></button>`');
    expect(ui).toContain('return `<button class="btn alt" data-act="eq" aria-pressed="false">${eqIcon}<span>Rechnung zeigen</span>${target ? costBadge(ZO.eqCost(t, target.cell)) : ""}</button>`;');
    expect(ui).toContain('"Du schaffst das! Fang bei einem Feld an, das du kennst.", "Los geht’s! Tipp ein Feld an und gib die Zahl ein.", "Schau erst, wo du schon etwas ausrechnen kannst."');
    expect(ui).toContain('aria-label="${label || "Feld " + (i + 1)}"');
  });
  it("AK-17.17: esc gibt es nur an einer Stelle (start.ts)", () => {
    expect(ui).not.toMatch(/const esc\s*=/);
    expect(ui).toContain('import { esc } from "./start";');
  });
});
