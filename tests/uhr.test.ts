// Otter-Uhr (Ticket 19): Generator, Stationen, Zeiger, Zeitspanne, Antwortregeln, Eingabe, Prüfen, Sätze, Hilfen, Band, Codes,
// Speicher, Startseite, Elternseite, Papierblatt, Pfeiltasten, Darstellung. Testnamen tragen die Nummer des Abnahmekriteriums
// (AK-19.n) und, wo vorhanden, des Testfalls (T-19.n.m) aus «Tester: Testfälle Otter-Uhr».
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import * as ZO from "../src/logic";
import * as UH from "../src/uhr";
import * as UU from "../src/uhr-ui";
import * as Store from "../src/storage";
import * as P from "../src/progress";
import * as Pfad from "../src/pfad";
import { ANSICHT, ALTE_WEICHEN } from "../src/spielansicht";
import { SPIELE, NEUESTER_STAND, PFAD_SPIELE, spielName } from "../src/spiele";
import { neuSatz, startHtml } from "../src/start";
import { feldSenkrecht } from "../src/navigation";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const uhrSrc = readFileSync(new URL("../src/uhr.ts", import.meta.url), "utf8");
const uhrUiSrc = readFileSync(new URL("../src/uhr-ui.ts", import.meta.url), "utf8");
const cssRoh = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const css = cssRoh.replace(/\s+/g, " ");

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => { const r = ZO.rngFrom("uh" + k); return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(""); };
const N = 1500;
const ST = ZO.STATIONS.U;
const task = (station: string, seed: string) => ZO.makeTask("U", +station[0] as ZO.Level, seed, station);
const cache: Record<string, ZO.Task[]> = {};
const aufgaben = (station: string) => (cache[station] ||= Array.from({ length: N }, (_, k) => task(station, seedOf(k))));
const uh = (t: ZO.Task) => t.uhr!;
/** Aufgabe mit fester Zeit (für Prüfen, Sätze, Hilfen) */
function mit(station: string, pred: (t: ZO.Task) => boolean): ZO.Task {
  for (let k = 0; k < 20000; k++) { const t = task(station, seedOf(k)); if (pred(t)) return t; }
  throw new Error("keine passende Aufgabe in " + station);
}
const zeit = (station: string, h: number, m: number) => mit(station, (t) => uh(t).h === h && uh(t).m === m);
const tippen = (t: ZO.Task, a: string, b?: string) => { if (t.st[0] !== "ok") t.val[0] = a; if (b !== undefined && t.st[1] !== "ok") t.val[1] = b; };
const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
// Winkel unabhängig vom Generator nachgerechnet
const winkel = (h: number, m: number) => ({ s: (h % 12) * 30 + m / 2, m: m * 6 });
const abstand = (h: number, m: number) => { const w = winkel(h, m); const d = Math.abs(w.s - w.m) % 360; return Math.min(d, 360 - d); };
const erlaubt = (h: number, m: number) => [0, 15, 30, 45].includes(m) || abstand(h, m) >= 12;
const dauer = (a: UH.Zeit, b: UH.Zeit) => ((((b.h % 12) * 60 + b.m) - ((a.h % 12) * 60 + a.m)) % 720 + 720) % 720;

afterEach(() => vi.restoreAllMocks());

/** Erwartung je Station, aus dem technischen Entwurf (Abschnitt 3) abgeleitet */
const ERWARTET: Record<string, { art: "ablesen" | "spanne"; minuten: number[]; spanne?: "gleich" | "ueber"; standard?: boolean }> = {
  "1a": { art: "ablesen", minuten: [0] },
  "1b": { art: "ablesen", minuten: [30] },
  "1c": { art: "ablesen", minuten: [0, 30] },
  "1d": { art: "ablesen", minuten: [0, 15, 30, 45], standard: true },
  "2a": { art: "ablesen", minuten: [5, 10, 15, 20, 25, 30] },
  "2b": { art: "ablesen", minuten: [35, 40, 45, 50, 55] },
  "2c": { art: "ablesen", minuten: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], standard: true },
  "3a": { art: "ablesen", minuten: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] },
  "3b": { art: "ablesen", minuten: Array.from({ length: 60 }, (_, k) => k) },
  "3c": { art: "spanne", minuten: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], spanne: "gleich" },
  "3d": { art: "spanne", minuten: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], spanne: "ueber", standard: true },
};
/** Alle gültigen Aufgaben je Station, unabhängig aufgezählt */
function soll(station: string): string[] {
  const e = ERWARTET[station], out: string[] = [];
  for (let h = 1; h <= 12; h++) for (const m of e.minuten) {
    if (!erlaubt(h, m)) continue;
    if (e.art === "ablesen") { out.push(`a${h}:${m}`); continue; }
    for (let d = 10; d <= 55; d += 5) {
      const ende = m + d, h2 = ende >= 60 ? (h % 12) + 1 : h, m2 = ende % 60;
      if (e.spanne === "gleich" && ende > 60) continue;
      if (e.spanne === "ueber" && (ende <= 60)) continue;
      if (!erlaubt(h2, m2)) continue;
      out.push(`s${h}:${m}-${h2}:${m2}`);
    }
  }
  return out;
}

describe("AK-19.1 Generator", () => {
  it("AK-19.1: gleicher Code ergibt dieselbe Aufgabe (Zeit, Zeitpaar, Lösung, Startsatz) (T-19.1.1)", () => {
    for (const s of ST) for (let k = 0; k < 50; k++) {
      const a = task(s.id, seedOf(k)), b = task(s.id, seedOf(k));
      expect(b).toEqual(a);
      expect(UU.startSatz(b, k)).toBe(UU.startSatz(a, k));
    }
  });
  it("AK-19.1: kein Zufall ausserhalb des Seeds, auch die Darstellung hängt nur am Seed (T-19.1.2)", () => {
    const spy = vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Math.random"); });
    for (const s of ST) {
      const t = task(s.id, "K7P2Q");
      const h1 = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null }), h2 = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
      expect(h2).toBe(h1);
      expect(UU.brettHtml(t, 0, { static: true }, { aktiv: null, hinweis: null })).toContain("uhr");
    }
    expect(spy).not.toHaveBeenCalled();
  });
  it("AK-19.1: Stunde ganzzahlig 1 bis 12, Minuten 0 bis 59 (T-19.1.3)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const u = uh(t);
      for (const z of u.art === "spanne" ? [u.von!, u.bis!] : [{ h: u.h, m: u.m }]) {
        expect(Number.isInteger(z.h) && z.h >= 1 && z.h <= 12).toBe(true);
        expect(Number.isInteger(z.m) && z.m >= 0 && z.m <= 59).toBe(true);
      }
    }
  });
  it("AK-19.1: ungültige Eingaben stürzen nicht ab, unbekannte Station nimmt die Standard-Station (T-19.1.4)", () => {
    expect(ZO.makeTask("U", 2, "ABCDE", "9z").station).toBe("2c");
    expect(ZO.makeTask("U", 3, "ABCDE", "3x").station).toBe("3d");
    expect(ZO.makeTask("U", 1, "").station).toBe("1d");
    expect(ZO.makeTask("U", 2, "ABCDE", "9z").sol).toEqual(ZO.makeTask("U", 2, "ABCDE").sol);
  });
  it("AK-19.1: Wächter der Schnittstelle: U hat LOGIK und ANSICHT, in ui.ts steht kein «U», uhr.ts importiert aus logic.ts nur Typen (T-19.1.5)", () => {
    expect(ZO.LOGIK.U).toBeDefined();
    expect(ANSICHT.U).toBeDefined();
    expect(ALTE_WEICHEN).not.toContain("U");
    expect(ui).not.toContain('"U"');
    expect(ui).not.toMatch(/\bU:/);
    expect(uhrSrc).toContain('import type { ErrorKind, HintResult, Rng, SpielLogik, Task } from "./logic";');
    expect(uhrSrc).not.toMatch(/^import \{[^}]*\} from "\.\/logic"/m);
    const logic = readFileSync(new URL("../src/logic.ts", import.meta.url), "utf8");
    expect(logic).not.toMatch(/from "\.\/(uhr-ui|kiosk-ui|spielansicht|ui|start)"/);
  });
});

describe("AK-19.2 Stationen und Raster", () => {
  it("AK-19.2: 11 Stationen 1a bis 1d, 2a bis 2c, 3a bis 3d; höchstens 4 je Klasse, genau eine Standard-Station je Klasse (1d, 2c, 3d) (T-19.2.5)", () => {
    expect(ST.map((s) => s.id)).toEqual(Object.keys(ERWARTET));
    for (const k of [1, 2, 3]) {
      const z = ST.filter((s) => s.level === k);
      expect(z.length).toBeLessThanOrEqual(4);
      expect(z.filter((s) => s.standard)).toHaveLength(1);
    }
    expect(ST.filter((s) => s.standard).map((s) => s.id)).toEqual(["1d", "2c", "3d"]);
    expect(Pfad.zeilen("U").map((z) => z.length)).toEqual([4, 3, 4]);
  });
  it("AK-19.2: Namen deutsch, ohne Sprechweise («Viertel ab», «halb», «vor») (T-19.2.5, Klärung 5. Dezember 2026)", () => {
    for (const s of ST) { expect(s.name.trim().length).toBeGreaterThan(3); expect(s.name).not.toMatch(/Viertel (ab|vor)|halb |\bvor\b|\bab\b/); }
    expect(ST.slice(0, 4).map((s) => s.name)).toEqual(["Volle Stunden", "Halbe Stunden", "Volle und halbe", "Alle Viertel"]);
  });
  it("AK-19.2: Station 3a heisst «Fünfer ohne Band»; ID, Standard und Raster bleiben (Entscheid 7. Dezember 2026)", () => {
    const a = ZO.stationInfo("U", "3a")!;
    expect(a.name).toBe("Fünfer ohne Band");
    expect(a.standard).toBe(false); expect(a.level).toBe(3);
    expect(ST.map((s) => s.name)).not.toContain("Fünfer, Minuten kosten");
  });
  it("AK-19.2: je Station nur das Raster der Tabelle, Art Ablesen bzw. Zeitspanne (T-19.2.2)", () => {
    for (const s of ST) {
      const e = ERWARTET[s.id];
      for (const t of aufgaben(s.id)) {
        const u = uh(t);
        expect(u.art, s.id).toBe(e.art);
        for (const z of u.art === "spanne" ? [u.von!, u.bis!] : [{ h: u.h, m: u.m }]) expect(e.minuten.includes(z.m) || (e.art === "spanne" && z.m === 0), s.id + " " + z.m).toBe(true);
      }
    }
  });
  it("AK-19.2: Klasse 1 nur 0, 15, 30, 45; volle, halbe und Viertelstunden kommen vor; keine Zeitspanne (T-19.2.1)", () => {
    const m = new Set<number>();
    for (const s of ST.filter((x) => x.level === 1)) for (const t of aufgaben(s.id)) { expect(uh(t).art).toBe("ablesen"); m.add(uh(t).m); }
    expect([...m].sort((a, b) => a - b)).toEqual([0, 15, 30, 45]);
  });
  it("AK-19.2: Klasse 2 nie Einzelminuten, Fünfer ausserhalb der Viertel kommen vor (T-19.2.3)", () => {
    const m = new Set<number>();
    for (const s of ST.filter((x) => x.level === 2)) for (const t of aufgaben(s.id)) { expect(uh(t).m % 5).toBe(0); m.add(uh(t).m); }
    for (const x of [5, 10, 20, 25, 35, 40, 50, 55]) expect(m.has(x), String(x)).toBe(true);
  });
  it("AK-19.2: Klasse 3 Einzelminuten und Zeitspannen kommen vor (T-19.2.4)", () => {
    expect(aufgaben("3b").some((t) => uh(t).m % 5 !== 0)).toBe(true);
    expect(ST.filter((x) => x.level === 3).some((s) => ERWARTET[s.id].art === "spanne")).toBe(true);
  });
  it("AK-19.2: eine Stellschraube je Schritt, mit den benannten Ausnahmen (Klassenwechsel, neue Art 3b → 3c) (TE Abschnitt 3)", () => {
    const schrauben = (id: string) => { const d = UH.UHR_DIMS[id]; return [d.art, d.minuten.join(","), d.spanne || "", +id[0] >= 3 ? "kostet" : "gratis"]; };
    for (let i = 1; i < ST.length; i++) {
      const a = schrauben(ST[i - 1].id), b = schrauben(ST[i].id);
      const n = a.filter((x, k) => x !== b[k]).length;
      const ausnahme = ST[i - 1].level !== ST[i].level || (ST[i - 1].id === "3b" && ST[i].id === "3c");
      if (!ausnahme) expect(n, ST[i - 1].id + " → " + ST[i].id).toBe(1);
    }
    // 2c → 3a ändert nur die Kosten von «Minuten zeigen»
    expect(UH.UHR_DIMS["2c"]).toEqual(UH.UHR_DIMS["3a"]);
  });
});

describe("AK-19.3 Zeiger eindeutig", () => {
  it("AK-19.3: Winkel nach der Formel: 3 : 45 → 112,5° / 270°, 4 : 00 → 120° / 0°, 12 : 30 → 15° / 180°, 7 : 38 → 229° / 228° (T-19.3.1)", () => {
    expect(UH.zeigerWinkel(3, 45)).toEqual({ stunde: 112.5, minute: 270 });
    expect(UH.zeigerWinkel(4, 0)).toEqual({ stunde: 120, minute: 0 });
    expect(UH.zeigerWinkel(12, 30)).toEqual({ stunde: 15, minute: 180 });
    expect(UH.zeigerWinkel(7, 38)).toEqual({ stunde: 229, minute: 228 });
    // im SVG steht genau dieser Winkel
    const svg = UU.uhrSvg(3, 45);
    expect(svg).toContain('class="u-zh" transform="rotate(112.5)"');
    expect(svg).toContain('class="u-zm" transform="rotate(270)"');
  });
  it("AK-19.3: Stundenzeiger zwischen den Zahlen, bei :00 genau auf der Zahl, bei :45 näher bei der nächsten (T-19.3.2)", () => {
    for (const s of ST.filter((x) => ERWARTET[x.id].art === "ablesen")) for (const t of aufgaben(s.id)) {
      const { h, m } = uh(t), w = UH.zeigerWinkel(h, m).stunde, a = (h % 12) * 30;
      if (m === 0) expect(w).toBe(a);
      else { expect(w).toBeGreaterThan(a); expect(w).toBeLessThan(a + 30); }
      if (m === 45) expect(w - a).toBeGreaterThan(15);
    }
  });
  it("AK-19.3: Abstand der Zeiger ≥ 12° auf jeder Uhr, ausser volle Stunden und Viertel (Entscheid 5. Dezember 2026) (T-19.3.3)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const u = uh(t);
      for (const z of u.art === "spanne" ? [u.von!, u.bis!] : [{ h: u.h, m: u.m }]) expect(erlaubt(z.h, z.m), s.id + " " + z.h + ":" + z.m).toBe(true);
    }
    // die Ausnahmen kommen vor, die übrigen knappen Zeiten nicht
    const alle = new Set([...aufgaben("1a"), ...aufgaben("1d"), ...aufgaben("3b")].map((t) => uh(t).h + ":" + uh(t).m));
    for (const z of ["12:0", "3:15", "8:45"]) expect(alle.has(z), z).toBe(true);
    for (const z of ["7:38", "6:33", "9:49", "9:50", "1:5"]) expect(alle.has(z), z).toBe(false);
    for (const [h, m] of [[7, 38], [6, 33], [9, 49], [1, 5]]) expect(UH.zeitErlaubt(h, m)).toBe(false);
  });
  it("AK-19.3: jede gültige Zeit kommt vor (Vielfalt), Zahl der Aufgaben je Station unabhängig nachgerechnet (T-19.3.4)", () => {
    for (const s of ST) {
      const erwartet = soll(s.id);
      expect(UH.gueltigeAufgaben(s.id).length, s.id).toBe(erwartet.length);
      expect(new Set(UH.gueltigeAufgaben(s.id).map((a) => UH.schluesselUhr({ art: ERWARTET[s.id].art, h: a.bis.h, m: a.bis.m, von: a.von, bis: a.bis, hilfe: { stunde: false, fuenfer: false, band: false, bandBezahlt: false } }))))
        .toEqual(new Set(erwartet));
      if (erwartet.length <= 150) expect(new Set(aufgaben(s.id).map((t) => ZO.aufgabenSchluessel(t))).size, s.id).toBe(erwartet.length);
    }
    expect(UH.gueltigeAufgaben("1a")).toHaveLength(12);
  });
  it("AK-19.3: Löser: aus den Winkeln ergibt sich genau die Lösung (eindeutig ablesbar)", () => {
    for (const s of ST.filter((x) => ERWARTET[x.id].art === "ablesen")) for (const t of aufgaben(s.id)) expect(UH.leseUhr(UH.zeigerWinkel(uh(t).h, uh(t).m))).toEqual({ h: t.sol[0], m: t.sol[1] });
  });
  it("AK-19.3: Minutenzeiger im Bereich der Zahlen eine dünne Nadel (Breite 2), aussen die Spitze; gleich auf dem Papier (Nachbesserung 7. Dezember 2026)", () => {
    const pts = [...UU.ZEIGER_MINUTE.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
    // Zahlen stehen bei r = 64 (Schrift 22): die Nadel deckt r = 50 bis 78 ganz ab
    const breite = (r: number) => { // Breite des Umrisses auf Höhe y = -r (rechte Seite, linear zwischen den Ecken)
      const rechts = pts.filter(([x]) => x >= 0).sort((a, b) => b[1] - a[1]);
      for (let k = 0; k < rechts.length - 1; k++) { const [x0, y0] = rechts[k], [x1, y1] = rechts[k + 1]; if (-r <= y0 && -r >= y1) return 2 * (x0 + ((-r - y0) / (y1 - y0)) * (x1 - x0)); }
      return 0;
    };
    for (let r = UU.NADEL_VON; r <= UU.NADEL_BIS; r += 1) expect(breite(r), "r=" + r).toBeLessThanOrEqual(2);
    expect(UU.NADEL_VON).toBeLessThanOrEqual(64 - 11); expect(UU.NADEL_BIS).toBeGreaterThanOrEqual(64 + 11);
    expect(breite(20)).toBeGreaterThan(5); expect(breite(80)).toBeGreaterThan(5); // innen und aussen wie vorher
    expect(Math.min(...pts.map(([, y]) => y))).toBe(-86);
    // links und rechts gleich
    for (const [x, y] of pts) expect(pts.some(([a, b]) => a === -x && b === y)).toBe(true);
    // Bildschirm und Papier benutzen denselben Umriss
    expect(UU.uhrSvg(3, 45, { druck: true })).toContain(`d="${UU.ZEIGER_MINUTE}"`);
    expect(UU.uhrSvg(3, 45)).toContain(`d="${UU.ZEIGER_MINUTE}"`);
  });
  it("AK-19.3: Darstellung: Stundenzeiger kürzer und breiter, Minutenzeiger zuoberst, Zahlen 1 bis 12, 60 Striche, davon 12 dick (T-19.3.5)", () => {
    expect(UU.ZEIGER_STUNDE).toContain("-47"); expect(UU.ZEIGER_MINUTE).toContain("-86");
    expect(UU.ZEIGER_STUNDE).toContain("6.5"); expect(UU.ZEIGER_MINUTE).toContain("3.4");
    const svg = UU.uhrSvg(3, 45);
    expect(svg.indexOf('class="u-zm"')).toBeGreaterThan(svg.indexOf('class="u-zh"'));
    expect((svg.match(/class="u-zahl"/g) || []).length).toBe(12);
    for (let n = 1; n <= 12; n++) expect(svg).toContain(`>${n}</text>`);
    expect(svg).not.toMatch(/>(I|V|X)+</);
    expect((svg.match(/class="u-strich"/g) || []).length).toBe(12);
    expect((svg.match(/class="u-strich-fein"/g) || []).length).toBe(48);
    // auch auf dem Papier liegt der Minutenzeiger oben
    const druck = UU.uhrSvg(3, 15, { druck: true });
    expect(druck.indexOf('class="u-zm"')).toBeGreaterThan(druck.indexOf('class="u-zh"'));
  });
});

describe("AK-19.4 Zeitspanne", () => {
  it("AK-19.4: Spanne unabhängig nachgerechnet, 10 bis 55 Minuten, Fünferschritte, nie 60 (T-19.4.1, T-19.4.4)", () => {
    for (const s of ["3c", "3d"]) for (const t of aufgaben(s)) {
      const u = uh(t), d = dauer(u.von!, u.bis!);
      expect(t.sol).toEqual([d]);
      expect(d % 5).toBe(0); expect(d).toBeGreaterThanOrEqual(10); expect(d).toBeLessThanOrEqual(55);
      expect(u.von!.m % 5).toBe(0); expect(u.bis!.m % 5).toBe(0);
    }
    expect(UH.spanneMinuten({ h: 12, m: 50 }, { h: 1, m: 10 })).toBe(20);
  });
  it("AK-19.4: «gleiche Stunde»: gleiche Stunde oder Ende genau zur nächsten vollen Stunde (T-19.4.2)", () => {
    let voll = 0;
    for (const t of aufgaben("3c")) {
      const u = uh(t);
      if (u.bis!.h === u.von!.h) expect(u.bis!.m).toBeGreaterThan(u.von!.m);
      else { expect(u.bis!.h).toBe((u.von!.h % 12) + 1); expect(u.bis!.m).toBe(0); voll++; }
    }
    expect(voll).toBeGreaterThan(0);
  });
  it("AK-19.4: «über die volle Stunde»: Ende in der nächsten Stunde mit Minuten > 0, auch 12 → 1 (T-19.4.3)", () => {
    let zwoelf = 0;
    for (const t of aufgaben("3d")) {
      const u = uh(t);
      expect(u.bis!.h).toBe((u.von!.h % 12) + 1);
      expect(u.bis!.m).toBeGreaterThan(0);
      expect(u.bis!.m).toBeLessThan(u.von!.m);
      if (u.von!.h === 12) zwoelf++;
    }
    expect(zwoelf).toBeGreaterThan(0);
  });
  it("AK-19.4: genau ein Feld «Minuten», Antwort passt in 2 Ziffern; zwei Uhren mit den Zeiten in Ziffern darunter (T-19.4.5)", () => {
    const t = mit("3c", (x) => uh(x).von!.h === 9 && uh(x).von!.m === 15 && uh(x).bis!.m === 40);
    expect(t.sol).toHaveLength(1); expect(t.given).toEqual([false]);
    const h = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect((h.match(/<svg class="uhr"/g) || []).length).toBe(2);
    expect(h).toContain("<span>von</span>9 : 15");
    expect(h).toContain("<span>bis</span>9 : 40");
    expect(h).toContain('aria-label="Minuten"');
    expect((h.match(/data-act="cell"/g) || []).length).toBe(1);
  });
});

describe("AK-19.5 Antwortregeln", () => {
  it("AK-19.5: Lösung 3 : 45: Stunde 3 und 15 richtig, 4, 2, 9, 0, 24, 27 falsch (T-19.5.1)", () => {
    const t = zeit("1d", 3, 45);
    for (const v of [3, 15]) expect(UH.richtig(t, 0, v), String(v)).toBe(true);
    for (const v of [4, 2, 9, 0, 24, 27]) expect(UH.richtig(t, 0, v), String(v)).toBe(false);
  });
  it("AK-19.5: Lösung 12 : 30: 12 und 0 richtig, 24 falsch; Lösung 1 : 15: 1 und 13 richtig, 0 und 12 falsch (T-19.5.2, T-19.5.3)", () => {
    const t = zeit("1d", 12, 30);
    expect(UH.richtig(t, 0, 12)).toBe(true); expect(UH.richtig(t, 0, 0)).toBe(true); expect(UH.richtig(t, 0, 24)).toBe(false);
    const u = zeit("1d", 1, 15);
    expect(UH.richtig(u, 0, 1)).toBe(true); expect(UH.richtig(u, 0, 13)).toBe(true);
    expect(UH.richtig(u, 0, 0)).toBe(false); expect(UH.richtig(u, 0, 12)).toBe(false);
  });
  it("AK-19.5: Minuten nur genau; «0» und «00» gelten gleich; nach «richtig» zwei Stellen («05», «00») (T-19.5.4)", () => {
    const t = zeit("2a", 4, 5);
    tippen(t, "4", "5"); expect(ZO.checkTask(t).status).toBe("ok");
    expect(UU.feldText(t, 1)).toBe("05");
    expect(UU.brettHtml(t, 0, {}, { aktiv: null, hinweis: null })).toContain('aria-label="Minuten: 05">05<');
    const u = zeit("1d", 6, 0);
    tippen(u, "6", "0"); expect(ZO.checkTask(u).status).toBe("ok");
    expect(UU.feldText(u, 1)).toBe("00");
    // seit 7. Dezember 2026 (Wunsch von Michael) behält die Uhr eine führende Null: «0», «0» ergibt «00» (AK-19.6)
    const d = ui.slice(ui.indexOf("  function digit(d) {"), ui.indexOf("  function backspace() {"));
    expect(d).toContain("t.val[a.i] = ZO.tippeZiffer(t, a.i, d);");
    expect(Number("00")).toBe(0);
  });
  it("AK-19.5: 3 und 15 erzeugen keinen Fehler und keinen Eintrag in seen; die Stunde bleibt wie eingetippt (T-19.5.5)", () => {
    const t = zeit("1d", 3, 15);
    tippen(t, "15", "15");
    expect(ZO.checkTask(t).status).toBe("ok");
    expect(t.errors).toBe(0); expect(t.seen).toEqual({});
    expect(UU.feldText(t, 0)).toBe("15");
  });
  it("AK-19.5: die Erweiterung der Prüfung lässt Mauer, Reihe, Puzzle und Kiosk unverändert (T-19.5.6)", () => {
    for (const ty of ["M", "R", "H", "K"] as const) expect(ZO.LOGIK[ty]?.richtig).toBeUndefined();
    const logic = readFileSync(new URL("../src/logic.ts", import.meta.url), "utf8");
    expect(logic).toContain("if (logik?.richtig ? logik.richtig(t, i, v) : v === t.sol[i]) t.st[i] = \"ok\";");
  });
});

describe("AK-19.6 Eingabe", () => {
  it("AK-19.6: je Feld höchstens 2 Ziffern, eine dritte wird nicht angenommen, kein Sprung; in ui.ts fragt digit() nur maxStellen (T-19.6.1)", () => {
    const t = zeit("1d", 3, 45);
    expect(ZO.maxStellen(t, 0)).toBe(2); expect(ZO.maxStellen(t, 1)).toBe(2);
    expect(ZO.maxStellen(mit("3c", () => true), 0)).toBe(2);
    expect(ui).toContain("t.val[a.i] = ZO.tippeZiffer(t, a.i, d);");
  });
  // Wunsch von Michael (7. Dezember 2026, Ticket 19): «Bei den minuten sollen zwei 00 als eingabe möglich sein, also bei stdunden und minuten je zwei zahlen»
  const tipp = (t: ZO.Task, i: number, ...ziffern: string[]) => { for (const z of ziffern) t.val[i] = ZO.tippeZiffer(t, i, z); return t.val[i]; };
  it("AK-19.6: Minuten «00», «03», «05» und Stunde «03» lassen sich tippen; die Anzeige behält, was das Kind tippt", () => {
    const t = zeit("1d", 6, 0);
    expect(tipp(t, 1, "0", "0")).toBe("00");
    expect(UU.feldText(t, 1)).toBe("00");
    expect(UU.brettHtml(t, 0, {}, { aktiv: null, hinweis: null })).toContain(">00<");
    t.val[1] = ""; expect(tipp(t, 1, "0", "3")).toBe("03");
    t.val[1] = ""; expect(tipp(t, 1, "0", "5")).toBe("05");
    expect(tipp(t, 0, "0", "3")).toBe("03");
    expect(UU.feldText(t, 0)).toBe("03");
  });
  it("AK-19.6: ein drittes Zeichen geht nicht, auch nicht nach «00» oder «05»; Rücktaste lässt «0» stehen", () => {
    const t = zeit("2a", 4, 5);
    expect(tipp(t, 1, "0", "0", "7")).toBe("00");
    t.val[1] = ""; expect(tipp(t, 1, "0", "5", "5")).toBe("05");
    expect(tipp(t, 0, "1", "2", "3")).toBe("12");
    t.val[1] = "05"; t.val[1] = t.val[1].slice(0, -1); expect(t.val[1]).toBe("0"); expect(tipp(t, 1, "0")).toBe("00");
  });
  it("AK-19.6: auch die Zeitspanne nimmt zwei Ziffern mit führender Null; Mauer, Reihe, Puzzle und Kiosk ersetzen die «0» wie bisher", () => {
    const sp = mit("3c", () => true);
    const i = ZO.blanksOf(sp)[0];
    expect(tipp(sp, i, "0", "5")).toBe("05");
    sp.val[i] = ""; expect(tipp(sp, i, "0", "0", "1")).toBe("00");
    for (const ty of ["M", "R", "H"] as const) {
      const a = ZO.makeTask(ty, 2, "K7P2Q"); const j = ZO.blanksOf(a)[0];
      expect(tipp(a, j, "0", "3"), ty).toBe("3");
      expect(ZO.LOGIK[ty]?.fuehrendeNull).toBeUndefined();
    }
    const k = ZO.makeTask("K", 2, "K7P2Q", "2c");
    expect(tipp(k, 1, "0", "5")).toBe("5");
  });
  it("AK-19.5: «00» bei voller Stunde ist richtig, «0» weiter auch; «05» bei 5 Minuten richtig; «03» als Stunde wie 3", () => {
    for (const m of ["00", "0"]) { const t = zeit("1d", 6, 0); t.val[0] = "6"; t.val[1] = m; expect(ZO.vorpruefung(t)).toBeNull(); expect(ZO.checkTask(t).status, m).toBe("ok"); expect(t.errors).toBe(0); }
    const f = zeit("2a", 4, 5); f.val[0] = "04"; f.val[1] = "05";
    expect(ZO.vorpruefung(f)).toBeNull(); expect(ZO.checkTask(f).status).toBe("ok");
    expect(UU.feldText(f, 0)).toBe("04"); expect(UU.feldText(f, 1)).toBe("05");
    const g = zeit("1d", 3, 15); g.val[0] = "03"; g.val[1] = "00";
    expect(ZO.checkTask(g).status).toBe("wrong"); expect(g.st).toEqual(["ok", "bad"]);
  });
  it("AK-19.6: Start mit Feld «Stunde» (Zeitspanne «Minuten»): erstes offenes Feld (T-19.6.3)", () => {
    expect(ui).toContain("S.tasks = [t]; S.active = null; step(1);");
    expect(ZO.blanksOf(zeit("1d", 3, 45))).toEqual([0, 1]);
    expect(ZO.blanksOf(mit("3c", () => true))).toEqual([0]);
  });
  it("AK-19.6: Tasten «:» und «.» springen ins Feld «Minuten», im Feld «Minuten» ohne Wirkung (T-19.6.4)", () => {
    expect(ANSICHT.U!.trennTasten).toEqual([":", "."]);
    for (const ty of ["K"]) expect(ANSICHT[ty]!.trennTasten).toBeUndefined();
    const k = ui.slice(ui.indexOf("  function trennTaste(key) {"), ui.indexOf("  // Pfeiltasten ↑ ↓ (Ticket 24)"));
    expect(k).toContain("ansicht(t.type).trennTasten.includes(key)");
    expect(k).toContain("const j = t.sol.findIndex((_, i) => i > a.i && !t.given[i] && t.st[i] !== \"ok\");");
    expect(k).toContain('if (j >= 0) act("cell", { t: a.t, i: j });');
    expect(ui).toContain("else if (trennTaste(e.key)) { e.preventDefault(); trennen(); }");
  });
  it("AK-19.6: oranges Feld wird beim Tippen ersetzt, grünes nimmt keine Ziffer an (wie Kiosk) (T-19.6.5)", () => {
    const d = ui.slice(ui.indexOf("  function digit(d) {"), ui.indexOf("  function backspace() {"));
    expect(d).toContain('if (t.st[a.i] === "ok" || t.given[a.i]) return;');
    expect(d).toContain('if (t.st[a.i] === "bad") { t.st[a.i] = ""; t.val[a.i] = ""; }');
  });
  it("AK-19.6: Wechsel ins Feld «Minuten» mit der Stunde: Satz zum langen Zeiger, sonst keiner", () => {
    const t = zeit("1d", 3, 45);
    expect(UU.UHR_ANSICHT.wechselSatz(t, 1)).toBeNull();
    t.val[0] = "3";
    expect(UU.UHR_ANSICHT.wechselSatz(t, 1)).toBe("Jetzt der lange Zeiger: Wie viele Minuten sind das?");
    expect(UU.UHR_ANSICHT.wechselSatz(t, 0)).toBeNull();
  });
});

describe("AK-19.7 Prüfen je Feld", () => {
  it("AK-19.7: ein Feld leer: Vorprüfung, nichts gefärbt, nichts gezählt (T-19.7.1)", () => {
    const t = zeit("1d", 3, 45);
    expect(ZO.vorpruefung(t)).toBe("leer2");
    tippen(t, "", "45"); expect(ZO.vorpruefung(t)).toBe("leer1");
    tippen(t, "3", ""); expect(ZO.vorpruefung(t)).toBe("leer1");
    expect(UU.UHR_SAETZE.leer1).toBe("Fülle erst beide Felder aus, dann prüfe ich.");
    expect(UU.UHR_SAETZE.leer2).toBe("Fülle erst beide Felder aus, dann prüfe ich.");
    expect(t.errors).toBe(0); expect(t.st).toEqual(["", ""]);
    const s = mit("3c", () => true);
    expect(ZO.vorpruefung(s)).toBe("leerSpanne");
    expect(UU.UHR_SAETZE.leerSpanne).toBe("Schreib zuerst die Minuten ins Feld.");
    // im Prüfmodus zählen «leer…» als offen
    expect(ui).toContain('if (vp && !vp.startsWith("leer")) { vorSatz = satzFuer(t, vp); res.push("open"); return; }');
  });
  it("AK-19.7: 4 : 45 statt 3 : 45: Stunde orange, Minuten grün und gesperrt, ein Fehler (T-19.7.2)", () => {
    const t = zeit("1d", 3, 45);
    tippen(t, "4", "45");
    expect(ZO.checkTask(t).status).toBe("wrong");
    expect(t.st).toEqual(["bad", "ok"]); expect(t.errors).toBe(1);
    const h = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect(h).toContain('class="cell blank bad active" data-act="cell" data-t="0" data-i="0"');
    expect(h).toContain('<div class="cell blank ok" role="img" aria-label="Minuten: 45">45</div>');
  });
  it("AK-19.7: 9 : 15 statt 3 : 45: beide orange, je Feld ein Fehler (T-19.7.3)", () => {
    const t = zeit("1d", 3, 45);
    tippen(t, "9", "15"); ZO.checkTask(t);
    expect(t.st).toEqual(["bad", "bad"]); expect(t.errors).toBe(2);
  });
  it("AK-19.7: gleiche falsche Zahl nicht doppelt; 4 und 16 sind dieselbe falsche Stunde, ein Fehler (Entscheid 7. Dezember 2026) (T-19.7.4)", () => {
    const t = zeit("1d", 3, 45);
    tippen(t, "4", "45"); ZO.checkTask(t); tippen(t, "4"); ZO.checkTask(t);
    expect(t.errors).toBe(1);
    tippen(t, "16"); expect(ZO.checkTask(t).errs).toEqual([]);
    expect(t.errors).toBe(1); expect(t.errLog).toHaveLength(1); expect(t.st[0]).toBe("bad");
    // eine andere falsche Stunde zählt neu; bei den Minuten gilt weiter: je Wert einmal
    tippen(t, "5"); ZO.checkTask(t); expect(t.errors).toBe(2);
    tippen(t, "17"); ZO.checkTask(t); expect(t.errors).toBe(2);
    const z = zeit("1d", 6, 0);
    tippen(z, "0", "0"); ZO.checkTask(z); tippen(z, "24"); ZO.checkTask(z); tippen(z, "12"); ZO.checkTask(z);
    expect(z.errors).toBe(1);
    const m = zeit("1d", 3, 45);
    tippen(m, "3", "40"); ZO.checkTask(m); tippen(m, "3", "50"); ZO.checkTask(m);
    expect(m.errors).toBe(2);
    // Zeitspanne: nur genau, jeder falsche Wert einmal
    const s = mit("3c", () => true);
    tippen(s, String(s.sol[0] + 5)); ZO.checkTask(s); tippen(s, String(s.sol[0] + 10)); ZO.checkTask(s);
    expect(s.errors).toBe(2);
  });
  it("AK-19.7: die Regel «gleiche falsche Stunde» hängt an der Uhr, Mauer, Reihe, Puzzle und Kiosk zählen wie bisher je Wert", () => {
    expect(ZO.LOGIK.U!.fehlerSchluessel).toBe(UH.fehlerSchluessel);
    expect(ZO.LOGIK.K!.fehlerSchluessel).toBeUndefined();
  });
  it("AK-19.7: Stunde grün, Minuten danach leer: Vorprüfung, keine Änderung (T-19.7.5)", () => {
    const t = zeit("1d", 3, 45);
    tippen(t, "3", "40"); ZO.checkTask(t);
    tippen(t, "3", "");
    expect(ZO.vorpruefung(t)).toBe("leer1");
    expect(t.st).toEqual(["ok", "bad"]);
  });
  it("AK-19.7: Minuten über 59 oder Stunde über 24: Vorprüfung ohne Fehler und ohne Orange; 24 bei 3 Uhr ist ein Fehler (Klärung 5. Dezember 2026)", () => {
    const t = zeit("1d", 3, 45);
    tippen(t, "3", "65"); expect(ZO.vorpruefung(t)).toBe("minutenZuGross");
    tippen(t, "25", "45"); expect(ZO.vorpruefung(t)).toBe("stundeZuGross");
    expect(t.errors).toBe(0); expect(t.st).toEqual(["", ""]);
    tippen(t, "24", "45"); expect(ZO.vorpruefung(t)).toBeNull();
    expect(ZO.checkTask(t).status).toBe("wrong");
  });
  it("AK-19.7: Stunde 24 bei 12 Uhr: kein Fehler, nichts orange, eigener Satz von Plitsch (Entscheid 7. Dezember 2026)", () => {
    for (const [h, m] of [[12, 30], [12, 0], [12, 45]]) {
      const t = zeit("1d", h, m);
      tippen(t, "24", String(m)); expect(ZO.vorpruefung(t)).toBe("stunde24");
      expect(t.errors).toBe(0); expect(t.st).toEqual(["", ""]); expect(t.seen).toEqual({});
      expect(UU.satz(t, "stunde24")).toBe("Nach 23 Uhr kommt 0 Uhr. Schreib 12 oder 0.");
      tippen(t, "0"); expect(ZO.vorpruefung(t)).toBeNull(); expect(ZO.checkTask(t).status).toBe("ok");
    }
    // auch auf dem Papierblatt (Prüfmodus): die Aufgabe bleibt offen, ohne Fehler
    expect(ui).toContain('if (vp && !vp.startsWith("leer")) { vorSatz = satzFuer(t, vp); res.push("open"); return; }');
    // 24 bei anderen Stunden bleibt ein Fehler
    const d = zeit("1d", 11, 30); tippen(d, "24", "30"); expect(ZO.vorpruefung(d)).toBeNull(); expect(ZO.checkTask(d).status).toBe("wrong");
  });
  it("AK-19.7: falsch ist orange, nie rot (Klasse bad, Farbe --orange)", () => {
    expect(css).toContain(".cell.bad{");
    expect(css).toMatch(/\.cell\.bad\{[^}]*var\(--orange/);
  });
});

describe("AK-19.8 Sätze nach «falsch»", () => {
  const nach = (t: ZO.Task, a: string, b?: string) => { tippen(t, a, b); ZO.checkTask(t); return ZO.befund(t)!; };
  it("AK-19.8: Stunde eins zu weit, auch 16 : 45 (T-19.8.1)", () => {
    let t = zeit("1d", 3, 45);
    expect(nach(t, "4", "45")).toBe("stundeZuWeit");
    expect(UU.satz(t, "stundeZuWeit")).toBe("Die Minuten stimmen! Der kurze Zeiger ist noch nicht bei der 4. Welche Zahl hat er schon geschafft?");
    t = zeit("1d", 3, 45); expect(nach(t, "16", "45")).toBe("stundeZuWeit");
    t = zeit("1d", 12, 45); expect(nach(t, "1", "45")).toBe("stundeZuWeit");
    expect(UU.satz(t, "stundeZuWeit")).toContain("noch nicht bei der 1.");
  });
  it("AK-19.8: Zeiger vertauscht, nur wenn die Vertauschung gültig ist (T-19.8.2, Klärung 5. Dezember 2026)", () => {
    let t = zeit("1d", 3, 45);
    expect(nach(t, "9", "15")).toBe("vertauscht");
    t = zeit("1d", 3, 45); expect(nach(t, "9", "20")).toBe("vertauscht"); // 5 × die nächste Zahl
    expect(UU.UHR_SAETZE.vertauscht).toBe("Schau nochmals: Der kurze Zeiger zeigt die Stunde, der lange die Minuten.");
    // Einzelminuten: der lange Zeiger zeigt auf keine Zahl, darum der allgemeine Satz
    t = mit("3b", (x) => uh(x).m === 17); expect(nach(t, "3", String(uh(t).h * 5))).toBe("sonst");
  });
  it("AK-19.8: Zahl statt Minuten: 3 statt 15 (T-19.8.3)", () => {
    const t = zeit("1d", 3, 15);
    expect(nach(t, "3", "3")).toBe("zahlStattMinuten");
    expect(UU.satz(t, "zahlStattMinuten")).toBe("Der lange Zeiger zeigt auf die 3. Das sind 3 Fünfer. Wie viele Minuten sind das?");
    const u = zeit("1d", 6, 0); expect(nach(u, "6", "12")).toBe("sonst"); // nur bei Minuten > 0
  });
  it("AK-19.8: Zahl statt Minuten bei 5 Minuten in der Einzahl: «Das ist ein Fünfer.» (Entscheid 7. Dezember 2026)", () => {
    const t = mit("2a", (x) => uh(x).m === 5);
    expect(nach(t, String(uh(t).h), "1")).toBe("zahlStattMinuten");
    expect(UU.satz(t, "zahlStattMinuten")).toBe("Der lange Zeiger zeigt auf die 1. Das ist ein Fünfer. Wie viele Minuten sind das?");
    const z = mit("2a", (x) => uh(x).m === 10);
    expect(UU.satz(z, "zahlStattMinuten")).toBe("Der lange Zeiger zeigt auf die 2. Das sind 2 Fünfer. Wie viele Minuten sind das?");
  });
  it("AK-19.8: Minuten über 59 und Stunde über 24 mit eigenem Satz (T-19.8.4)", () => {
    expect(UU.UHR_SAETZE.minutenZuGross).toBe("Eine Stunde hat nur 60 Minuten.");
    expect(UU.UHR_SAETZE.stundeZuGross).toBe("So viele Stunden hat ein Tag nicht.");
    expect(UU.UHR_SAETZE.stunde24).toBe("Nach 23 Uhr kommt 0 Uhr. Schreib 12 oder 0.");
  });
  it("AK-19.8: sonst und Zeitspanne (T-19.8.5)", () => {
    const t = zeit("1d", 3, 45);
    expect(nach(t, "3", "50")).toBe("sonst");
    expect(UU.UHR_SAETZE.sonst).toBe("Fast! Schau den Zeiger nochmals genau an.");
    const s = mit("3c", () => true);
    expect(nach(s, String(s.sol[0] + 5))).toBe("spanne");
    expect(UU.UHR_SAETZE.spanne).toBe("Noch nicht. Zähl in Fünfern von der ersten Uhr bis zur zweiten.");
  });
  it("AK-19.8: Fehlerarten bleiben die vier bisherigen; die Stunde wird vorher auf 1 bis 12 gebracht (T-19.8.6)", () => {
    const t = zeit("1d", 3, 45);
    tippen(t, "16", "47"); const r = ZO.checkTask(t);
    expect(r.errs).toEqual(["knapp", "andere"]);
    for (const k of t.errLog) expect(["zehner", "knapp", "dreher", "andere"]).toContain(k);
  });
  it("AK-19.8: die App nimmt Sätze mit Zahlen über satzFuer, sonst saetze (ui.ts)", () => {
    expect(ui).toContain("const satzFuer = (t, key) => (ansicht(t.type) && ansicht(t.type).satz && ansicht(t.type).satz(t, key)) || saetze(t.type)[key];");
    expect(ui).toContain("const bf = ZO.befund(t); S.msg = bf ? satzFuer(t, bf) : errMsg(r.errs, t.type);");
  });
});

describe("AK-19.9 Hilfe in drei Stufen", () => {
  it("AK-19.9: Stufe 1: gelber Stundenzeiger, Feld, Ringe um 3 und 4, gratis; 4 : 00 nur die 4 (T-19.9.1)", () => {
    const t = zeit("1d", 3, 45);
    const r = ZO.applyHint(t);
    expect(r).toEqual({ cell: 0, text: "Der kurze Zeiger ist zwischen der 3 und der 4. Er hat die 3 geschafft, die 4 noch nicht. Also ist es 3 Uhr und etwas." });
    expect(t.hintsUsed).toBe(0); expect(t.hintStage).toBe(1); expect(uh(t).hilfe.stunde).toBe(true);
    const h = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: 0 });
    expect(h).toContain('class="u-zh hilfe"');
    expect((h.match(/class="u-ring"/g) || []).length).toBe(2);
    expect(h).toContain('class="u-feld"');
    const v = zeit("1d", 4, 0); ZO.applyHint(v);
    expect(UU.brettHtml(v, 0, {}, { aktiv: 0, hinweis: 0 }).match(/class="u-ring"/g)).toHaveLength(1);
    expect(UH.stundeSatz(4, 0)).toBe("Der kurze Zeiger zeigt genau auf die 4.");
  });
  it("AK-19.9: Stufe 2: Band mit Fünferpunkten bis zum Zeiger (2 : 25 genau 5), Einzelminuten «kleine Striche», gratis in Klasse 2 (T-19.9.2)", () => {
    const t = zeit("2a", 2, 25);
    ZO.applyHint(t); const r = ZO.applyHint(t);
    expect(r.cell).toBe(1);
    expect(r.text).toBe("Zähl mit mir in Fünfern bis zum langen Zeiger: 5, 10, 15 … Drückst du nochmals auf Hilfe, verrate ich die Minuten.");
    expect(t.hintsUsed).toBe(0);
    const h = UU.brettHtml(t, 0, {}, { aktiv: 1, hinweis: 1, frisch: true });
    expect(h).toContain('class="u-band"');
    expect((h.match(/class="u-punkt/g) || []).length).toBe(5);
    expect(h).toContain('class="u-punkt zaehl" style="--i:0"');
    expect(UU.brettHtml(t, 0, {}, { aktiv: 1, hinweis: 1 })).not.toContain("zaehl");
    expect(UH.fuenferSatz(38)).toContain("kleinen Striche einzeln");
  });
  it("AK-19.9: Stufe 3 deckt das erste nicht grüne Feld auf, 1 Hilfepunkt, nicht sicher (T-19.9.3)", () => {
    const t = zeit("1d", 3, 45);
    ZO.applyHint(t); ZO.applyHint(t); const r = ZO.applyHint(t);
    expect(r.cell).toBe(0); expect(t.val[0]).toBe("3"); expect(t.st[0]).toBe("ok");
    expect(t.hintsUsed).toBe(1); expect(t.revealed).toEqual([0]); expect(t.hintStage).toBe(0);
  });
  it("AK-19.9: grüne Felder werden übersprungen: Stunde grün → Stufe 2; Minuten grün → Stufe 1, dann Aufdecken (T-19.9.4)", () => {
    let t = zeit("1d", 3, 45);
    tippen(t, "3", "40"); ZO.checkTask(t); t.hintStage = 0;
    expect(ZO.applyHint(t).cell).toBe(1); expect(uh(t).hilfe.stunde).toBe(false); expect(uh(t).hilfe.fuenfer).toBe(true);
    t = zeit("1d", 3, 45);
    tippen(t, "4", "45"); ZO.checkTask(t); t.hintStage = 0;
    expect(ZO.applyHint(t).cell).toBe(0); expect(uh(t).hilfe.stunde).toBe(true);
    expect(ZO.hilfeKosten(t)).toBe(1); // nächste wirksame Stufe: Aufdecken
    const r = ZO.applyHint(t); expect(r.text).toBe("Ich habe dir ein Feld verraten. Jetzt du!"); expect(uh(t).hilfe.fuenfer).toBe(false);
  });
  it("AK-19.9: nach jedem Prüfen beginnt die Hilfe wieder bei Stufe 1 (doCheck setzt hintStage 0) (T-19.9.5)", () => {
    const dc = ui.slice(ui.indexOf("  function doCheck() {"), ui.indexOf("  function doHint() {"));
    expect(dc).toContain("t.hintStage = 0; S.hintCell = null;");
  });
  it("AK-19.9: Zeitspanne: Stufe 1 Bogen mit gestricheltem alten Zeiger, Stufe 2 Punkte entlang des Bogens (Spanne / 5), Stufe 3 deckt auf (T-19.9.6)", () => {
    const t = mit("3c", (x) => uh(x).von!.m === 15 && uh(x).bis!.m === 40);
    expect(ZO.applyHint(t).text).toBe("Von hier bis hier wandert der lange Zeiger.");
    let h = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: 0 });
    expect(h).toContain('class="u-zm alt" transform="rotate(90)"');
    expect(h).toContain('class="u-spur"');
    ZO.applyHint(t);
    h = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: 0 });
    expect((h.match(/class="u-punkt/g) || []).length).toBe(5);
    ZO.applyHint(t);
    expect(t.st[0]).toBe("ok"); expect(t.val[0]).toBe("25");
  });
  it("AK-19.9: Schild am Knopf: Stufe 1 und 2 gratis (Klasse 1 und 2), Stufe 3 1 Hilfepunkt; ab Klasse 3 Stufe 2 1 Hilfepunkt, ausser das Band ist bezahlt (T-19.9.7, Entscheid 5. Dezember 2026)", () => {
    const t = zeit("2a", 2, 25);
    expect(ZO.hilfeKosten(t)).toBe(0); ZO.applyHint(t);
    expect(ZO.hilfeKosten(t)).toBe(0); ZO.applyHint(t);
    expect(ZO.hilfeKosten(t)).toBe(1);
    const d = mit("3a", (x) => uh(x).m === 25);
    expect(ZO.hilfeKosten(d)).toBe(0); ZO.applyHint(d);
    expect(ZO.hilfeKosten(d)).toBe(1); ZO.applyHint(d);
    expect(d.hintsUsed).toBe(1);
    // danach ist das Band bezahlt: «Minuten zeigen» gratis
    expect(UH.bandKnopfKosten(d)).toBe(0);
    const e = mit("3a", (x) => uh(x).m === 25);
    ZO.werkzeug(e); expect(e.hintsUsed).toBe(1);
    ZO.applyHint(e); expect(ZO.hilfeKosten(e)).toBe(0); ZO.applyHint(e); expect(e.hintsUsed).toBe(1);
  });
  it("AK-19.9: Texte der Hilfe nennen nie eine Sprechweise und nie die Minutenzahl vor Stufe 3 (T-19.9.8)", () => {
    for (const m of [0, 3, 5, 15, 25, 38, 45]) {
      const s = UH.fuenferSatz(m);
      expect(s).not.toMatch(/Viertel|halb/);
      if (m > 15) expect(s).not.toContain(String(m));
    }
    for (const [h, m] of [[3, 45], [12, 30], [4, 0]]) expect(UH.stundeSatz(h, m)).not.toMatch(/Viertel|halb|:/);
  });
  it("AK-19.9: im Prüfmodus des Papierblatts keine Hilfen und kein «Minuten zeigen»", () => {
    const ch = ui.slice(ui.indexOf("  function checkHtml() {"), ui.indexOf("  function pfadZeile(type) {"));
    expect(ch).not.toContain('data-act="hint"'); expect(ch).not.toContain("helpBtnHtml");
  });
});

describe("AK-19.10 «Minuten zeigen»", () => {
  it("AK-19.10: Klasse 1 und 2 gratis; Klasse 3 einmal 1 Hilfepunkt, aus und wieder ein kostet nichts mehr (T-19.10.1)", () => {
    for (const s of ["1a", "2c"]) {
      const t = aufgaben(s)[0];
      ZO.werkzeug(t); ZO.werkzeug(t); ZO.werkzeug(t);
      expect(t.hintsUsed).toBe(0);
    }
    for (const s of ["3a", "3c"]) {
      const t = task(s, "K7P2Q");
      expect(UU.werkzeugKnopf(t)).toContain("1 Hilfepunkt");
      expect(ZO.werkzeug(t)!.cost).toBe(1); expect(t.hintsUsed).toBe(1);
      ZO.werkzeug(t); expect(ZO.werkzeug(t)!.cost).toBe(0); expect(t.hintsUsed).toBe(1);
    }
  });
  it("AK-19.10: Knopftext und aria-pressed wechseln (T-19.10.2)", () => {
    const t = task("1d", "K7P2Q");
    expect(UU.werkzeugKnopf(t)).toContain('aria-pressed="false"'); expect(UU.werkzeugKnopf(t)).toContain("Minuten zeigen"); expect(UU.werkzeugKnopf(t)).toContain(">gratis<");
    ZO.werkzeug(t);
    expect(UU.werkzeugKnopf(t)).toContain('aria-pressed="true"'); expect(UU.werkzeugKnopf(t)).toContain("Minuten ausblenden");
    expect(UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null })).toContain('class="u-band"');
    expect((UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null }).match(/class="u-band-zahl"/g) || []).length).toBe(12);
  });
  it("AK-19.10: neue Aufgabe: Band aus, Bezahlung zurückgesetzt (der Zustand hängt an der Aufgabe) (T-19.10.3)", () => {
    const t = task("3a", "K7P2Q"); ZO.werkzeug(t);
    const n = task("3a", "K7P2Q");
    expect(uh(n).hilfe).toEqual({ stunde: false, fuenfer: false, band: false, bandBezahlt: false });
  });
  it("AK-19.10: der Platz des Bands ist immer reserviert: gleiche viewBox mit und ohne Band (Uhr springt nicht)", () => {
    expect(UU.uhrSvg(3, 45)).toContain('viewBox="-125 -125 250 250"');
    expect(UU.uhrSvg(3, 45, { band: true })).toContain('viewBox="-125 -125 250 250"');
  });
});

describe("AK-19.11 Nur Ziffern, keine Sprechweise", () => {
  it("AK-19.11: kein Satz der Ansicht nennt eine Sprechweise (T-19.11.1)", () => {
    const alle = [...Object.values(UU.UHR_SAETZE), ...[0, 1, 2].map((k) => UU.startSatz(task("1d", "K7P2Q"), k)), UU.startSatz(task("3c", "K7P2Q"), 0)];
    for (const s of ST) for (const t of aufgaben(s.id).slice(0, 30)) alle.push(UU.fensterZeile(t), UU.auftrag(t));
    for (const s of alle) { expect(s).not.toMatch(/Viertel ab|Viertel vor|\bhalb |ab halb|vor halb|So sagt man/); }
  });
  it("AK-19.11: Fenster: Zeit in Ziffern mit zweistelligen Minuten, Stunde 1 bis 12; Zeitspanne als Satz (T-19.11.2)", () => {
    const t = zeit("2a", 3, 5); tippen(t, "15", "5"); ZO.checkTask(t);
    expect(UU.fensterZeile(t)).toBe('<b class="uhr-zeit">3 : 05</b>');
    const z = zeit("1d", 12, 30); tippen(z, "0", "30"); ZO.checkTask(z);
    expect(UU.fensterZeile(z)).toBe('<b class="uhr-zeit">12 : 30</b>');
    const s = mit("3c", (x) => uh(x).von!.h === 9 && uh(x).von!.m === 15 && uh(x).bis!.m === 40);
    expect(UU.fensterZeile(s)).toBe("Von 9 : 15 bis 9 : 40 sind es <b>25 Minuten</b>.");
  });
  it("AK-19.11: Startsatz aus den drei Sätzen des Detail-Designs, nach der Nummer in der Einheit (T-19.11.3)", () => {
    const t = task("1d", "K7P2Q");
    expect([0, 1, 2, 3].map((k) => UU.startSatz(t, k))).toEqual(["Schau zuerst den kurzen Zeiger an. Er zeigt die Stunde.", "Der kurze Zeiger zeigt die Stunde, der lange die Minuten.", "Wie spät ist es? Du schaffst das!", "Schau zuerst den kurzen Zeiger an. Er zeigt die Stunde."]);
    expect(UU.startSatz(task("3c", "K7P2Q"), 0)).toBe("Der lange Zeiger wandert von der ersten Uhr zur zweiten. Wie viele Minuten sind das?");
  });
});

describe("AK-19.12 Sterne, Fische, Einheit, Pfad", () => {
  it("AK-19.12: Sterne aus Fehlern und Hilfepunkten (T-19.12.1)", () => {
    const t = zeit("2a", 2, 25); expect(ZO.starsOf(t)).toBe(3);
    ZO.werkzeug(t); expect(ZO.starsOf(t)).toBe(3); // Klasse 2: gratis
    const d = task("3a", "K7P2Q"); ZO.werkzeug(d); d.errors = 1; expect(ZO.starsOf(d)).toBe(2);
    d.errors = 2; expect(ZO.starsOf(d)).toBe(1);
  });
  it("AK-19.12: Einheit von 5, Fahrt nach der Einheit mit der Uhr (T-19.12.2)", () => {
    expect(Store.fahrtOeffnen(Store.emptyFluss(), "U").offen).toBe("U");
    expect(ui).toContain("S.session = { type, total: 5,");
  });
  it("AK-19.12: Aufstieg, letzte Station bleibt, «Leichtere Aufgabe» über die Klassengrenze, an der ersten bleibt sie (T-19.12.3)", () => {
    expect(P.naechsteStation("U", "1d")).toBe("2a");
    expect(P.naechsteStation("U", "3d")).toBeNull();
    expect(P.leichtereStation("U", "2a")).toBe("1d");
    expect(P.leichtereStation("U", "1a")).toBe("1a");
    const r = Array.from({ length: 5 }, () => ({ day: 1, stars: 3 as const, errs: {}, revealed: false, station: "1a" }));
    expect(P.aufstieg(r, "1a")).toBe(true);
  });
});

describe("AK-19.13 Keine Doppel", () => {
  it("AK-19.13: Schlüssel: gleiche Zeit bzw. gleiches Zeitpaar, unabhängig vom Seed (T-19.13.1)", () => {
    const t = zeit("1d", 3, 45);
    expect(ZO.aufgabenSchluessel(t)).toBe("U:a3:45");
    const u = mit("1d", (x) => uh(x).h === 3 && uh(x).m === 45 && x.seed !== t.seed);
    expect(ZO.aufgabenSchluessel(u)).toBe(ZO.aufgabenSchluessel(t));
    const s = mit("3c", (x) => uh(x).von!.h === 9 && uh(x).von!.m === 15 && uh(x).bis!.m === 40);
    expect(ZO.aufgabenSchluessel(s)).toBe("U:s9:15-9:40");
  });
  it("AK-19.13: Einheit wie die App: 200-mal 5 Aufgaben je Station, nie zwei gleiche (auch «Volle Stunden» mit 12) (T-19.13.2)", () => {
    for (const s of ST) for (let n = 0; n < 200; n++) {
      const bisher: string[] = [];
      for (let k = 0; k < 5; k++) { const { task: t } = ZO.ziehAufgabe("U", s.id, bisher); bisher.push(ZO.aufgabenSchluessel(t)); }
      expect(new Set(bisher).size, s.id).toBe(5);
    }
  });
  it("AK-19.13: Blätter ohne doppelte Aufgabe, derselbe Code ergibt dasselbe Blatt (T-19.13.3)", () => {
    for (const s of ST) for (let k = 0; k < 300; k++) {
      const code = ZO.makeCode("U", s.level, s.id).replace(/-.*/, "-" + seedOf(k));
      const a = ZO.makeSheet(code)!, b = ZO.makeSheet(code)!;
      const sch = a.tasks.map(ZO.aufgabenSchluessel);
      expect(new Set(sch).size, code).toBe(sch.length);
      expect(b.tasks.map(ZO.aufgabenSchluessel)).toEqual(sch);
    }
  });
});

// Fingerabdrücke auf main bd16445 (nach Ticket 28, ohne Otter-Uhr; unabhängig dort berechnet), ausführlicher als AK-18.12: alle Felder der Aufgaben,
// Verhalten beim Prüfen und bei der Hilfe (Kern-Änderung in checkTask und applyHint), Blätter jeder Station.
const VORHER: Record<string, string> = {
  aufgabenM: "9600358b", verhaltenM: "f9a8af3e", blaetterM: "4e4f7897",
  aufgabenR: "8f087f62", verhaltenR: "9039698e", blaetterR: "55aa792f",
  aufgabenH: "1294fdf7", verhaltenH: "95824b69", blaetterH: "5ffd1828",
  aufgabenK: "6c93a6e8", verhaltenK: "9797ee97", blaetterK: "a431e95d",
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
// Stand der Otter-Uhr beim Bau (Ticket 19); ändert er sich, ergeben bestehende U-Codes andere Aufgaben.
const U_FINGERABDRUCK = "4e8cbf11";
const U_BLATT_FINGERABDRUCK = "0674f976";

describe("AK-19.14 Codes", () => {
  it("AK-19.14: neue Codes erzeugt und gelesen, Standard-Stationen ohne Buchstaben (T-19.14.1)", () => {
    for (const s of ST) {
      const c = ZO.makeCode("U", s.level, s.id);
      expect(c).toMatch(/^U[1-3][A-D]?-[A-HJ-NP-Z2-9]{5}$/);
      expect(c[2] === "-").toBe(s.standard);
      expect(ZO.parseCode(c)).toMatchObject({ type: "U", level: s.level, station: s.id });
    }
  });
  it("AK-19.14: Schreibweisen und ungültige Codes; U1D gültig, K1D weiter ungültig (T-19.14.2)", () => {
    expect(ZO.parseCode("u2 - k7p2q")).toEqual({ type: "U", level: 2, station: "2c", seed: "K7P2Q", code: "U2-K7P2Q" });
    expect(ZO.parseCode("U1A-K7P2Q")?.station).toBe("1a");
    expect(ZO.parseCode("u1d-k7p2q")?.code).toBe("U1-K7P2Q");
    for (const bad of ["U4-K7P2Q", "U1E-K7P2Q", "U2D-K7P2Q", "U2-ABCD", "U2-ABCDI", "K1D-K7P2Q", "M1D-K7P2Q", "H1D-K7P2Q"]) expect(ZO.parseCode(bad), bad).toBeNull();
  });
  it("AK-19.14: alle bisherigen M-, R-, H- und K-Codes, ihr Verhalten und ihre Blätter genau wie auf main bd16445 ohne Otter-Uhr (T-19.14.3)", () => {
    expect(fingerabdruecke(["M", "R", "H", "K"])).toEqual(VORHER);
  });
  it("AK-19.14: Fingerabdruck der U-Codes und U-Blätter festgehalten (schützt künftige Änderungen)", () => {
    let s = "";
    for (const st of ST) for (let k = 0; k < 100; k++) { const t = ZO.makeTask("U", st.level, "S" + k, st.id); s += st.id + t.sol.join(",") + JSON.stringify(t.uhr) + ";"; }
    expect(fnv(s)).toBe(U_FINGERABDRUCK);
    let b = "";
    for (const c of ["U1-K7P2Q", "U2-K7P2Q", "U3-K7P2Q", "U1A-ABCDE", "U3C-T5HQ9", "U3B-23456"]) { const sh = ZO.makeSheet(c)!; b += sh.code + ":" + sh.tasks.map((t) => JSON.stringify(t.uhr)).join("/") + ";"; }
    expect(fnv(b)).toBe(U_BLATT_FINGERABDRUCK);
  });
  it("AK-19.14: kein Übersprechen zwischen U und K (T-19.14.4)", () => {
    expect(ZO.parseCode("U2-K7P2Q")!.type).toBe("U");
    expect(ZO.parseCode("K2-K7P2Q")!.type).toBe("K");
    expect(ZO.makeSheet("U2-K7P2Q")!.tasks[0].uhr).toBeDefined();
    expect(ZO.makeSheet("K2-K7P2Q")!.tasks[0].kiosk).toBeDefined();
  });
});

describe("AK-19.15 Speicher", () => {
  const mem = (init: Record<string, string> = {}): Store.StorageLike & { data: Record<string, string> } => {
    const data = { ...init };
    return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
  };
  // echter v3-Stand wie auf main 70ad5ae (mit Mauer, Reihe, Puzzle, Kiosk, Fluss, Fischen, Futter), ohne U
  const V3_K = JSON.stringify({
    version: 3, adaptive: true, fish: 57, futter: 9, baseUrl: "",
    stats: { solved: { M: 20, R: 11, H: 6, K: 8 }, errors: { zehner: 4, knapp: 2, dreher: 1, andere: 3 }, hints: 9 },
    M: { station: "2b", geschafft: ["1a", "1b", "2a"], results: [{ day: 20420, stars: 3, errs: {}, revealed: false, station: "2b" }] },
    R: { station: "1c", geschafft: ["1a", "1b"], results: [{ day: 20420, stars: 2, errs: { knapp: 1 }, revealed: false, station: "1c" }] },
    H: { station: "2a", geschafft: ["1a", "1b"], results: [{ day: 20421, stars: 3, errs: {}, revealed: false, station: "2a" }] },
    K: { station: "2b", geschafft: ["1a", "1b", "1c", "2a"], results: [{ day: 20425, stars: 1, errs: { andere: 2 }, revealed: true, station: "2b" }] },
    fluss: { fahrten: 4, frueh: 1, gegessen: 20, entdeckt: 5, gezaehlt: 4, gezaehltRichtig: 3, offen: "K", tempo: "flott" },
    hinweise: { korb: true, ersteFahrt: true, spiele: 3 },
  });
  it("AK-19.15: leerer Stand mit U bei 1a, solved.U = 0, hinweise.spiele = 4 (T-19.15.1)", () => {
    const e = Store.emptyState();
    expect(e.U).toEqual({ station: "1a", geschafft: [], results: [] });
    expect(e.stats.solved.U).toBe(0);
    expect(e.hinweise.spiele).toBe(6); // Ticket 31: Zauberquadrat mit Stand 5, Ticket 36: Otter-Sudoku mit Stand 6
    expect(e.version).toBe(3);
  });
  it("AK-19.15: v3-Stand mit K ohne U lädt ohne Verlust, U wird leer ergänzt (T-19.15.2)", () => {
    const st = Store.load(mem({ [Store.KEY_V3]: V3_K }));
    const roh = JSON.parse(V3_K);
    // Ticket 38: im Block «fluss» wird «kindTempo» (Wahl des Kindes) leer ergänzt, sonst gleich (AK-38.14, T-38.14.8)
    for (const k of ["M", "R", "H", "K", "fluss", "fish", "futter", "adaptive", "hinweise"]) expect(st[k as keyof Store.State], k).toEqual(k === "fluss" ? { ...roh.fluss, kindTempo: "" } : roh[k]);
    expect(st.stats).toEqual({ ...roh.stats, solved: { ...roh.stats.solved, U: 0, Z: 0, S: 0 }, errors: { ...roh.stats.errors, doppelt: 0 } }); // Ticket 36: S und «doppelt» leer ergänzt
    expect(st.U).toEqual(Store.emptyGame("U"));
  });
  it("AK-19.15: v3 ohne H, K und U, v2 und v1 laden wie bisher, dazu U leer; alte Schlüssel unverändert (T-19.15.3)", () => {
    const v3alt = JSON.parse(V3_K); delete v3alt.H; delete v3alt.K; delete v3alt.stats.solved.H; delete v3alt.stats.solved.K;
    const a = Store.load(mem({ [Store.KEY_V3]: JSON.stringify(v3alt) }));
    expect(a.U).toEqual(Store.emptyGame("U")); expect(a.M.station).toBe("2b");
    const v2 = JSON.stringify({ version: 2, adaptive: false, fish: 5, stats: { solved: { M: 1, R: 2 }, errors: {}, hints: 0 }, baseUrl: "", M: { station: "1b", geschafft: ["1a"], results: [] }, R: { station: "1a", geschafft: [], results: [] } });
    const v1 = JSON.stringify({ levels: { M: 2, R: 1 }, fish: 3, hist: { M: [3], R: [] }, stats: { solved: { M: 1, R: 0 } } });
    const m = mem({ [Store.KEY_V2]: v2, [Store.KEY_V1]: v1 });
    const b = Store.load(m);
    expect(b.U).toEqual(Store.emptyGame("U"));
    Store.save(b, m);
    expect(m.data[Store.KEY_V2]).toBe(v2); expect(m.data[Store.KEY_V1]).toBe(v1);
    expect(Store.load(mem({ [Store.KEY_V1]: v1 })).U).toEqual(Store.emptyGame("U"));
  });
  it("AK-19.15: Rundreise mit U (Station 2b, zwei geschafft, 7 Ergebnisse, solved.U = 9, offene Fahrt U) (T-19.15.4)", () => {
    const st = Store.emptyState();
    st.U = { station: "2b", geschafft: ["1a", "1b"], results: Array.from({ length: 7 }, (_, i) => ({ day: 20430 + i, stars: ((i % 3) + 1) as 1 | 2 | 3, errs: i % 2 ? { knapp: 1, andere: 1 } : {}, revealed: i === 2, station: i < 4 ? "1d" : "2b" })) };
    st.stats.solved.U = 9; st.fluss.offen = "U";
    const m = mem();
    expect(Store.save(st, m)).toBe(true);
    expect(Store.load(m)).toEqual(st);
    expect(Object.keys(m.data)).toEqual([Store.KEY_V3]);
  });
  it("AK-19.15: kaputte Daten der Uhr werden bereinigt, der Rest bleibt (T-19.15.5)", () => {
    for (const kaputt of [5, "x", null, [1, 2]]) {
      const st = Store.validateV3({ ...JSON.parse(V3_K), U: kaputt })!;
      expect(st.U).toEqual(Store.emptyGame("U")); expect(st.K.station).toBe("2b");
    }
    const roh = { ...JSON.parse(V3_K), U: { station: "9z", geschafft: ["1a", "zz", "1d"], results: [{ stars: 4, station: "1a" }, { stars: 2, station: "9z" }, { day: 1, stars: 2, errs: { knapp: 2, foo: 3 }, revealed: false, station: "1d" }] } };
    roh.stats.solved.U = -3;
    const st = Store.validateV3(roh)!;
    expect(st.U.station).toBe("1a"); expect(st.U.geschafft).toEqual(["1a", "1d"]);
    expect(st.U.results).toEqual([{ day: 1, stars: 2, errs: { knapp: 2 }, revealed: false, station: "1d" }]);
    expect(st.stats.solved.U).toBe(0);
    expect(Store.validateV3({ ...JSON.parse(V3_K), stats: { ...JSON.parse(V3_K).stats, solved: { U: "7" } } })!.stats.solved.U).toBe(0);
    expect(Store.validateV3({ ...JSON.parse(V3_K), fluss: { ...JSON.parse(V3_K).fluss, offen: "U" } })!.fluss.offen).toBe("U");
  });
  it("AK-19.15: fehlender, werfender oder kaputter Speicher: leerer Stand, Uhr spielbar (T-19.15.6)", () => {
    const wirft: Store.StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("gesperrt"); } };
    for (const s of [null, wirft, mem({ [Store.KEY_V3]: "kaputt" })]) expect(Store.load(s).U).toEqual(Store.emptyGame("U"));
    expect(ZO.makeTask("U", 1, "ABCDE", Store.emptyGame("U").station).sol).toHaveLength(2);
  });
  it("AK-19.15: nichts von der Uhr selbst wird gespeichert, höchstens MAX_RESULTS Ergebnisse (T-19.15.7)", () => {
    const st = Store.emptyState();
    st.U.results = Array.from({ length: 250 }, () => ({ day: 1, stars: 3 as const, errs: {}, revealed: false, station: "1a" }));
    const m = mem(); Store.save(st, m);
    expect(Store.load(m).U.results).toHaveLength(Store.MAX_RESULTS);
    expect(m.data[Store.KEY_V3]).not.toMatch(/"uhr"|bandBezahlt|fuenfer/);
  });
});

describe("AK-19.16 Startseite und Satz «Neu»", () => {
  it("AK-19.16: Otter-Uhr an fünfter Stelle, Artikel «die», seit 4, mit Pfad; neuester Stand 4 (T-19.16.1)", () => {
    expect(SPIELE.map((s) => s.name)).toEqual(["Mustermauer", "Reihenpfad", "Hunderter-Puzzle", "Otter-Kiosk", "Otter-Uhr", "Zauberquadrat", "Otter-Sudoku"]); // Ticket 31, Ticket 36
    expect(SPIELE[4]).toMatchObject({ id: "U", name: "Otter-Uhr", pfad: true, seit: 4, artikel: "die" });
    expect(NEUESTER_STAND).toBe(6); // Ticket 36
    expect(PFAD_SPIELE).toEqual(["M", "R", "H", "K", "U", "Z", "S"]); // Ticket 36
    expect(ZO.TYPEN).toEqual(["M", "R", "H", "K", "U", "Z", "S"]); // Ticket 36
    expect(spielName("U")).toBe("Otter-Uhr");
  });
  it("AK-19.16: Satz «Neu» je nach bekanntem Stand (T-19.16.2)", () => {
    // Ticket 31: das Register bis zur Otter-Uhr (das Zauberquadrat kam danach mit Stand 5)
    const bisUhr = SPIELE.slice(0, 5);
    expect(neuSatz(3, bisUhr)).toBe("Neu: die Otter-Uhr!");
    expect(neuSatz(2, bisUhr)).toBe("Neu: der Otter-Kiosk und die Otter-Uhr!");
    expect(neuSatz(1, bisUhr)).toBe("Neu: das Hunderter-Puzzle, der Otter-Kiosk und die Otter-Uhr!");
    expect(neuSatz(4, bisUhr)).toBe("");
  });
  it("AK-19.16: einmal, nur gemerkt, wenn angezeigt; Korb-Satz hat Vorrang; neues Kind und Zurücksetzen ohne Satz (T-19.16.3)", () => {
    const r = ui.slice(ui.indexOf("  function render() {"), ui.indexOf("// ---------- Aktionen"));
    expect(r).toContain('if (S.screen === "home" && !S.korbSatz && !S.neuSatz && S.hinweise.spiele < NEUESTER_STAND) S.neuSatz = Start.neuSatz(S.hinweise.spiele);');
    expect(r.indexOf("S.hinweise.spiele = NEUESTER_STAND; save();")).toBeGreaterThan(r.indexOf("$app.innerHTML = map[S.screen]()"));
    expect(Store.emptyState().hinweise.spiele).toBe(NEUESTER_STAND); // Ticket 31: 5
    expect(Store.zuruecksetzen({ ...Store.emptyState(), hinweise: { korb: true, ersteFahrt: true, spiele: 3 } }).hinweise.spiele).toBe(NEUESTER_STAND);
  });
  it("AK-19.16: Karte mit Bild (Schmuck, nur Klassen linie, akzent, flaeche), Name, Satz, Station k von 11, Knöpfe (T-19.16.4)", () => {
    const k = SPIELE[4];
    expect(k.bild).toContain('aria-hidden="true"');
    expect(k.bild).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|fill="[^n]|stroke="[^n]/);
    for (const m of k.bild.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(" ")) expect(["spiel-bild", "linie", "akzent", "flaeche"]).toContain(c);
    const h = startHtml({ fish: 0, futter: 0, fahrtOffen: false, gruss: "Hallo", plitsch: "", fischBild: "", korbBild: "", station: (id) => (id === "U" ? { nummer: 4, von: 11, name: "Alle Viertel" } : null) });
    const karte = h.slice(h.indexOf('aria-labelledby="spiel-U"'));
    expect(karte).toContain(">Otter-Uhr</h2>");
    expect(karte).toContain(k.satz);
    expect(karte).toContain("Station 4 von 11");
    expect(karte).toContain('data-act="pfad" data-type="U"');
    expect(karte).toContain('data-act="start" data-type="U"');
  });
});

describe("AK-19.17 Elternseite", () => {
  it("AK-19.17: Kachel «Uhr-Aufgaben gelöst», Fehlertabelle und Pfad über die Register-Liste, Station festlegen (T-19.17.1)", () => {
    expect(ANSICHT.U!.geloest).toBe("Uhr-Aufgaben gelöst");
    expect(ui).toContain("for (const [id, a] of Object.entries(ANSICHT)) GELOEST[id] = a.geloest;");
    expect(ui).toContain("${PFAD_SPIELE.map(pfadZeile).join(\"\")}");
    expect(ui).toContain("<td>${spielName(type)} ${k + 1}</td>");
    expect(ui).toContain("if (ZO.TYPEN.includes(typ)) S.eltSel[typ] = e.target.value;");
  });
});

describe("AK-19.18 Papierblatt und QR", () => {
  it("AK-19.18: Wahl «Otter-Uhr (6 Uhren)»; 6 Uhren, reines Zeitspannen-Blatt 3 Paare; Aufgabe i aus code/i (T-19.18.1)", () => {
    expect(ANSICHT.U!.blattWahl).toBe("Otter-Uhr (6 Uhren)");
    expect(ui).toContain("...Object.entries(ANSICHT).map(([id, a]) => [id, a.blattWahl])");
    expect(ZO.BLATT_ANZAHL.U).toBe(6);
    const a = ZO.makeSheet("U2-T5HQ9")!;
    expect(a.tasks).toHaveLength(6);
    a.tasks.forEach((t, i) => { if (t.seed.split("/").length === 2) expect(uh(t)).toEqual(uh(ZO.makeTask("U", 2, "U2-T5HQ9/" + (i + 1), "2c"))); });
    expect(ZO.makeSheet("U3C-T5HQ9")!.tasks).toHaveLength(3);
    expect(ZO.makeSheet("u2-t5hq9")!.tasks.map((t) => t.sol)).toEqual(a.tasks.map((t) => t.sol));
  });
  it("AK-19.18: Stufe 3: 1 bis 4 aus 3b, 5 und 6 Zeitspannen aus 3d; Blätter mit Buchstaben rein", () => {
    const s3 = ZO.makeSheet("U3-T5HQ9")!;
    expect(s3.tasks.map((t) => t.station)).toEqual(["3b", "3b", "3b", "3b", "3d", "3d"]);
    expect(s3.tasks.map((t) => uh(t).art)).toEqual(["ablesen", "ablesen", "ablesen", "ablesen", "spanne", "spanne"]);
    expect(ZO.makeSheet("U3A-T5HQ9")!.tasks.every((t) => t.station === "3a")).toBe(true);
    expect(UU.blattAnleitung({ level: 3, station: "3d" })).toContain("1 bis 4");
  });
  it("AK-19.18: Blatt-HTML: ohne Band und Farbe, Minutenzeiger nach dem Stundenzeiger, Linien mit «Stunde» und «Minuten», Satz und Fuss (T-19.18.2)", () => {
    const t = zeit("1d", 3, 15);
    const h = UU.brettHtml(t, 0, { static: true }, { aktiv: null, hinweis: null });
    expect(h).toContain('viewBox="-104 -104 208 208"');
    expect(h).not.toContain("u-band");
    expect(h.indexOf('class="u-zm"')).toBeGreaterThan(h.indexOf('class="u-zh"'));
    expect(h).toContain("<span>Stunde</span><span>Minuten</span>");
    expect(h).not.toContain("data-act");
    expect(UU.blattAnleitung({ level: 2, station: "2c" })).toBe('<p class="instr">Wie spät ist es? Schreibe die Zeit unter jede Uhr.</p>');
    expect(ANSICHT.U!.blattFuss).toBe("Fertig? Prüfe deine Zeiten!");
    // schwarz-weiss: Minutenzeiger weiss mit schwarzem Umriss über Tokens
    expect(css).toContain(".sheet .uhr .u-zm{fill:var(--card);stroke:var(--druck);stroke-width:2}");
    const sp = UU.brettHtml(mit("3c", () => true), 0, { static: true }, { aktiv: null, hinweis: null });
    expect(sp).toContain("<span>von</span>"); expect(sp).toContain(" Minuten</div>");
  });
  it("AK-19.18: Lösung für die Eltern blau in den Linien, Minuten zweistellig (T-19.18.3)", () => {
    const t = zeit("2a", 4, 5);
    const h = UU.brettHtml(t, 0, { static: true, sol: true }, { aktiv: null, hinweis: null });
    expect(h).toContain('<b class="sol">4</b>'); expect(h).toContain('<b class="sol">05</b>');
    expect(css).toContain(".sheet .ulinie .sol{color:var(--blatt-loesung)}");
  });
  it("AK-19.18: Blatt Stufe 3: Uhren 1 bis 4 in zwei Zeilen zu je zwei, engere Abstände im Druck für Reserve zur A4-Höhe; Lösung über das Token (Nachbesserung 7. Dezember 2026)", () => {
    expect(css).toContain(".sheet .tasks.u:has(.paar)>div:not(:has(.paar)){grid-column:span 3}");
    const druck = css.slice(css.indexOf("@media print{"));
    expect(druck).toContain(".sheet .tasks.u:has(.paar){row-gap:var(--blatt-uhr-zeile)}");
    expect(druck).toContain(".sheet .tasks.u:has(.paar) .uhr-blatt{gap:var(--rand-fein)}");
    // Uhren und Paare behalten ihre Druckgrösse
    expect(druck).toContain(".sheet .uhr{width:var(--uhr-druck);height:var(--uhr-druck)}");
    expect(css).toContain("--uhr-druck:55mm;"); expect(css).toContain("--uhr-druck-paar:36mm;");
    expect(css).toContain(".sheet .cell.sol{color:var(--blatt-loesung);");
    expect(css).not.toMatch(/\.sheet \.cell\.sol\{color:#/);
    // Stufe 3: vier Uhren und zwei Paare (Reihenfolge der Zellen im Raster)
    const s3 = ZO.makeSheet("U3-K7P2Q")!;
    expect(s3.tasks.map((t) => UU.brettHtml(t, 0, { static: true }, { aktiv: null, hinweis: null }).includes("uhr-blatt paar"))).toEqual([false, false, false, false, true, true]);
  });
  it("AK-19.18: Code der Adresse ergibt dasselbe Blatt (T-19.18.4)", () => {
    const a = ZO.makeSheet("U2-K7P2Q")!;
    const adr = "https://goerks.github.io/zahlenotter/#" + encodeURIComponent(a.code);
    const b = ZO.makeSheet(ZO.parseCode(decodeURIComponent(adr.split("#")[1]))!.code)!;
    expect(b.tasks.map((t) => uh(t))).toEqual(a.tasks.map((t) => uh(t)));
  });
  it("AK-19.18: Prüfen am Tablet: richtig (auch +12), ein Feld falsch, Minuten über 59 bleibt offen ohne Fehler (T-19.18.5)", () => {
    const sh = ZO.makeSheet("U2-T5HQ9")!;
    sh.tasks.forEach((t) => { t.val = t.sol.map(String); });
    sh.tasks[0].val[0] = String(sh.tasks[0].sol[0] === 12 ? 0 : sh.tasks[0].sol[0] + 12);
    sh.tasks[1].val[1] = String((sh.tasks[1].sol[1] + 5) % 60);
    sh.tasks[2].val[1] = "75";
    expect(ZO.vorpruefung(sh.tasks[2])).toBe("minutenZuGross");
    const res = sh.tasks.map((t, i) => (i === 2 ? "open" : ZO.checkTask(t).status));
    expect(res).toEqual(["ok", "wrong", "open", "ok", "ok", "ok"]);
    expect(sh.tasks[1].st).toEqual(["ok", "bad"]);
    expect(sh.tasks[2].errors).toBe(0);
  });
});

describe("AK-19.19 Pfeiltasten (AK-24.1)", () => {
  it("AK-19.19: Felder Stunde und Minuten sind offene Felder für ↑ ↓ (button.cell mit data-act=\"cell\"), grüne nicht", () => {
    const t = zeit("1d", 3, 45);
    const offene = (x: ZO.Task) => (UU.brettHtml(x, 2, {}, { aktiv: 0, hinweis: null }).match(/<button class="cell[^"]*" data-act="cell" data-t="2" data-i="\d"/g) || []).length;
    expect(offene(t)).toBe(2);
    t.st[0] = "ok"; t.val[0] = "3";
    expect(offene(t)).toBe(1);
    expect(offene(mit("3c", () => true))).toBe(1);
  });
  it("AK-19.19: ↑ ↓ ohne Weiche für die Uhr in pfeilSenkrecht (T-19.19.1)", () => {
    const f = ui.slice(ui.indexOf("function pfeilSenkrecht(richtung)"), ui.indexOf("function feldZeigen()"));
    expect(f.match(/t\.type === "[A-Z]"/g)).toEqual(['t.type === "H"', 't.type === "H"']);
  });
  it("AK-19.19: Stunde und Minuten nebeneinander: ↑ ↓ ohne Wirkung; Prüfmodus mit Uhren untereinander: zur Aufgabe darüber bzw. darunter", () => {
    const h = { key: "0:0", x: 300, y: 500, h: 64 }, m = { key: "0:1", x: 440, y: 500, h: 64 };
    for (const r of ["auf", "ab"] as const) { expect(feldSenkrecht([h, m], h, r)).toBeNull(); expect(feldSenkrecht([h, m], m, r)).toBeNull(); }
    const blatt = [0, 1, 2].flatMap((a) => [{ key: a + ":0", x: 300, y: 300 + a * 360, h: 64 }, { key: a + ":1", x: 440, y: 300 + a * 360, h: 64 }]);
    expect(feldSenkrecht(blatt, blatt[2], "auf")!.key).toBe("0:0");
    expect(feldSenkrecht(blatt, blatt[3], "ab")!.key).toBe("2:1");
    expect(feldSenkrecht(blatt, blatt[0], "auf")).toBeNull();
  });
});

describe("AK-19.20 Darstellung (Stilregeln; gemessen im Browser in der Sitzung)", () => {
  const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
  const natelStart = css.indexOf("@media (max-width:600px){");
  it("AK-19.20: neue Tokens in :root, feste Farben nur dort; keine Farbwerte in uhr-ui.ts; kein Orange an der Uhr (T-19.20.1)", () => {
    for (const n of ["uhr", "uhr-blatt", "uhr-rand", "uhr-strich", "uhr-strich-fein", "uhr-zahl", "uhr-stunde", "uhr-minute", "uhr-ring", "uhr-ring-ink", "uhr-hilfe", "uhr-hilfe-l", "uhr-hilfe-ink"]) expect(root, n).toContain(`--${n}:`);
    expect(uhrUiSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|fill="(?!none)|stroke="(?!currentColor)/);
    const block = css.slice(css.indexOf("/* Otter-Uhr (Ticket 19): Zifferblatt als SVG"), css.indexOf("/* Natel (schmaler als 600 px)"));
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(block).not.toContain("--orange");
    const blatt = css.slice(css.indexOf("/* Otter-Uhr auf dem Blatt"), css.indexOf("@media print{"));
    expect(blatt).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it("AK-19.20: Uhr mit role=img und Beschreibung der Zeiger, nie die Lösung als Zeit; Felder «Stunde» und «Minuten» (T-19.20.2)", () => {
    const t = zeit("1d", 3, 45);
    const h = UU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect(h).toContain('role="img" aria-label="Uhr. Der kurze Zeiger steht zwischen 3 und 4, nahe bei der 4. Der lange Zeiger zeigt auf die 9."');
    for (const s of ST) for (const x of aufgaben(s.id).slice(0, 50)) {
      const lbl = [...UU.brettHtml(x, 0, {}, { aktiv: 0, hinweis: null }).matchAll(/<svg class="uhr"[^>]*aria-label="([^"]+)"/g)].map((m) => m[1]);
      for (const l of lbl) expect(l).not.toContain(":");
    }
    expect(h).toContain('aria-label="Stunde"'); expect(h).toContain('aria-label="Minuten"');
    expect(UH.zeigerBeschreibung(4, 38)).toBe("Der kurze Zeiger steht zwischen 4 und 5, nahe bei der 5. Der lange Zeiger steht 3 kleine Striche nach der 7.");
    expect(UH.zeigerBeschreibung(4, 0)).toBe("Der kurze Zeiger zeigt auf die 4. Der lange Zeiger zeigt auf die 12.");
  });
  it("AK-19.20: Grösse der Uhr: iPad hoch 400 px, Querformat 440 px links, Natel bis 300 px nur im Natel-Block (Nachbesserung 7. Dezember 2026); zwei Uhren der Spanne im Natel je 46 %", () => {
    expect(root).toContain("--uhr:clamp(240px,min(88vw,44vh),400px);");
    const querStart = css.indexOf("@media (orientation:landscape) and (min-width:900px) and (max-height:1000px){");
    const quer = css.slice(querStart, natelStart);
    // Ticket 33: Formel mit --sicht-h und Reserve als Token, ohne --leiste-h (die Leiste steht rechts)
    expect(quer).toContain(":root{--uhr:clamp(260px,calc(var(--sicht-h) - env(safe-area-inset-bottom) - var(--uhr-reserve-quer)),440px);");
    expect(quer).toContain(".spiel-u>.stage{display:contents}");
    expect(quer).toContain(".spiel-u .uhr-buehne{grid-column:1;grid-row:3 / span 3;"); // Ticket 33: ohne Reihe für Knöpfe
    const natel = css.slice(natelStart);
    expect(natel).toContain(":root{--uhr:clamp(240px,min(88vw,42vh),300px);");
    expect(css.slice(0, natelStart)).not.toContain("300px);");
    expect(natel).toContain(".uhr-paar .uhr{width:calc(46vw - var(--abstand-s));");
    expect(natel).not.toContain("position:sticky"); // Ticket 33: nichts klebt mehr ausser der Ziffernleiste
    expect(css.slice(0, natelStart)).not.toContain("46vw");
  });
  it("AK-19.20: Querformat: Regeln für Plitsch und Ziffernblock vom Kiosk mitbenutzt (Selektor ergänzt, nicht kopiert)", () => {
    expect(css).toContain(".spiel-u>.coach,.spiel-k>.coach,.spiel-s>.coach{margin-top:0;min-height:var(--coach-quer-min);"); // Ticket 36: .spiel-s am Ende der Liste
    // Ticket 33: Knöpfe und Ziffern stehen in der Leiste; ihre Lage über der rechten Spalte teilen Uhr und Kiosk
    expect(css).not.toContain(".spiel-u>.pad");
    // Ticket 33, Befund B1: die Uhr hat die Leiste erst ab 620 px Höhe rechts (eigener Block, gleiche Regeln; AK-33.6 prüft die Gleichheit)
    expect(css).toContain(".spiel-k>.leiste,.spiel-z>.leiste,");
    expect(css).toContain(".spiel-u>.leiste{--app-innen:");
    expect(ui).toContain('${ansicht(t.type) ? " spiel-" + t.type.toLowerCase() : ""}');
  });
  it("AK-19.20: Querformat und Desktop: Plitsch hat Platz für fünf Zeilen wie im Kiosk, damit die Uhr nicht springt (Nachbesserung 7. Dezember 2026)", () => {
    const querStart = css.indexOf("@media (orientation:landscape) and (min-width:900px) and (max-height:1000px){");
    const quer = css.slice(querStart, natelStart);
    expect(css).toContain("--coach-quer-min:152px;");
    expect(quer).toContain(".spiel-u>.coach,.spiel-k>.coach,.spiel-s>.coach{margin-top:0;min-height:var(--coach-quer-min);"); // Ticket 36: .spiel-s am Ende der Liste
    expect(css).not.toContain("--uhr-coach-min");
    expect(quer).toContain(".spiel-u{display:grid;");
  });
  it("AK-19.20: Felder als Knöpfe .cell (mindestens 48 px), weniger Bewegung ohne Animation der Punkte", () => {
    expect(css).toContain("button.cell{min-height:48px}");
    expect(css).toContain(".uhr-antwort .cell{width:var(--feld-b);height:max(var(--touch),calc(var(--feld-b) * .62));");
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.uhr .u-punkt.zaehl{animation:none}}");
  });
});

describe("AK-19.21 Bestehendes bleibt", () => {
  it("AK-19.21: Mauer, Reihe und Puzzle gehen weiter über die bisherigen Weichen, Kiosk über die Schnittstelle", () => {
    expect(ALTE_WEICHEN).toEqual(["M", "R", "H"]);
    for (const ty of ZO.TYPEN) expect(!!(ZO.LOGIK[ty] && ANSICHT[ty]) !== ALTE_WEICHEN.includes(ty), ty).toBe(true);
    expect(ui).toContain("const BRETT = { M: mauerHtml, R: reiheHtml, H: puzzleHtml };");
  });
  it("AK-19.21: Kiosk: eine Hilfestufe vor dem Aufdecken wie bisher (applyHint mit hilfeStufen, Standard 1)", () => {
    expect(ZO.LOGIK.K!.hilfeStufen).toBeUndefined();
    expect(ZO.LOGIK.U!.hilfeStufen).toBe(2);
  });
});
