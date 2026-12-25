// Otter-Kiosk (Ticket 18): Generator, Stationen, Eingabe, Prüfen, Hilfen, Darstellung, Codes, Speicher, Startseite,
// Elternseite, Papierblatt. Testnamen tragen die Nummer des Abnahmekriteriums (AK-18.n) und des Testfalls (T-18.n.m).
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import * as ZO from "../src/logic";
import * as KI from "../src/kiosk";
import * as KU from "../src/kiosk-ui";
import * as Store from "../src/storage";
import * as P from "../src/progress";
import * as Pfad from "../src/pfad";
import { ANSICHT, ALTE_WEICHEN } from "../src/spielansicht";
import { SPIELE, NEUESTER_STAND, PFAD_SPIELE, spielName } from "../src/spiele";
import { neuSatz, startHtml } from "../src/start";
import { feldSenkrecht } from "../src/navigation";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const kioskSrc = readFileSync(new URL("../src/kiosk.ts", import.meta.url), "utf8");
const kioskUiSrc = readFileSync(new URL("../src/kiosk-ui.ts", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8").replace(/\s+/g, " ");

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => { const r = ZO.rngFrom("ki" + k); return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(""); };
const N = 1500;
const ST = ZO.STATIONS.K;
const task = (station: string, seed: string) => ZO.makeTask("K", +station[0] as ZO.Level, seed, station);
const alle = (station: string) => Array.from({ length: N }, (_, k) => task(station, seedOf(k)));
const cache: Record<string, ZO.Task[]> = {};
const aufgaben = (station: string) => (cache[station] ||= alle(station));
const kio = (t: ZO.Task) => t.kiosk!;
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const MUENZEN = [5, 10, 20, 50, 100, 200, 500], NOTEN = [1000, 2000, 5000, 10000];
/** Aufgabe mit fester Lösung bauen (für Prüfen und Sätze) */
function mit(station: string, pred: (t: ZO.Task) => boolean): ZO.Task {
  for (let k = 0; k < 5000; k++) { const t = task(station, seedOf(k)); if (pred(t)) return t; }
  throw new Error("keine passende Aufgabe in " + station);
}
const tippen = (t: ZO.Task, fr: string, rp?: string) => { if (!t.given[0] && t.st[0] !== "ok") t.val[0] = fr; if (rp !== undefined && t.st[1] !== "ok") t.val[1] = rp; };

afterEach(() => vi.restoreAllMocks());

describe("AK-18.1 Generator", () => {
  it("AK-18.1: gleicher Code ergibt dieselbe Aufgabe inklusive Stücke, Reihenfolge, Ware, Preis, Bezahlung (T-18.1.1)", () => {
    for (const s of ST) {
      const verschieden = new Set<string>();
      for (let k = 0; k < N; k++) {
        const a = task(s.id, seedOf(k)), b = task(s.id, seedOf(k));
        expect(b.sol).toEqual(a.sol);
        expect(b.given).toEqual(a.given);
        expect(kio(b)).toEqual(kio(a));
        verschieden.add(JSON.stringify(kio(a)));
      }
      expect(verschieden.size, s.id).toBeGreaterThanOrEqual(20);
    }
  });
  it("AK-18.1: kein Zufall ausserhalb des Seeds, auch die Darstellung hängt nur am Seed (T-18.1.2)", () => {
    const spy = vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Math.random benutzt"); });
    for (const s of ST) for (let k = 0; k < 50; k++) {
      const a = task(s.id, seedOf(k)), b = task(s.id, seedOf(k));
      const z = { aktiv: 0, hinweis: null };
      expect(KU.brettHtml(a, 0, {}, z)).toBe(KU.brettHtml(b, 0, {}, z));
      expect(KU.startSatz(a, k)).toBe(KU.startSatz(b, k));
    }
    expect(spy).not.toHaveBeenCalled();
  });
  it("AK-18.1: nur echte Schweizer Werte, Rappen in 5er-Schritten (T-18.1.3, T-18.1.4)", () => {
    expect(KI.GELD.map((g) => g.wert)).toEqual([...MUENZEN, ...NOTEN]);
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const k = kio(t);
      for (const v of k.stuecke) expect(MUENZEN.includes(v) || NOTEN.includes(v), String(v)).toBe(true);
      for (const v of [k.loesung, k.preis ?? 0, k.bezahlt ?? 0, sum(k.stuecke)]) { expect(Number.isInteger(v)).toBe(true); expect(v % 5).toBe(0); expect(v).toBeGreaterThanOrEqual(0); }
    }
  });
  it("AK-18.1: ungültige Eingaben stürzen nicht ab, unbekannte Station nimmt die Standard-Station (T-18.1.5)", () => {
    expect(ZO.makeTask("K", 2, "ABCDE", "9z").station).toBe("2c");
    expect(ZO.makeTask("K", 3, "ABCDE", "3x").station).toBe("3d");
    expect(ZO.makeTask("K", 1, "").station).toBe("1c");
    expect(ZO.makeTask("K", 2, "ABCDE", "9z").sol).toEqual(ZO.makeTask("K", 2, "ABCDE").sol);
  });
});

describe("AK-18.2 Stationen und Geld", () => {
  const jede = (id: string, f: (t: ZO.Task) => void) => aufgaben(id).forEach(f);
  const kommtVor = (id: string, f: (t: ZO.Task) => boolean) => aufgaben(id).some(f);
  it("AK-18.2: Grenzen jeder Station aus der Tabelle (Geld, Anzahl Stücke, Summe, höchstens 4 gleiche, Pflichtstück) (T-18.2.1 bis T-18.2.8)", () => {
    for (const s of ST) {
      const d = KI.KIOSK_DIMS[s.id];
      if (d.art !== "betrag") continue;
      const erlaubt = [...d.muenzen, ...d.noten];
      jede(s.id, (t) => {
        const st = kio(t).stuecke, sm = sum(st);
        expect(st.every((v) => erlaubt.includes(v)), s.id).toBe(true);
        expect(st.length).toBeGreaterThanOrEqual(d.stuecke[0]);
        expect(st.length).toBeLessThanOrEqual(d.stuecke[1]);
        expect(sm).toBeGreaterThanOrEqual(Math.max(5, d.summe[0]));
        expect(sm).toBeLessThanOrEqual(d.summe[1]);
        for (const v of new Set(st)) expect(st.filter((x) => x === v).length).toBeLessThanOrEqual(KI.MAX_GLEICHE);
        if (d.pflicht != null) expect(st).toContain(d.pflicht);
        const rp = st.filter((v) => v < 100);
        if (d.gemischt) { expect(rp.length).toBeGreaterThan(0); expect(st.some((v) => v >= 100 && v < 1000)).toBe(true); }
        if (d.rappenUnter1) expect(sum(rp)).toBeLessThan(100);
      });
      // jedes erlaubte Stück kommt in der Station vor
      for (const v of erlaubt) expect(kommtVor(s.id, (t) => kio(t).stuecke.includes(v)), `${s.id}: ${v}`).toBe(true);
    }
  });
  it("AK-18.2: 1a geordnet, ab 1b durcheinander und nie zufällig geordnet (T-18.2.1, T-18.2.2)", () => {
    jede("1a", (t) => { expect(kio(t).stuecke).toEqual(KI.geordnet(kio(t).stuecke)); expect(kio(t).geordnet).toBe(true); });
    for (const id of ["1b", "1c", "2a", "2b", "2c", "3a", "3b"]) jede(id, (t) => {
      const st = kio(t).stuecke;
      if (new Set(st).size > 1) expect(st, id).not.toEqual(KI.geordnet(st));
      expect(kio(t).geordnet).toBe(false);
    });
  });
  it("AK-18.2: Klasse 1 nur Franken; 1a bis 10 Fr. und höchstens 5 Stücke; 1c über 10 Fr. bis 20 Fr., höchstens 7 Stücke (T-18.2.1, T-18.2.3)", () => {
    for (const id of ["1a", "1b", "1c"]) jede(id, (t) => expect(kio(t).stuecke.every((v) => [100, 200, 500].includes(v))).toBe(true));
    jede("1a", (t) => { expect(kio(t).loesung).toBeLessThanOrEqual(1000); expect(kio(t).stuecke.length).toBeLessThanOrEqual(5); });
    jede("1c", (t) => { expect(kio(t).loesung).toBeLessThanOrEqual(2000); expect(kio(t).stuecke.length).toBeLessThanOrEqual(7); });
    expect(kommtVor("1c", (t) => kio(t).loesung > 1000)).toBe(true);
  });
  it("AK-18.2: 2a nur 10, 20, 50 Rp. und unter 1 Fr.; 2b und 2c nie 5 Rp. und nie Noten; 3a 5 Rp. und Rappen zusammen ab 1 Fr. kommen vor (T-18.2.4 bis T-18.2.7)", () => {
    jede("2a", (t) => { expect(kio(t).loesung).toBeGreaterThan(0); expect(kio(t).loesung).toBeLessThan(100); });
    for (const id of ["2b", "2c"]) jede(id, (t) => expect(kio(t).stuecke.some((v) => v === 5 || v >= 1000)).toBe(false));
    jede("2b", (t) => expect(kio(t).stuecke).not.toContain(500));
    for (const r of [15, 35, 85]) expect(kommtVor("3a", (t) => kio(t).loesung % 100 === r), String(r)).toBe(true);
    expect(kommtVor("3a", (t) => sum(kio(t).stuecke.filter((v) => v < 100)) >= 100)).toBe(true);
    jede("3a", (t) => expect(kio(t).stuecke.some((v) => v >= 1000)).toBe(false));
  });
  it("AK-18.2: 3b Noten 10, 20, 50 Fr. (nie 100), höchstens 8 Stücke, 1 bis 3 Noten, höchstens 7 Münzen (T-18.2.8)", () => {
    jede("3b", (t) => {
      const st = kio(t).stuecke, n = st.filter((v) => v >= 1000);
      expect(st.length).toBeLessThanOrEqual(8);
      expect(n.length).toBeGreaterThanOrEqual(1);
      expect(n.length).toBeLessThanOrEqual(3);
      expect(st.length - n.length).toBeLessThanOrEqual(7);
      expect(st).not.toContain(10000);
    });
  });
  it("AK-18.2: Rückgeld 3c und 3d: Bezahlung, Preis mit Rappen über der Mindeststufe, zwei Sprünge, Rückgeld > 0, ≠ Preis, < Bezahlung (T-18.2.9, T-18.2.10)", () => {
    for (const [id, bez, max] of [["3c", [500, 1000], 1000], ["3d", [2000, 5000, 10000], 10000]] as const) {
      const d = KI.KIOSK_DIMS[id];
      jede(id, (t) => {
        const k = kio(t);
        expect(bez).toContain(k.bezahlt);
        expect(k.preis! % 5).toBe(0);
        expect(k.preis! % 100).not.toBe(0);
        expect(k.preis!).toBeGreaterThan(d.preisUeber[k.bezahlt!]);
        expect(k.preis!).toBeLessThan(k.bezahlt!);
        expect(Math.ceil(k.preis! / 100) * 100).toBeLessThan(k.bezahlt!);
        expect(k.loesung).toBe(k.bezahlt! - k.preis!);
        expect(k.loesung).toBeGreaterThan(0);
        expect(k.loesung).toBeLessThan(k.bezahlt!);
        expect(k.loesung).toBeLessThanOrEqual(max);
        expect(k.loesung).not.toBe(k.preis);
        expect(k.stuecke).toEqual([]);
      });
      for (const b of bez) expect(kommtVor(id, (t) => kio(t).bezahlt === b), `${id}: ${b}`).toBe(true);
    }
  });
  it("AK-18.2: Waren nur aus der Liste der Station (T-18.2.11)", () => {
    jede("3c", (t) => expect(["Glace", "Gipfeli", "Apfel", "Sirup", "Weggli"]).toContain(kio(t).ware));
    jede("3d", (t) => expect(["Ball", "Buch", "Rucksack", "Spielzeugboot"]).toContain(kio(t).ware));
    for (const w of [...KI.KIOSK_DIMS["3c"].waren, ...KI.KIOSK_DIMS["3d"].waren]) { expect(KI.WARE_ARTIKEL[w]).toMatch(/^eine?n?$/); expect(KU.wareHtml(w)).toMatch(/<path|<circle|<rect|<ellipse/); }
  });
  it("AK-18.2: Antwort passt in die Felder: Fr. höchstens 3 Ziffern, Rp. 0 bis 95 (T-18.2.12)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      expect(t.sol[0]).toBeLessThanOrEqual(999);
      if (t.sol.length > 1) { expect(t.sol[1]).toBeGreaterThanOrEqual(0); expect(t.sol[1]).toBeLessThanOrEqual(95); }
    }
  });
  it("AK-18.2: eine Stellschraube je Schritt, mit den zwei benannten Ausnahmen 1c → 2a (Klassenwechsel) und 3b → 3c (neue Art) (TE Abschnitt 3)", () => {
    const schrauben = (id: string) => { const d = KI.KIOSK_DIMS[id]; return { art: d.art, geld: JSON.stringify([d.muenzen, d.noten, d.stuecke, d.summe, d.gemischt, d.rappenUnter1, d.pflicht, d.notenAnzahl, d.maxMuenzen, d.bezahlt, d.preisUeber]), ordnung: d.geordnet }; };
    for (let i = 1; i < ST.length; i++) {
      const a = schrauben(ST[i - 1].id), b = schrauben(ST[i].id);
      const n = (["art", "geld", "ordnung"] as const).filter((k) => a[k] !== b[k]).length;
      const pfad = ST[i - 1].id + "→" + ST[i].id;
      if (pfad === "3b→3c") expect(n).toBe(2); else expect(n, pfad).toBe(1);
    }
  });
});

describe("AK-18.3 Aufgabenarten", () => {
  it("AK-18.3: 1a bis 3b nur «Betrag zählen», 3c und 3d nur «Rückgeld» (T-18.3.1)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) expect(kio(t).art).toBe(["3c", "3d"].includes(s.id) ? "rueckgeld" : "betrag");
  });
  it("AK-18.3: Lösung unabhängig nachgerechnet, als Paar (Fr., Rp.) mit Rp. 0 bis 95; Klasse 1 nur Fr. (T-18.3.2, T-18.3.3)", () => {
    for (const s of ST) for (const t of aufgaben(s.id)) {
      const k = kio(t);
      let rp = 0;
      if (k.art === "betrag") for (const v of k.stuecke) rp += v; else rp = k.bezahlt! - k.preis!;
      if (s.level === 1) { expect(t.sol).toEqual([rp / 100]); expect(rp % 100).toBe(0); }
      else expect(t.sol).toEqual([Math.floor(rp / 100), rp % 100]);
    }
  });
});

describe("AK-18.4 Eingabe", () => {
  it("AK-18.4: Felder je Station: Klasse 1 nur Fr., 2a Fr. mit 0 vorgegeben, sonst Fr. und Rp. offen (T-18.4.1)", () => {
    for (const s of ST) {
      const t = aufgaben(s.id)[0];
      if (s.level === 1) { expect(t.sol).toHaveLength(1); expect(t.given).toEqual([false]); }
      else if (s.id === "2a") { expect(t.given).toEqual([true, false]); expect(t.sol[0]).toBe(0); expect(t.st[0]).toBe("given"); }
      else expect(t.given).toEqual([false, false]);
    }
  });
  it("AK-18.4: Fr. höchstens 3 Ziffern, Rp. höchstens 2; in ui.ts fragt digit() nur maxStellen (T-18.4.2)", () => {
    const t = aufgaben("2c")[0];
    expect(ZO.maxStellen(t, 0)).toBe(3);
    expect(ZO.maxStellen(t, 1)).toBe(2);
    expect(ZO.maxStellen(ZO.makeTask("M", 2, "K7P2Q"), 1)).toBe(3);
    expect(ui).toContain("t.val[a.i] = ZO.tippeZiffer(t, a.i, d);");
    const w = ZO.makeTask("K", t.level, t.seed, t.station); // frische Kopie, der Cache bleibt leer
    w.val[0] = "12"; expect(ZO.tippeZiffer(w, 0, "3")).toBe("123"); w.val[0] = "123"; expect(ZO.tippeZiffer(w, 0, "4")).toBe("123");
    w.val[1] = "5"; expect(ZO.tippeZiffer(w, 1, "0")).toBe("50"); w.val[1] = "50"; expect(ZO.tippeZiffer(w, 1, "1")).toBe("50");
  });
  it("AK-18.4: führende Null wird ersetzt, falsches Feld ersetzt, Rücktaste, kein automatischer Sprung (T-18.4.3 bis T-18.4.6)", () => {
    const d = ui.slice(ui.indexOf("  function digit(d) {"), ui.indexOf("  function backspace() {"));
    expect(d).toContain("t.val[a.i] = ZO.tippeZiffer(t, a.i, d);");
    { const c = aufgaben("2c")[0], k = ZO.makeTask("K", c.level, c.seed, c.station); k.val[0] = "0"; expect(ZO.tippeZiffer(k, 0, "4")).toBe("4"); k.val[1] = "0"; expect(ZO.tippeZiffer(k, 1, "0")).toBe("0"); }
    expect(ZO.LOGIK.K?.fuehrendeNull).toBeUndefined();
    expect(d).toContain('if (t.st[a.i] === "bad") { t.st[a.i] = ""; t.val[a.i] = ""; }');
    expect(d).not.toMatch(/step\(/); // kein Sprung ins nächste Feld
    expect(ui).toContain("t.val[a.i] = t.val[a.i].slice(0, -1);");
  });
  it("AK-18.4: Wechsel ins Feld Rp.: Satz «Die Franken hast du. Jetzt die Rappen.» nur, wenn die Franken dastehen", () => {
    const t = aufgaben("2c")[0];
    expect(KU.KIOSK_ANSICHT.wechselSatz(t, 1)).toBeNull();
    t.val[0] = "3";
    expect(KU.KIOSK_ANSICHT.wechselSatz(t, 1)).toBe("Die Franken hast du. Jetzt die Rappen.");
    expect(KU.KIOSK_ANSICHT.wechselSatz(t, 0)).toBeNull();
    expect(ui).toContain('case "next": step(1); wechsel(); break;');
    expect(ui).toContain('case "cell": S.active = { t: +d.t, i: +d.i }; wechsel(); break;');
  });
});

describe("AK-18.5 Eingaberegeln ohne Fehler", () => {
  it("AK-18.5: ein leeres Feld ist kein Fehler und nie stillschweigend 0 (T-18.5.1)", () => {
    const t = aufgaben("2c")[0];
    tippen(t, "3", "");
    expect(ZO.vorpruefung(t)).toBe("leerRp");
    t.val[0] = ""; t.val[1] = "";
    expect(ZO.vorpruefung(t)).toBe("leer2");
    expect(KU.KIOSK_SAETZE.leer2).toBe("Fülle erst beide Felder aus. Keine Rappen? Dann tippe 0.");
    expect(t.errors).toBe(0);
    expect(t.st).toEqual(["", ""]);
    // doCheck fragt die Vorprüfung vor checkTask: kein Fehler, nichts orange
    const dc = ui.slice(ui.indexOf("  function doCheck() {"), ui.indexOf("  function doHint() {"));
    expect(dc.indexOf("ZO.vorpruefung(t)")).toBeLessThan(dc.indexOf("ZO.checkTask(t)"));
    expect(dc).toContain('if (vp) { S.msg = satzFuer(t, vp); S.mood = "think"; return; }'); // Ticket 19: satzFuer nimmt sonst saetze(t.type)[vp]
  });
  it("AK-18.5: genau ein leeres Feld hat einen eigenen Satz; nur Rp. leer: «Keine Rappen? Dann tippe 0.» (Nachbesserung UX L3)", () => {
    // Klasse 1: ein einziges Feld
    expect(ZO.vorpruefung(aufgaben("1c")[0])).toBe("leer1");
    // Station 2a: Fr. ist mit 0 vorgegeben, nur das Feld Rp. ist offen; kein Rappen-Hinweis (Rp. ist dort nie 0)
    expect(ZO.vorpruefung(aufgaben("2a")[0])).toBe("leer1");
    // nur Fr. leer
    const t = aufgaben("2c")[2];
    tippen(t, "", "40");
    expect(ZO.vorpruefung(t)).toBe("leer1");
    // Franken eingetippt, Rp. leer
    tippen(t, "7", "");
    expect(ZO.vorpruefung(t)).toBe("leerRp");
    // Franken schon grün, Rp. leer
    t.st[0] = "ok"; t.val[0] = String(t.sol[0]);
    expect(ZO.vorpruefung(t)).toBe("leerRp");
    expect(KU.KIOSK_SAETZE.leer1).toBe("Tippe zuerst eine Zahl ins leere Feld.");
    expect(KU.KIOSK_SAETZE.leerRp).toBe("Keine Rappen? Dann tippe 0.");
    expect(t.errors).toBe(0);
    // im Prüfmodus des Blatts zählen leere Felder wie bisher als offen (alle Schlüssel beginnen mit «leer»)
    for (const k of ["leer1", "leerRp", "leer2"]) expect(k.startsWith("leer")).toBe(true);
  });
  it("AK-18.5: Rappen nicht in 5er-Schritten: kein Prüfen, kein Fehler, auch wenn Fr. falsch ist (T-18.5.2)", () => {
    const t = mit("2c", (x) => x.sol[0] !== 9);
    for (const rp of ["7", "33", "99", "1"]) {
      tippen(t, "9", rp);
      expect(ZO.vorpruefung(t), rp).toBe("rp5");
    }
    expect(t.errors).toBe(0);
    expect(t.st).toEqual(["", ""]);
    expect(KU.KIOSK_SAETZE.rp5).toBe("Rappen gibt es nur in 5er-Schritten: 0, 5, 10, 15 … 95.");
    tippen(t, "9", "35");
    expect(ZO.vorpruefung(t)).toBeNull();
  });
  it("AK-18.5: Rp. 100 oder mehr ist nicht eingebbar (2 Ziffern), der Satz dazu entfällt (Klärung 1) (T-18.5.3)", () => {
    expect(KI.maxStellen(aufgaben("2c")[0], 1)).toBe(2);
    expect(Object.values(KU.KIOSK_SAETZE).join(" ")).not.toContain("100 Rappen sind 1 Franken");
  });
  it("AK-18.5: Rp. 0 bei glattem Betrag ist richtig (T-18.5.4)", () => {
    const t = mit("3b", (x) => x.sol[1] === 0);
    tippen(t, String(t.sol[0]), "0");
    expect(ZO.vorpruefung(t)).toBeNull();
    expect(ZO.checkTask(t).status).toBe("ok");
  });
  it("AK-18.5: Mauer, Reihe und Puzzle haben keine Vorprüfung", () => {
    for (const ty of ["M", "R", "H"] as const) expect(ZO.vorpruefung(ZO.makeTask(ty, 2, "K7P2Q"))).toBeNull();
  });
});

describe("AK-18.6 Prüfen je Feld", () => {
  const t390 = () => mit("2b", (x) => x.sol[0] === 3 && x.sol[1] === 90);
  it("AK-18.6: beide richtig: grün, gesperrt, gelöst (T-18.6.1)", () => {
    const t = t390(); tippen(t, "3", "90");
    expect(ZO.checkTask(t).status).toBe("ok");
    expect(t.st).toEqual(["ok", "ok"]);
    expect(t.solved).toBe(true);
  });
  it("AK-18.6: nur Rp. falsch, nur Fr. falsch, beide falsch: je Feld ein Fehler (T-18.6.2 bis T-18.6.4)", () => {
    let t = t390(); tippen(t, "3", "80");
    expect(ZO.checkTask(t).status).toBe("wrong");
    expect(t.st).toEqual(["ok", "bad"]); expect(t.errors).toBe(1);
    t = t390(); tippen(t, "4", "90"); ZO.checkTask(t);
    expect(t.st).toEqual(["bad", "ok"]); expect(t.errors).toBe(1);
    t = t390(); tippen(t, "4", "80"); ZO.checkTask(t);
    expect(t.st).toEqual(["bad", "bad"]); expect(t.errors).toBe(2);
    // nach falschem Prüfen ist das erste falsche Feld aktiv (doCheck, wie bei allen Spielen)
    // Ticket 31: Fokus über ZO.fokusNachFehler; null (Kiosk) = erstes oranges Feld wie bisher
    expect(ui).toContain('const f = ZO.fokusNachFehler(t); const b = f != null ? [0, f] : blanksList().find(([, i]) => t.st[i] === "bad"); if (b) S.active = { t: b[0], i: b[1] };');
    expect(ZO.fokusNachFehler(t)).toBeNull();
  });
  it("AK-18.6: gleiche falsche Zahl nicht doppelt, andere falsche Zahl nochmals; grünes Feld gesperrt (T-18.6.5, T-18.6.6)", () => {
    const t = t390(); tippen(t, "3", "80"); ZO.checkTask(t);
    t.val[1] = "80"; t.st[1] = ""; ZO.checkTask(t);
    expect(t.errors).toBe(1);
    t.val[1] = "70"; t.st[1] = ""; ZO.checkTask(t);
    expect(t.errors).toBe(2);
    expect(t.st[0]).toBe("ok");
    const html = KU.brettHtml(t, 0, {}, { aktiv: null, hinweis: null });
    expect(html).not.toContain('data-i="0"'); // grünes Feld ist kein Knopf mehr
  });
  it("AK-18.6: falsch ist orange, nie rot (Klasse bad, Farbe --orange)", () => {
    expect(css).toContain(".cell.bad{background:var(--orange-l);border:3px solid var(--orange)}");
  });
});

describe("AK-18.7 Fehlerarten und Sätze", () => {
  it("AK-18.7: nur Fr., nur Rp., beide, Klasse 1 (T-18.7.1)", () => {
    let t = mit("2b", (x) => x.sol[0] === 3 && x.sol[1] === 90);
    tippen(t, "4", "90"); ZO.checkTask(t); expect(ZO.befund(t)).toBe("nurFr");
    t = mit("2b", (x) => x.sol[0] === 3 && x.sol[1] === 90); tippen(t, "3", "80"); ZO.checkTask(t); expect(ZO.befund(t)).toBe("nurRp");
    t = mit("2b", (x) => x.sol[0] === 3 && x.sol[1] === 90); tippen(t, "4", "80"); ZO.checkTask(t); expect(ZO.befund(t)).toBe("beide");
    t = mit("1c", (x) => x.sol[0] === 14); tippen(t, "15"); ZO.checkTask(t); expect(ZO.befund(t)).toBe("fr1");
    expect(KU.KIOSK_SAETZE.nurFr).toBe("Die Rappen stimmen! Zähle die Franken nochmals.");
    expect(KU.KIOSK_SAETZE.nurRp).toBe("Die Franken stimmen! Zähle die Rappen nochmals.");
    expect(KU.KIOSK_SAETZE.beide).toBe("Fast! Die orangen Felder stimmen noch nicht. Fang beim grössten Stück an.");
    expect(KU.KIOSK_SAETZE.fr1).not.toMatch(/Rappen/);
  });
  it("AK-18.7: Rückgeld: Preis eingetippt, Bezahltes eingetippt; vertauscht (T-18.7.2, Klärung 15)", () => {
    let t = mit("3c", (x) => kio(x).preis === 370 && kio(x).bezahlt === 500);
    tippen(t, "3", "70"); ZO.checkTask(t); expect(ZO.befund(t)).toBe("preis");
    t = mit("3c", (x) => kio(x).preis === 370 && kio(x).bezahlt === 500);
    tippen(t, "5", "0"); ZO.checkTask(t); expect(ZO.befund(t)).toBe("bezahlt");
    t = mit("3c", (x) => kio(x).preis === 370 && kio(x).bezahlt === 500);
    tippen(t, "30", "1"); ZO.checkTask(t); expect(ZO.befund(t)).toBe("vertauscht");
    // Plitsch spricht von sich in der Ich-Form (Nachbesserung UX L1)
    expect(KU.KIOSK_SAETZE.preis).toBe("Das ist der Preis. Wie viel bekomme ich zurück?");
    expect(KU.KIOSK_SAETZE.bezahlt).toBe("So viel habe ich bezahlt. Wie viel ist übrig?");
    expect(KU.KIOSK_SAETZE.vertauscht).toBe("Schau nochmals: Die Franken kommen ins erste Feld, die Rappen ins zweite.");
    // doCheck nimmt den Befund nach «falsch»
    expect(ui).toContain("const bf = ZO.befund(t); S.msg = bf ? satzFuer(t, bf) : errMsg(r.errs, t.type);");
  });
  it("AK-18.7: überall «nochmals», nie «nochmal» in den Sätzen des Kiosks (Nachbesserung UX L4)", () => {
    for (const [k, v] of Object.entries(KU.KIOSK_SAETZE)) expect(v, k).not.toMatch(/nochmal(?!s)/);
    expect(kioskUiSrc).not.toMatch(/nochmal(?!s)/);
    expect(kioskSrc).not.toMatch(/nochmal(?!s)/);
    expect(KU.KIOSK_SAETZE.knapp).toBe(" Ganz knapp daneben. Zähle nochmals nach.");
  });
  it("AK-18.7: Rückgeld nie gleich dem Preis, darum ist «Preis eingetippt» nie richtig (T-18.7.3, Klärung 6)", () => {
    for (const id of ["3c", "3d"]) for (const t of aufgaben(id)) expect(kio(t).loesung).not.toBe(kio(t).preis);
  });
  it("AK-18.7: Fehlerarten bleiben die vier bisherigen, je Feld klassiert; keine Änderung am Speicher (T-18.7.4, Klärung 8)", () => {
    const t = mit("2b", (x) => x.sol[0] === 3 && x.sol[1] === 90);
    tippen(t, "13", "80");
    const r = ZO.checkTask(t);
    expect(r.errs).toEqual(["zehner", "zehner"]);
    expect(Object.keys(Store.emptyStats().errors)).toEqual(["zehner", "knapp", "dreher", "andere", "doppelt"]); // Ticket 36: Fehlerart «doppelt» dazu
    expect(kioskSrc).not.toMatch(/ErrorKind\s*=|"nurFr"\s*:/);
  });
});

describe("AK-18.8 Hilfen und Kosten", () => {
  it("AK-18.8: «Ordnen»: Noten vor Münzen, nach Wert absteigend (50 vor 20), zurück zur Reihenfolge aus dem Seed, gratis (T-18.8.1)", () => {
    expect(KI.geordnet([20, 50, 1000, 200, 20, 5000])).toEqual([5000, 1000, 200, 50, 20, 20]);
    const t = aufgaben("2c")[3], vorher = KI.anzeigeStuecke(t);
    const r = ZO.werkzeug(t)!;
    expect(r).toMatchObject({ on: true, cost: 0 });
    expect(KI.anzeigeStuecke(t)).toEqual(KI.geordnet(kio(t).stuecke));
    expect(ZO.werkzeug(t)).toMatchObject({ on: false, cost: 0 });
    expect(KI.anzeigeStuecke(t)).toEqual(vorher);
    expect(t.hintsUsed).toBe(0);
    expect(KU.werkzeugKnopf(t)).toContain('aria-pressed="false"');
    ZO.werkzeug(t);
    expect(KU.werkzeugKnopf(t)).toContain('aria-pressed="true"');
    expect(KU.werkzeugKnopf(t)).toContain("Durcheinander");
  });
  it("AK-18.8: in Station 1a gibt es keinen Knopf «Ordnen» (Klärung 5)", () => {
    expect(KU.werkzeugKnopf(aufgaben("1a")[0])).toBe("");
    expect(KU.werkzeugKnopf(aufgaben("1b")[0])).toContain("Ordnen");
  });
  it("AK-18.8: Zusatz zu 50 und 20 Rp. nur, wenn beide auf dem Tresen liegen (T-18.8.2)", () => {
    const beide = mit("2c", (x) => kio(x).stuecke.includes(50) && kio(x).stuecke.includes(20));
    const nicht = mit("2c", (x) => !(kio(x).stuecke.includes(50) && kio(x).stuecke.includes(20)));
    expect(KI.ordnenSatz(beide)).toContain("Achtung: Das 50-Rappen-Stück ist klein, aber mehr wert.");
    expect(KI.ordnenSatz(nicht)).not.toContain("Achtung");
  });
  it("AK-18.8: «Weg zeigen»: Preis → nächster Franken → Bezahltes, Sprünge zusammen = Rückgeld, gratis (T-18.8.3)", () => {
    const t = mit("3c", (x) => kio(x).preis === 370 && kio(x).bezahlt === 500);
    expect(KI.wegPunkte(t)).toEqual([370, 400, 500]);
    expect(KI.spruenge(t)).toEqual([30, 100]);
    expect(ZO.werkzeug(t)).toMatchObject({ on: true, cost: 0, text: "Zähle vom Preis weiter: erst bis 4 Franken, dann bis 5 Franken." });
    const html = KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect(html).toContain('<span class="halt">3 Fr. 70 Rp.</span>');
    expect(html).toContain('<span class="halt">4 Fr.</span>');
    expect(html).toContain('<span class="halt">5 Fr.</span>');
    expect((html.match(/\+ \?/g) || []).length).toBe(2);
    for (const id of ["3c", "3d"]) for (const x of aufgaben(id)) expect(sum(KI.spruenge(x))).toBe(kio(x).loesung);
    expect(KU.werkzeugKnopf(t)).toContain("Weg ausblenden");
  });
  it("AK-18.8: «Vorzählen»: geordnet, Zwischensummen richtig, das letzte Stück «?»; Klasse 1 gratis, ab Klasse 2 1 Hilfepunkt einmal (T-18.8.4)", () => {
    const t = mit("2c", (x) => kio(x).stuecke.length >= 4);
    expect(ZO.hilfeKosten(t)).toBe(1);
    const r = ZO.applyHint(t);
    expect(t.hintsUsed).toBe(1);
    expect(r.text).toMatch(/^Ich zähle vor: .* … Die letzte (Münze|Note) zählst du!$/);
    const zs = KI.zwischensummen(t), st = KI.geordnet(kio(t).stuecke);
    let s = 0;
    st.forEach((v, i) => { s += v; expect(zs[i]).toBe(i === st.length - 1 ? null : s); });
    const html = KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect((html.match(/class="zs"/g) || []).length).toBe(st.length - 1);
    expect(html).toContain('<span class="zs q"');
    // nochmals nach dem Prüfen: kein zweiter Hilfepunkt für das Vorzählen
    t.hintStage = 0;
    expect(ZO.hilfeKosten(t)).toBe(0);
    ZO.applyHint(t);
    expect(t.hintsUsed).toBe(1);
    const k1 = aufgaben("1b")[0];
    expect(ZO.hilfeKosten(k1)).toBe(0);
    ZO.applyHint(k1);
    expect(k1.hintsUsed).toBe(0);
    expect(ZO.starsOf(k1)).toBe(3);
  });
  it("AK-18.8: «Sprünge zeigen»: Band erscheint, Sprünge beschriftet, 1 Hilfepunkt (T-18.8.5)", () => {
    const t = mit("3c", (x) => kio(x).preis === 370 && kio(x).bezahlt === 500);
    const r = ZO.applyHint(t);
    expect(r.text).toBe("Zähle die zwei Sprünge zusammen.");
    expect(t.hintsUsed).toBe(1);
    const html = KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect(html).toContain("+ 30 Rp.");
    expect(html).toContain("+ 1 Fr.");
  });
  it("AK-18.8: Zählchips leuchten nur einmal auf, gleich nach «Hilfe», nicht bei jedem Neuzeichnen (Nachbesserung UX M1)", () => {
    const t = mit("2c", (x) => kio(x).stuecke.length >= 4);
    ZO.applyHint(t);
    // gleich nach «Hilfe» (frisch): Klasse .leuchtet, die Animation hängt nur an dieser Klasse
    const frisch = KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null, frisch: true });
    expect(frisch).toContain('class="geld zaehlt leuchtet"');
    // jedes weitere Zeichnen (zum Beispiel nach einer Ziffer): Chips stehen ruhig da, dieselben Zwischensummen
    const ruhig = KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect(ruhig).not.toContain("leuchtet");
    expect(ruhig).toContain('class="geld zaehlt"');
    expect(ruhig.match(/class="zs[^"]*"/g)).toEqual(frisch.match(/class="zs[^"]*"/g));
    expect(css).toContain(".geld.leuchtet .zs{animation:aufleuchten .45s ease-out both;");
    const zs = css.slice(css.indexOf(".zs{position:absolute"), css.indexOf("}", css.indexOf(".zs{position:absolute")));
    expect(zs).not.toContain("animation");
    // ui.ts: frisch nur nach Hilfe und Werkzeug, zurückgesetzt nach dem Zeichnen
    expect(ui).toContain("frisch: S.brettFrisch });");
    const dh = ui.slice(ui.indexOf("  function doHint() {"), ui.indexOf("  // Bögen (Reihe)"));
    expect(dh).toContain("S.brettFrisch = true;");
    const dw = ui.slice(ui.indexOf("  function doWerkzeug() {"), ui.indexOf("  function doEq() {"));
    expect(dw).toContain("S.brettFrisch = true;");
    const rd = ui.slice(ui.indexOf("  function render() {"), ui.indexOf("  // ---------- Aktionen"));
    expect(rd.indexOf("S.brettFrisch = false;")).toBeGreaterThan(rd.indexOf("$app.innerHTML = "));
    // «weniger Bewegung» bleibt: keine Animation
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.zs,.geld.leuchtet .zs{animation:none}}");
  });
  it("AK-18.8: Band «Weg» nur beim Ein- und Umschalten als Live-Region, nicht bei jeder Ziffer; «?» wird vorgelesen (Nachbesserung UX L6)", () => {
    const t = mit("3d", () => true);
    ZO.werkzeug(t);
    expect(KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null, frisch: true })).toContain('<div class="weg" role="status" aria-label="Weg: von');
    const ruhig = KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect(ruhig).toContain('<div class="weg" role="group" aria-label="Weg: von');
    expect(ruhig).not.toContain('role="status"');
    const k = mit("2c", (x) => kio(x).stuecke.length >= 3);
    ZO.applyHint(k);
    expect(KU.brettHtml(k, 0, {}, { aktiv: 0, hinweis: null })).toContain('<span class="zs q" style="--i:');
    expect(KU.brettHtml(k, 0, {}, { aktiv: 0, hinweis: null })).toContain('role="img" aria-label="Das zählst du">?</span>');
  });
  it("AK-18.8: Hilfe Stufe 2 deckt das erste offene Feld auf (erst Fr., dann Rp.), 1 Hilfepunkt, nicht sicher (T-18.8.6)", () => {
    const t = aufgaben("2c")[1];
    ZO.applyHint(t);
    expect(ZO.hilfeKosten(t)).toBe(1);
    const r = ZO.applyHint(t);
    expect(r.cell).toBe(0);
    expect(t.st[0]).toBe("ok");
    expect(t.revealed).toEqual([0]);
    expect(t.hintsUsed).toBe(2);
    ZO.applyHint(t); ZO.applyHint(t);
    expect(t.revealed).toEqual([0, 1]);
    // Klasse 1 und 2a: nur ein offenes Feld, Aufdecken verrät die Antwort (Klärung 4)
    const a = aufgaben("2a")[0];
    ZO.applyHint(a); ZO.applyHint(a);
    expect(a.st[1]).toBe("ok");
    expect(P.sicher({ stars: ZO.starsOf(a), revealed: a.revealed.length > 0 })).toBe(false);
  });
  it("AK-18.8: nach jedem Prüfen beginnt die Hilfe bei Stufe 1; Schild am Knopf passend; im Prüfmodus keine Hilfen (T-18.8.7 bis T-18.8.9)", () => {
    expect(ui).toContain("t.hintStage = 0; S.hintCell = null;");
    expect(ui).toContain('<button class="btn alt" data-act="hint">${bulb} Hilfe${ZO.hilfeKosten(t) != null ? costBadge(ZO.hilfeKosten(t)) : ""}</button>');
    expect(ZO.hilfeKosten(ZO.makeTask("M", 2, "K7P2Q"))).toBeNull();
    const chk = ui.slice(ui.indexOf("  function checkHtml() {"), ui.indexOf("  function pfadZeile("));
    expect(chk).not.toContain('data-act="hint"');
    expect(chk).not.toContain("helpBtnHtml");
  });
});

describe("AK-18.9 Münzen und Noten", () => {
  it("AK-18.9: jedes Stück role=img mit ausgeschriebenem Namen (T-18.9.1)", () => {
    const namen: Record<number, string> = { 5: "5 Rappen", 10: "10 Rappen", 20: "20 Rappen", 50: "50 Rappen", 100: "1 Franken", 200: "2 Franken", 500: "5 Franken", 1000: "10 Franken", 2000: "20 Franken", 5000: "50 Franken", 10000: "100 Franken" };
    for (const [w, n] of Object.entries(namen)) {
      const h = KU.stueckHtml(+w);
      expect(h).toContain('role="img"');
      expect(h).toContain(`aria-label="${n}"`);
    }
  });
  it("AK-18.9: Franken mit Punktkranz, Rappen mit glattem Ring (ohne Farbe unterscheidbar) (T-18.9.2)", () => {
    for (const w of [5, 10, 20, 50]) { const h = KU.muenzeHtml(w); expect(h).toContain('class="ring"'); expect(h).not.toContain('class="kranz"'); expect(h).toContain(">Rp.<"); }
    for (const w of [100, 200, 500]) { const h = KU.muenzeHtml(w); expect((h.match(/class="kranz"/g) || []).length).toBe(16); expect(h).not.toContain('class="ring"'); expect(h).toContain(">Fr.<"); }
  });
  it("AK-18.9: Grösse wie echt über --d und --mm; 50 Rp. kleiner als 20 Rp. (Entscheid 4. Dezember 2026); Noten über --w und --nm (T-18.9.3)", () => {
    const mm: Record<number, number> = { 5: 17.15, 10: 19.15, 20: 21.05, 50: 18.2, 100: 23.2, 200: 27.4, 500: 31.45 };
    for (const [w, d] of Object.entries(mm)) expect(KU.muenzeHtml(+w)).toContain(`style="--d:${d}"`);
    expect(mm[50]).toBeLessThan(mm[20]);
    expect(css).toContain(".muenze{display:block;width:calc(var(--d) * var(--mm));height:calc(var(--d) * var(--mm))}");
    for (const [w, b] of [[1000, 126], [2000, 130], [5000, 137], [10000, 144]]) expect(KU.noteHtml(w)).toContain(`style="--w:${b}"`);
    expect(css).toContain("width:calc(var(--w) * var(--nm));height:calc(70 * var(--nm))");
  });
  it("AK-18.9: Noten in einer eigenen Reihe über den Münzen", () => {
    const h = KU.geldHtml([200, 1000, 50, 2000], null);
    expect(h.indexOf('<div class="geld noten">')).toBe(0);
    expect(h.indexOf("10 Franken")).toBeLessThan(h.indexOf('<div class="geld">'));
  });
  it("AK-18.9: keine festen Farben in den Bausteinen des Kiosks; neue Tokens in :root (T-18.9.4)", () => {
    expect(kioskUiSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(kioskSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
    for (const n of ["muenze-silber", "muenze-silber-d", "muenze-gold", "muenze-gold-d", "note-10", "note-20", "note-50", "note-100", "note-rand", "tresen", "tresen-d", "markise", "markise-l", "mm", "nm", "feld-b"]) expect(root, n).toContain(`--${n}:`);
    const block = css.slice(css.indexOf("/* Otter-Kiosk (Ticket 18): Tresen"), css.indexOf("/* Natel (schmaler als 600 px)"));
    expect(block.length).toBeGreaterThan(100);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
});

describe("AK-18.10 Sterne, Fische, Einheit, Fenster", () => {
  it("AK-18.10: Sterne aus Fehlern und Hilfepunkten wie in der Mauer (T-18.10.1)", () => {
    const t = aufgaben("2c")[0];
    expect(ZO.starsOf(t)).toBe(3);
    t.errors = 1; expect(ZO.starsOf(t)).toBe(2);
    t.hintsUsed = 1; expect(ZO.starsOf(t)).toBe(2);
    t.errors = 2; expect(ZO.starsOf(t)).toBe(1);
  });
  it("AK-18.10: Zeile im Fenster: «Auf dem Tresen lagen …», Klasse 1 ohne Rappen, «Plitsch bekommt … zurück.» (T-18.10.2, Klärung 10)", () => {
    // mit Punkt am Satzende (Nachbesserung UX L2)
    expect(KU.fensterZeile(mit("2b", (x) => x.sol[0] === 3 && x.sol[1] === 90))).toBe("Auf dem Tresen lagen <b>3 Fr. 90 Rp.</b>.");
    expect(KU.fensterZeile(mit("1c", (x) => x.sol[0] === 12))).toBe("Auf dem Tresen lagen <b>12 Fr.</b>.");
    expect(KU.fensterZeile(mit("3b", (x) => x.sol[1] === 0))).toMatch(/^Auf dem Tresen lagen <b>\d+ Fr\. 0 Rp\.<\/b>\.$/);
    expect(KU.fensterZeile(mit("3c", (x) => kio(x).loesung === 130))).toBe("Plitsch bekommt <b>1 Fr. 30 Rp.</b> zurück.");
    expect(KU.fensterZeile(mit("2a", () => true))).toMatch(/^Auf dem Tresen lagen <b>0 Fr\. \d+ Rp\.<\/b>\.$/);
    expect(ui).toContain('zeile: ansicht(type) ? ansicht(type).fensterZeile(t) : "" };');
    expect(ui).toContain("${o.zeile ? `<p>${o.zeile}</p>` : \"\"}");
  });
  it("AK-18.10: Schreibweise aus einer Quelle, nie mit Dezimalpunkt (fmtBetrag, vorlesBetrag)", () => {
    expect(KI.fmtBetrag(390)).toBe("3 Fr. 90 Rp.");
    expect(KI.fmtBetrag(1200)).toBe("12 Fr. 0 Rp.");
    expect(KI.fmtBetrag(30)).toBe("0 Fr. 30 Rp.");
    expect(KI.fmtBetrag(1200, "franken")).toBe("12 Fr.");
    expect(KI.fmtBetrag(400, "kurz")).toBe("4 Fr.");
    expect(KI.fmtBetrag(30, "kurz")).toBe("30 Rp.");
    expect(KI.fmtBetrag(350, "kurz")).toBe("3 Fr. 50 Rp.");
    expect(KI.vorlesBetrag(390)).toBe("3 Franken 90");
    expect(KI.vorlesBetrag(400)).toBe("4 Franken");
    expect(KI.vorlesBetrag(50)).toBe("50 Rappen");
    for (const s of ST) for (const t of aufgaben(s.id).slice(0, 50)) expect(KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null }).replace(/<[^>]*>/g, " ")).not.toMatch(/\d\.\d/);
  });
  it("AK-18.10: Einheit von 5 Aufgaben, Flussfahrt nach der Einheit mit dem Kiosk (T-18.10.3)", () => {
    expect(ui).toContain("S.session = { type, total: 5,");
    expect(Store.fahrtOeffnen(Store.emptyFluss(), "K").offen).toBe("K");
  });
});

describe("AK-18.11 Pfad, Aufstieg, Angebot", () => {
  it("AK-18.11: 10 Stationen 1a bis 3d, Standard 1c, 2c, 3d, Namen deutsch (T-18.11.1)", () => {
    expect(ST.map((s) => s.id)).toEqual(["1a", "1b", "1c", "2a", "2b", "2c", "3a", "3b", "3c", "3d"]);
    expect(ST.filter((s) => s.standard).map((s) => s.id)).toEqual(["1c", "2c", "3d"]);
    expect(ST.map((s) => s.name)).toEqual(["Franken bis 10", "Franken durcheinander", "Franken bis 20", "Rappen bis 1 Franken", "Franken und Rappen bis 5 Fr.", "Franken und Rappen bis 10 Fr.", "Auch 5 Rappen", "Noten bis 100 Fr.", "Rückgeld bis 10 Fr.", "Rückgeld bis 100 Fr."]);
    expect(Object.keys(KI.KIOSK_DIMS)).toEqual(ST.map((s) => s.id));
  });
  it("AK-18.11: Pfad-Brett mit Zeilen 3, 3, 4 (höchstens 4 je Zeile) (T-18.11.2)", () => {
    expect(Pfad.zeilen("K").map((z) => z.length)).toEqual([3, 3, 4]);
    expect(Pfad.plaetze("K")).toHaveLength(10);
  });
  it("AK-18.11: Aufstieg, Angebot und «Leichtere Aufgabe» wie bei Mauer, Reihe und Puzzle (T-18.11.3, T-18.11.4)", () => {
    const r = (stars: 1 | 2 | 3, revealed = false): P.Result => ({ day: 1, stars, errs: {}, revealed, station: "2b" });
    expect(P.aufstieg([r(3), r(3), r(2), r(2), r(1)], "2b")).toBe(true);
    expect(P.aufstieg([r(3), r(3), r(2), r(1), r(1)], "2b")).toBe(false);
    expect(P.aufstieg([r(3), r(3), r(2), r(2, true), r(1)], "2b")).toBe(false);
    expect(P.naechsteStation("K", "3d")).toBeNull();
    expect(P.naechsteStation("K", "2c")).toBe("3a");
    expect(P.leichtereStation("K", "2a")).toBe("1c");
    expect(P.leichtereStation("K", "1a")).toBe("1a");
    expect(P.angebotFaellig([3, 1, 1])).toBe(true);
  });
  it("AK-18.11: Schalter aus: kein automatischer Aufstieg (gleiche Bedingung wie bei allen Spielen) (T-18.11.5)", () => {
    expect(ui).toContain("if (S.adaptive && !S.session.practice && t.station === g.station && !wasDone && P.aufstieg(g.results, g.station)) {");
  });
});

describe("AK-18.12 Codes", () => {
  it("AK-18.12: neue Codes erzeugt und gelesen, Standard-Stationen ohne Buchstaben (T-18.12.1)", () => {
    for (const s of ST) {
      const c = ZO.makeCode("K", s.level, s.id);
      expect(c).toMatch(/^K[1-3][A-D]?-[A-HJ-NP-Z2-9]{5}$/);
      expect(c[2] === "-").toBe(s.standard);
      expect(ZO.parseCode(c)).toMatchObject({ type: "K", level: s.level, station: s.id });
    }
  });
  it("AK-18.12: Schreibweisen und ungültige Codes (T-18.12.2, T-18.12.5)", () => {
    expect(ZO.parseCode("k3 - t5hq9")).toEqual({ type: "K", level: 3, station: "3d", seed: "T5HQ9", code: "K3-T5HQ9" });
    expect(ZO.parseCode("k1c-t5hq9")?.code).toBe("K1-T5HQ9");
    expect(ZO.parseCode("K3A-T5HQ9")?.station).toBe("3a");
    for (const bad of ["K4-T5HQ9", "K1D-T5HQ9", "K2D-T5HQ9", "K2-ABCD", "K2-ABCDI", "KX-T5HQ9", "K2E-T5HQ9", "M2E-K7P2Q", "R3E-K7P2Q", "H2E-K7P2Q"]) expect(ZO.parseCode(bad), bad).toBeNull();
  });
  it("AK-18.12: alte M-, R- und H-Codes ergeben genau dieselbe Aufgabe (Fingerabdruck auf main 0e41259 vor dem Umbau) (T-18.12.3)", () => {
    const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
    const soll: Record<string, string> = { M1a: "7ed29325", M1b: "b4f6a5ec", M2a: "19a9850b", M2b: "baceb7c0", M2c: "39038f83", M2d: "827b06dc", M3a: "321893c2", M3b: "010c99f6", M3c: "3acaaddc", R1a: "24eddee3", R1b: "ad57443e", R1c: "80052fa6", R2a: "caa15e71", R2b: "0456dde1", R2c: "9449165f", R3a: "ade4351f", R3b: "cb78dba9", R3c: "ed740d8b", R3d: "5e500819", H1a: "3f3989c7", H1b: "6d867f4c", H2a: "6dabe235", H2b: "3e09948b", H2c: "80368fda", H2d: "ba92dceb", H3a: "c78009ee", H3b: "0fb3e045", blaetter: "24ebc6ba" };
    const ist: Record<string, string> = {};
    for (const type of ["M", "R", "H"] as const) for (const st of ZO.STATIONS[type]) {
      let s = "";
      for (let k = 0; k < 200; k++) { const t = ZO.makeTask(type, st.level, "S" + k, st.id); s += t.sol.join(",") + "|" + t.given.map((x) => (x ? 1 : 0)).join("") + (type === "H" ? "|" + JSON.stringify(t.zellen) + JSON.stringify(t.tafel) + t.form + t.tags.join(",") : "") + ";"; }
      ist[type + st.id] = fnv(s);
    }
    // Blätter ohne Doppel (Fingerabdruck auf main 70ad5ae ohne H1-K7P2Q). H1-K7P2Q hatte zweimal «9, 19, 8» und ist seit
    // Ticket 28 bewusst geändert (Aufgabe 4 aus «H1-K7P2Q/4/2»); das prüft tests/blatt.test.ts (AK-28.2).
    let b = "";
    for (const c of ["H2-K7P2Q", "H3-K7P2Q", "H2A-ABCDE", "M2-K7P2Q", "R3-23456"]) { const sh = ZO.makeSheet(c)!; b += sh.code + ":" + sh.tasks.map((t) => t.sol.join(",") + "|" + t.given.map((x) => (x ? 1 : 0)).join("")).join("/") + ";"; }
    ist.blaetter = fnv(b);
    expect(ist).toEqual(soll);
  });
  it("AK-18.12: Fingerabdruck der K-Codes festgehalten (schützt künftige Änderungen)", () => {
    const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
    let s = "";
    for (const st of ST) for (let k = 0; k < 100; k++) { const t = ZO.makeTask("K", st.level, "S" + k, st.id); s += st.id + t.sol.join(",") + JSON.stringify(t.kiosk) + ";"; }
    expect(fnv(s)).toBe(K_FINGERABDRUCK);
  });
  it("AK-18.12: kein Übersprechen zwischen K und M (T-18.12.4)", () => {
    expect(ZO.parseCode("K2-K7P2Q")!.type).toBe("K");
    expect(ZO.makeSheet("K2-K7P2Q")!.type).toBe("K");
    expect(ZO.makeTask("M", 2, "K7P2Q").sol).toEqual([48, 24, 24, 12, 12, 12]);
  });
});
// Stand des Kiosks nach der Nachbesserung «keine doppelten Aufgaben» (Ticket 18, noch nicht veröffentlicht); ändert er sich, ergeben
// bestehende K-Codes andere Aufgaben. Vorher (Bau): 778d5ba3.
const K_FINGERABDRUCK = "836b5797";
const K_BLATT_FINGERABDRUCK = "e807d057";

describe("AK-18.13 Speicher", () => {
  const mem = (init: Record<string, string> = {}): Store.StorageLike & { data: Record<string, string> } => {
    const data = { ...init };
    return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
  };
  // echter v3-Stand von main 0e41259 (mit Mauer, Reihe, Puzzle, Fluss, Fischen, Futter), ohne K
  const V3_H = JSON.stringify({
    version: 3, adaptive: true, fish: 41, futter: 7, baseUrl: "",
    stats: { solved: { M: 20, R: 11, H: 6 }, errors: { zehner: 4, knapp: 2, dreher: 1, andere: 3 }, hints: 9 },
    M: { station: "2b", geschafft: ["1a", "1b", "2a"], results: [{ day: 20420, stars: 3, errs: {}, revealed: false, station: "2b" }] },
    R: { station: "1c", geschafft: ["1a", "1b"], results: [{ day: 20420, stars: 2, errs: { knapp: 1 }, revealed: false, station: "1c" }] },
    H: { station: "2a", geschafft: ["1a", "1b"], results: [{ day: 20421, stars: 3, errs: {}, revealed: false, station: "2a" }] },
    fluss: { fahrten: 3, frueh: 1, gegessen: 15, entdeckt: 4, gezaehlt: 3, gezaehltRichtig: 2, offen: "H", tempo: "flott" },
    hinweise: { korb: true, ersteFahrt: true, spiele: 2 },
  });
  it("AK-18.13: leerer Stand mit K bei 1a, solved.K = 0, neuester Stand 3 (T-18.13.1)", () => {
    const e = Store.emptyState();
    expect(e.K).toEqual({ station: "1a", geschafft: [], results: [] });
    expect(e.stats.solved.K).toBe(0);
    expect(e.hinweise.spiele).toBe(NEUESTER_STAND); // Ticket 19: 4, Ticket 31: 5
    expect(e.version).toBe(3);
  });
  it("AK-18.13: v3-Stand mit H ohne K lädt ohne Verlust, K wird leer ergänzt (T-18.13.2)", () => {
    const st = Store.load(mem({ [Store.KEY_V3]: V3_H }));
    const roh = JSON.parse(V3_H);
    // Ticket 38: im Block «fluss» wird «kindTempo» (Wahl des Kindes) leer ergänzt, sonst gleich (AK-38.14, T-38.14.8)
    for (const k of ["M", "R", "H", "fluss", "fish", "futter", "adaptive", "hinweise"]) expect(st[k as keyof Store.State], k).toEqual(k === "fluss" ? { ...roh.fluss, kindTempo: "" } : roh[k]);
    expect(st.stats).toEqual({ ...roh.stats, solved: { ...roh.stats.solved, K: 0, U: 0, Z: 0, S: 0 }, errors: { ...roh.stats.errors, doppelt: 0 } }); // Ticket 36: S und «doppelt» leer ergänzt
    expect(st.K).toEqual(Store.emptyGame("K"));
  });
  it("AK-18.13: v3 ohne H und K, v2 und v1 laden wie bisher, dazu H und K leer; alte Schlüssel unverändert (T-18.13.3)", () => {
    const v3alt = JSON.parse(V3_H); delete v3alt.H; delete v3alt.stats.solved.H; delete v3alt.hinweise.spiele;
    const a = Store.load(mem({ [Store.KEY_V3]: JSON.stringify(v3alt) }));
    expect(a.H).toEqual(Store.emptyGame("H")); expect(a.K).toEqual(Store.emptyGame("K")); expect(a.M.station).toBe("2b");
    const v2 = JSON.stringify({ version: 2, adaptive: false, fish: 5, stats: { solved: { M: 1, R: 2 }, errors: {}, hints: 0 }, baseUrl: "", M: { station: "1b", geschafft: ["1a"], results: [] }, R: { station: "1a", geschafft: [], results: [] } });
    const v1 = JSON.stringify({ levels: { M: 2, R: 1 }, fish: 3, hist: { M: [3], R: [] }, stats: { solved: { M: 1, R: 0 } } });
    const m = mem({ [Store.KEY_V2]: v2, [Store.KEY_V1]: v1 });
    const b = Store.load(m);
    expect(b.M.station).toBe("1b"); expect(b.K).toEqual(Store.emptyGame("K")); expect(b.adaptive).toBe(false);
    Store.save(b, m);
    expect(m.data[Store.KEY_V2]).toBe(v2);
    expect(m.data[Store.KEY_V1]).toBe(v1);
    const c = Store.load(mem({ [Store.KEY_V1]: v1 }));
    expect(c.M.station).toBe("2c"); expect(c.K).toEqual(Store.emptyGame("K"));
  });
  it("AK-18.13: Rundreise mit K (Station 2b, zwei geschafft, 7 Ergebnisse mit Fehlerarten, solved.K = 9) (T-18.13.4)", () => {
    const st = Store.emptyState();
    st.K = { station: "2b", geschafft: ["1a", "1b"], results: Array.from({ length: 7 }, (_, i) => ({ day: 20420 + i, stars: ((i % 3) + 1) as 1 | 2 | 3, errs: i % 2 ? { zehner: 1, andere: 2 } : {}, revealed: i === 3, station: i < 4 ? "1c" : "2b" })) };
    st.stats.solved.K = 9;
    st.fluss.offen = "K";
    const m = mem();
    expect(Store.save(st, m)).toBe(true);
    expect(Store.load(m)).toEqual(st);
  });
  it("AK-18.13: K additiv in Version 3, keine neue Version und kein neuer Schlüssel (T-18.13.5)", () => {
    const m = mem();
    Store.save(Store.emptyState(), m);
    expect(Object.keys(m.data)).toEqual([Store.KEY_V3]);
    expect(JSON.parse(m.data[Store.KEY_V3]).version).toBe(3);
  });
  it("AK-18.13: kaputte Daten im Kiosk werden bereinigt, der Rest bleibt (T-18.13.6, T-18.13.8)", () => {
    for (const kaputt of [5, "x", null, [1, 2]]) {
      const roh = { ...JSON.parse(V3_H), K: kaputt };
      const st = Store.validateV3(roh)!;
      expect(st.K).toEqual(Store.emptyGame("K"));
      expect(st.M.station).toBe("2b");
    }
    const roh = { ...JSON.parse(V3_H), K: { station: "9z", geschafft: ["1a", "zz"], results: [{ stars: 4, station: "1a" }, { stars: 2, station: "9z" }, { day: 1, stars: 2, errs: { zehner: 2, foo: 3 }, revealed: false, station: "2a" }] } };
    roh.stats.solved.K = -3; roh.fluss.offen = "Q";
    const st = Store.validateV3(roh)!;
    expect(st.K.station).toBe("1a");
    expect(st.K.geschafft).toEqual(["1a"]);
    expect(st.K.results).toEqual([{ day: 1, stars: 2, errs: { zehner: 2 }, revealed: false, station: "2a" }]);
    expect(st.stats.solved.K).toBe(0);
    expect(st.fluss.offen).toBe("");
    expect(Store.validateV3({ ...JSON.parse(V3_H), stats: { ...JSON.parse(V3_H).stats, solved: { M: 1, K: "7" } } })!.stats.solved.K).toBe(0);
    expect(Store.validateV3({ ...JSON.parse(V3_H), fluss: { ...JSON.parse(V3_H).fluss, offen: "K" } })!.fluss.offen).toBe("K");
  });
  it("AK-18.13: fehlender, werfender oder kaputter Speicher: leerer Stand, Kiosk spielbar (T-18.13.7)", () => {
    const wirft: Store.StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("gesperrt"); } };
    for (const s of [null, wirft, mem({ [Store.KEY_V3]: "kaputt" })]) {
      const st = Store.load(s);
      expect(st.K).toEqual(Store.emptyGame("K"));
      expect(Store.save(st, s)).toBe(s !== null && s !== wirft);
    }
    expect(ZO.makeTask("K", 1, "ABCDE", Store.emptyGame("K").station).sol).toHaveLength(1);
  });
  it("AK-18.13: höchstens MAX_RESULTS Ergebnisse, auch im Kiosk (T-18.13.9)", () => {
    const st = Store.emptyState();
    st.K.results = Array.from({ length: 250 }, () => ({ day: 1, stars: 3 as const, errs: {}, revealed: false, station: "1a" }));
    const m = mem(); Store.save(st, m);
    expect(Store.load(m).K.results).toHaveLength(Store.MAX_RESULTS);
  });
});

describe("AK-18.14 Startseite und Satz «Neu»", () => {
  it("AK-18.14: Otter-Kiosk an vierter Stelle, Artikel «der», seit 3, mit Pfad; neuester Stand 3 (T-18.14.1)", () => {
    expect(SPIELE[3]).toMatchObject({ id: "K", name: "Otter-Kiosk", satz: "Zähle Franken und Rappen.", pfad: true, seit: 3, artikel: "der" });
    expect(NEUESTER_STAND).toBe(6); // Ticket 19: Otter-Uhr mit Stand 4, Ticket 31: Zauberquadrat mit Stand 5, Ticket 36: Otter-Sudoku mit Stand 6
    expect(PFAD_SPIELE).toEqual(["M", "R", "H", "K", "U", "Z", "S"]); // Ticket 36
    expect(spielName("K")).toBe("Otter-Kiosk");
  });
  it("AK-18.14: Satz «Neu» je nach bekanntem Stand (T-18.14.2, T-18.14.4)", () => {
    // Ticket 19: die Otter-Uhr kommt mit Stand 4 dazu
    expect(neuSatz(2, SPIELE.slice(0, 4))).toBe("Neu: der Otter-Kiosk!");
    expect(neuSatz(1, SPIELE.slice(0, 4))).toBe("Neu: das Hunderter-Puzzle und der Otter-Kiosk!");
    expect(neuSatz(3, SPIELE.slice(0, 4))).toBe("");
    expect(Store.emptyState().hinweise.spiele).toBe(NEUESTER_STAND);
    expect(Store.zuruecksetzen({ ...Store.emptyState(), hinweise: { korb: true, ersteFahrt: true, spiele: 2 } }).hinweise.spiele).toBe(NEUESTER_STAND);
  });
  it("AK-18.14: gemerkt erst, wenn der Satz dasteht; der Korb-Satz hat Vorrang (T-18.14.3, T-18.14.5)", () => {
    const r = ui.slice(ui.indexOf("  function render() {"), ui.indexOf("// ---------- Aktionen"));
    expect(r).toContain('if (S.screen === "home" && !S.korbSatz && !S.neuSatz && S.hinweise.spiele < NEUESTER_STAND) S.neuSatz = Start.neuSatz(S.hinweise.spiele);');
    expect(r.indexOf("S.hinweise.spiele = NEUESTER_STAND; save();")).toBeGreaterThan(r.indexOf("$app.innerHTML = map[S.screen]()"));
  });
  it("AK-18.14: Karte mit Bild (Schmuck, nur Klassen linie, akzent, flaeche), Name, Satz, Station k von 10, Knöpfe (T-18.14.6)", () => {
    const k = SPIELE[3];
    expect(k.bild).toContain('aria-hidden="true"');
    expect(k.bild).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|fill="[^n]|stroke="[^n]/);
    for (const m of k.bild.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(" ")) expect(["spiel-bild", "linie", "akzent", "flaeche"]).toContain(c);
    const h = startHtml({ fish: 0, futter: 0, fahrtOffen: false, gruss: "Hallo", plitsch: "", fischBild: "", korbBild: "", station: (id) => (id === "K" ? { nummer: 4, von: 10, name: "Rappen bis 1 Franken" } : null) });
    const karte = h.slice(h.indexOf("Otter-Kiosk") - 400);
    expect(karte).toContain(">Otter-Kiosk</h2>");
    expect(karte).toContain("Zähle Franken und Rappen.");
    expect(karte).toContain("Station 4 von 10");
    expect(karte).toContain('data-act="pfad" data-type="K"');
    expect(karte).toContain('data-act="start" data-type="K"');
  });
});

describe("AK-18.15 Elternseite", () => {
  it("AK-18.15: Kachel «Kiosk-Aufgaben gelöst», Pfad und Fehlertabelle über die Register-Liste, Station festlegen (T-18.15.1)", () => {
    expect(ANSICHT.K!.geloest).toBe("Kiosk-Aufgaben gelöst");
    expect(ui).toContain("for (const [id, a] of Object.entries(ANSICHT)) GELOEST[id] = a.geloest;");
    expect(ui).toContain("${PFAD_SPIELE.map(pfadZeile).join(\"\")}");
    expect(ui).toContain("<td>${spielName(type)} ${k + 1}</td>");
    expect(ui).toContain("if (ZO.TYPEN.includes(typ)) S.eltSel[typ] = e.target.value;");
  });
});

describe("AK-18.16 Papierblatt und QR", () => {
  it("AK-18.16: 6 Aufgaben, reproduzierbar, Aufgabe i aus code/i (T-18.16.1)", () => {
    expect(ZO.BLATT_ANZAHL.K).toBe(6);
    const a = ZO.makeSheet("K2-T5HQ9")!, b = ZO.makeSheet("k2-t5hq9")!;
    expect(a.tasks).toHaveLength(6);
    expect(b.tasks.map((t) => t.sol)).toEqual(a.tasks.map((t) => t.sol));
    a.tasks.forEach((t, i) => expect(kio(t)).toEqual(kio(ZO.makeTask("K", 2, "K2-T5HQ9/" + (i + 1), "2c"))));
  });
  it("AK-18.16: Stufe 3: 1 bis 4 «Betrag zählen» aus 3b, 5 und 6 «Rückgeld» aus 3d; Blätter mit Buchstaben rein; Stufe 1 und 2 nur Betrag (T-18.16.2)", () => {
    const s3 = ZO.makeSheet("K3-T5HQ9")!;
    expect(s3.tasks.map((t) => t.station)).toEqual(["3b", "3b", "3b", "3b", "3d", "3d"]);
    expect(s3.tasks.map((t) => kio(t).art)).toEqual(["betrag", "betrag", "betrag", "betrag", "rueckgeld", "rueckgeld"]);
    expect(ZO.makeSheet("K3C-T5HQ9")!.tasks.every((t) => t.station === "3c")).toBe(true);
    expect(ZO.makeSheet("K3A-T5HQ9")!.tasks.every((t) => t.station === "3a")).toBe(true);
    for (const c of ["K1-T5HQ9", "K2-T5HQ9", "K2A-T5HQ9"]) expect(ZO.makeSheet(c)!.tasks.every((t) => kio(t).art === "betrag")).toBe(true);
    expect(KU.blattAnleitung({ level: 3, station: "3d" })).toContain("1 bis 4: Wie viel Geld ist es? 5 und 6: Wie viel Rückgeld gibt es?");
  });
  it("AK-18.16: Blatt-HTML: Linien «______ Fr. ______ Rp.», Klasse 1 nur Fr., Rückgeld mit Preisschild, keine Felder zum Tippen (T-18.16.3)", () => {
    const s3 = ZO.makeSheet("K3-T5HQ9")!;
    const h = s3.tasks.map((t, i) => KU.brettHtml(t, i, { static: true }, { aktiv: null, hinweis: null }));
    expect(h[0]).toContain('<div class="antwort">______ Fr. ______ Rp.</div>');
    expect(h[5]).toContain('<div class="antwort">Rückgeld: ______ Fr. ______ Rp.</div>');
    expect(h[5]).toContain('class="schild"');
    expect(h.join("")).not.toContain('data-act="cell"');
    expect(h.join("")).not.toContain("markise");
    const k1 = KU.brettHtml(ZO.makeSheet("K1-T5HQ9")!.tasks[0], 0, { static: true }, { aktiv: null, hinweis: null });
    expect(k1).toContain('<div class="antwort">______ Fr.</div>');
    const sol = KU.brettHtml(s3.tasks[0], 0, { static: true, sol: true }, { aktiv: null, hinweis: null });
    expect(sol).toContain(`<b class="sol">${s3.tasks[0].sol[0]}</b> Fr.`);
    expect(css).toContain(".sheet{--mm:2.4px;--nm:.62px;--muenze-silber:var(--card);--muenze-gold:var(--card);--muenze-silber-d:var(--druck);--muenze-gold-d:var(--druck);--note-rand:var(--druck);");
    expect(css).toContain(".sheet .ware{filter:grayscale(1);");
    expect(ANSICHT.K!.blattWahl).toBe("Otter-Kiosk (6 Aufgaben)");
    expect(ANSICHT.K!.blattFuss).toBe("Fertig? Prüfe deine Beträge!");
    // Ticket 36: zuerst der freiwillige Haken blattFussFuer (Otter-Sudoku: Satz je nach Kästchen), sonst wie bisher blattFuss
    expect(ui).toContain("${ansicht(sheet.type) && ansicht(sheet.type).blattFussFuer ? ansicht(sheet.type).blattFussFuer(sheet) : ansicht(sheet.type) ? ansicht(sheet.type).blattFuss : \"Fertig? Prüfe deine Zahlen!\"}");
  });
  it("AK-18.16: im Druck ragt nichts über den Rand: Kauf auf dem Blatt in zwei Zeilen, ohne Pfeil, kein nowrap; eine A4-Seite (Nachbesserung UX H1)", () => {
    // gemessen im Browser in der Sitzung: Druckbreite 703 px, alle drei Stufen, kein Teil eines Kastens über dem Rand,
    // Stufe 3 höchstens 1031 px hoch (273 mm); hier die Stilregeln, die das tragen
    const druck = css.slice(css.indexOf("@media print{"));
    expect(druck).not.toContain(".sheet .kauf{flex-wrap:nowrap}");
    expect(css).toContain(".sheet .kauf{flex-direction:column;align-items:flex-start;");
    expect(css).toContain(".sheet .kauf .preis:first-child .lbl,.sheet .pfeilk{display:none}");
    expect(css).toContain(".sheet .kauf .preis:last-child .lbl{order:-1}");
    expect(druck).toContain(".sheet{--mm:.5mm;--nm:.21mm}");
    expect(druck).toContain(".sheet .kauf{--mm:.4mm;--nm:.16mm}");
    // die Zeile «Plitsch bezahlt» bleibt auf dem Blatt (Text der Rede ist nicht gekürzt)
    const t = ZO.makeSheet("K3-T5HQ9")!.tasks[5];
    const h = KU.brettHtml(t, 5, { static: true }, { aktiv: null, hinweis: null });
    expect(h).toContain('<span class="lbl">Plitsch bezahlt</span>');
  });
  it("AK-18.16: Code der Adresse ergibt dasselbe Blatt (T-18.16.4)", () => {
    const a = ZO.makeSheet("K3-T5HQ9")!;
    const adr = "https://goerks.github.io/zahlenotter/#K3-T5HQ9";
    const b = ZO.makeSheet(ZO.parseCode(decodeURIComponent(adr.split("#")[1]))!.code)!;
    expect(b.tasks.map((t) => kio(t))).toEqual(a.tasks.map((t) => kio(t)));
  });
  it("AK-18.16: Prüfen am Tablet: richtig, ein Feld falsch, Rappen nicht in 5er-Schritten bleibt offen ohne Fehler (T-18.16.5)", () => {
    const sh = ZO.makeSheet("K2-T5HQ9")!;
    sh.tasks.forEach((t) => { t.val = t.sol.map(String); });
    sh.tasks[1].val[1] = String((sh.tasks[1].sol[1] + 10) % 100);
    sh.tasks[2].val[1] = "7";
    expect(ZO.vorpruefung(sh.tasks[2])).toBe("rp5");
    const res = sh.tasks.map((t, i) => (i === 2 ? "open" : ZO.checkTask(t).status));
    expect(res).toEqual(["ok", "wrong", "open", "ok", "ok", "ok"]);
    expect(sh.tasks[1].st).toEqual(["ok", "bad"]);
    expect(sh.tasks[2].errors).toBe(0);
    const ca = ui.slice(ui.indexOf("  function checkAll() {"), ui.indexOf("  function openCheck("));
    expect(ca).toContain('if (vp && !vp.startsWith("leer")) { vorSatz = satzFuer(t, vp); res.push("open"); return; }');
  });
});

describe("AK-18.17 Darstellung auf Geräten (Stilregeln; gemessen im Browser in der Sitzung)", () => {
  const natelStart = css.indexOf("@media (max-width:600px){");
  it("AK-18.17: Antwortfelder sind Knöpfe .cell (mindestens 48 px), Felder in der Gruppe «Antwort» mit Namen", () => {
    expect(css).toContain("button.cell{min-height:48px}");
    const t = aufgaben("2c")[0];
    const h = KU.brettHtml(t, 0, {}, { aktiv: 0, hinweis: null });
    expect(h).toContain('<div class="betrag" role="group" aria-label="Antwort">');
    expect(h).toContain('aria-label="Franken"');
    expect(h).toContain('aria-label="Rappen"');
    expect(h).toContain('class="cell blank active"');
  });
  it("AK-18.17: Natel-Werte nur im Natel-Block (5 Rp. etwa 44 px), Querformat-Block vorhanden, Tablet und Desktop 3,3 px je mm", () => {
    const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
    expect(root).toContain("--mm:3.3px; --nm:1.2px;");
    expect(css.slice(natelStart)).toContain(":root{--mm:2.55px;--nm:.82px;--feld-b:76px;");
    expect(css).toContain("@media (orientation:landscape) and (min-width:601px) and (max-height:1000px){:root{--markise-h:20px;");
    expect(css.indexOf("@media (orientation:landscape) and (min-width:601px)")).toBeLessThan(natelStart);
    expect(Math.round(17.15 * 3.3)).toBe(57);
    expect(Math.round(17.15 * 2.55)).toBe(44);
  });
  // Block für iPad quer und Desktop-Fenster bis 1000 px Höhe (zweispaltig)
  const querStart = css.indexOf("@media (orientation:landscape) and (min-width:900px) and (max-height:1000px){");
  const quer = css.slice(querStart, css.indexOf("/* Natel (schmaler als 600 px)"));
  it("AK-18.17: Desktop 1920 × 950, 1440 × 900, 1280 × 900 und 1280 × 800 zweispaltig wie iPad quer, Ziffernblock ganz sichtbar (Nachbesserung Tester B1)", () => {
    // gemessen im Browser in der Sitzung: alle 10 Stationen, mit Werkzeug und Hilfe, Ziffernblock unten höchstens 619 px
    expect(querStart).toBeGreaterThan(-1);
    expect(css).not.toContain("and (max-height:880px)");
    // Ticket 33: Spalten 1,1 zu 1, Plitsch rechts oben, Knöpfe und Ziffern in der Leiste (nicht mehr im Raster)
    expect(quer).toContain(".spiel-k,.spiel-s{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);"); // Ticket 36: .spiel-s am Ende der Liste
    expect(quer).toContain(".spiel-k>.coach,.spiel-s>.coach{grid-column:2;grid-row:3}"); // Ticket 36: .spiel-s am Ende der Liste
    // Plitsch hat feste Mindesthöhe, damit Knöpfe und Ziffernblock nicht rutschen
    expect(quer).toContain(".spiel-k>.coach,.spiel-s>.coach{margin-top:0;min-height:var(--coach-quer-min);"); // Ticket 36: .spiel-s am Ende der Liste
    expect(querStart).toBeLessThan(natelStart);
  });
  it("AK-18.17: Knopfzeile im Querformat fest: Werkzeug und «Hilfe» je halb breit, darunter «Prüfen» voll breit (Nachbesserung UX M2)", () => {
    // gemessen im Browser: «Prüfen» bleibt in 1a, 1c, 2c, 3b, 3d nach Werkzeug und Hilfe auf den Pixel stehen
    // Ticket 33: die Knopfzeile steht in der Ziffernleiste (rechte Spalte), nicht mehr im Raster des Kiosks
    expect(quer).not.toContain(".spiel-k>.tools");
    expect(quer).toContain('.spiel-k>.leiste .knoepfe>[data-act="check"]');
    // Reihenfolge im HTML: Werkzeug, Hilfe, Prüfen (ohne Werkzeug ist «Hilfe» das erste Kind); Ticket 33: im Aufruf von leisteHtml
    expect(ui).toContain('${leisteHtml(`${helpBtnHtml(t)}<button class="btn alt" data-act="hint">');
    expect(KU.werkzeugKnopf(aufgaben("1a")[0])).toBe("");
  });
  it("AK-18.17: Band «Weg» im Querformat ohne Umbruch, kleinere Schrift über Tokens (Nachbesserung Tester B2)", () => {
    expect(quer).toContain(".spiel-k .weg{flex-wrap:nowrap}");
    expect(quer).toContain(":root{--weg-polster:");
    expect(css).toContain(".weg .halt{background:var(--teal-l);border-radius:var(--weg-halt-rund);padding:var(--weg-halt-polster);font-size:var(--weg-halt-schrift);");
  });
  it("AK-18.17: Masse im Kiosk-Teil als Tokens statt Einzelwerte (Nachbesserung UX L5)", () => {
    const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
    // Ticket 33: tools-quer-zeile entfällt (die Knopfzeile steht in der Ziffernleiste)
    for (const n of ["markise-streifen", "tresen-rand", "tresen-rund", "zs-polster", "zs-rund", "zs-q-schrift", "zaehl-reihe", "kauf-luecke", "schild-polster", "kauf-lbl-schrift", "pfeilk-schrift", "weg-halt-schrift", "weg-sprung-schrift", "weg-pfeil-schrift", "betrag-luecke", "coach-quer-min", "blatt-rund", "blatt-schild-schrift", "blatt-antwort-schrift"]) expect(root, n).toContain(`--${n}:`);
    const block = css.slice(css.indexOf("/* Otter-Kiosk (Ticket 18): Tresen"), css.indexOf("/* iPad quer und niedrige Fenster"));
    // Schriftgrössen, Lücken, Polster und Rundungen der Bausteine stehen nur noch als Variablen da
    expect(block).not.toMatch(/font-size:[1-9]/);
    expect(block).not.toMatch(/(?:gap|padding|border-radius):[1-9]/);
    const blatt = css.slice(css.indexOf("/* Otter-Kiosk auf dem Blatt"), css.indexOf("@media print{"));
    expect(blatt).not.toMatch(/font-size:[1-9]|(?:gap|padding|border-radius):[1-9]/);
  });
  it("AK-18.17: weniger Bewegung: Zählchips ohne Animation", () => {
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.zs,.geld.leuchtet .zs{animation:none}}");
  });
});

describe("AK-18.18 Bestehendes bleibt und Schnittstelle je Spiel", () => {
  it("AK-18.18: jeder Typ hat LOGIK und ANSICHT oder steht in den alten Weichen; in ui.ts steht kein «K» (Wächter, TE Abschnitt 4)", () => {
    for (const ty of ZO.TYPEN) expect(!!(ZO.LOGIK[ty] && ANSICHT[ty]) !== ALTE_WEICHEN.includes(ty), ty).toBe(true);
    expect(ALTE_WEICHEN).toEqual(["M", "R", "H"]);
    expect(ui).not.toContain('"K"');
    expect(ui).not.toMatch(/\bK:/);
  });
  it("AK-18.18: logic.ts importiert keine Oberfläche; kiosk.ts importiert aus logic.ts nur Typen", () => {
    const logic = readFileSync(new URL("../src/logic.ts", import.meta.url), "utf8");
    expect(logic).not.toMatch(/from "\.\/(kiosk-ui|spielansicht|ui|start)"/);
    expect(kioskSrc).toContain('import type { HintResult, Rng, SpielLogik, Task } from "./logic";');
    expect(kioskSrc).not.toMatch(/^import \{[^}]*\} from "\.\/logic"/m);
  });
  it("AK-18.18: Mauer, Reihe und Puzzle gehen weiter über die bisherigen Weichen", () => {
    expect(ui).toContain("const BRETT = { M: mauerHtml, R: reiheHtml, H: puzzleHtml };");
    for (const ty of ["M", "R", "H"] as const) { expect(ZO.LOGIK[ty]).toBeUndefined(); expect(ZO.maxStellen(ZO.makeTask(ty, 2, "K7P2Q"), 0)).toBe(3); expect(ZO.befund(ZO.makeTask(ty, 2, "K7P2Q"))).toBeNull(); expect(ZO.werkzeug(ZO.makeTask(ty, 2, "K7P2Q"))).toBeNull(); }
  });
});

// Rückmeldung von Michael (4. Dezember 2026): «beim kiosk kommen mehrfach die gleichen übungen im pfad (z.B. 20 RP + 20 RP) …
// prüfe dies für alle aufgaben in den verschiedenen spielen.»
describe("AK-18.19 Keine doppelten Aufgaben", () => {
  const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
  /** Math.random aus einem festen Zufall, damit die Ziehung der App wiederholbar geprüft wird */
  const festerZufall = (s: string) => { const r = ZO.rngFrom(s); vi.spyOn(Math, "random").mockImplementation(() => r()); };
  it("AK-18.19: Schlüssel Kiosk: gleiche Stücke in anderer Reihenfolge sind dieselbe Aufgabe, ein anderes Stück nicht", () => {
    const t = mit("2c", (x) => new Set(kio(x).stuecke).size > 2);
    const u = ZO.makeTask("K", 2, t.seed, "2c");
    u.kiosk!.stuecke = u.kiosk!.stuecke.slice().reverse();
    expect(ZO.aufgabenSchluessel(u)).toBe(ZO.aufgabenSchluessel(t));
    expect(ZO.aufgabenSchluessel(t)).toBe("K:b" + KI.geordnet(kio(t).stuecke).join("+"));
    u.kiosk!.stuecke = [u.kiosk!.stuecke[0] === 10 ? 20 : 10, ...u.kiosk!.stuecke.slice(1)];
    expect(ZO.aufgabenSchluessel(u)).not.toBe(ZO.aufgabenSchluessel(t));
  });
  it("AK-18.19: Schlüssel Rückgeld: derselbe Kauf (Preis und Bezahlung) ist dieselbe Aufgabe, auch mit anderer Ware", () => {
    const t = task("3c", "AAAAA"), u = task("3c", "AAAAA");
    u.kiosk!.ware = kio(t).ware === "Apfel" ? "Glace" : "Apfel";
    expect(ZO.aufgabenSchluessel(u)).toBe(ZO.aufgabenSchluessel(t));
    expect(ZO.aufgabenSchluessel(t)).toBe(`K:r${kio(t).preis}/${kio(t).bezahlt}`);
    u.kiosk!.preis! += 5;
    expect(ZO.aufgabenSchluessel(u)).not.toBe(ZO.aufgabenSchluessel(t));
  });
  it("AK-18.19: Schlüssel Mauer, Reihe, Puzzle: dieselben Zahlen an denselben Stellen, gegebene Felder egal (Entscheid Ticket 28); Puzzle ohne Reihenfolge", () => {
    for (const ty of ["M", "R", "H"] as const) {
      const t = ZO.makeTask(ty, 2, "K7P2Q"), u = ZO.makeTask(ty, 2, "K7P2Q");
      expect(ZO.aufgabenSchluessel(u)).toBe(ZO.aufgabenSchluessel(t));
      const i = t.given.indexOf(false);
      u.given[i] = true;
      expect(ZO.aufgabenSchluessel(u), ty).toBe(ZO.aufgabenSchluessel(t));
      u.sol = u.sol.slice(); u.sol[i] += 1;
      expect(ZO.aufgabenSchluessel(u), ty).not.toBe(ZO.aufgabenSchluessel(t));
    }
    const h = ZO.makeTask("H", 2, "K7P2Q"), g = ZO.makeTask("H", 2, "K7P2Q");
    const ord = g.sol.map((_, i) => i).reverse();
    g.sol = ord.map((i) => h.sol[i]); g.given = ord.map((i) => h.given[i]);
    expect(ZO.aufgabenSchluessel(g)).toBe(ZO.aufgabenSchluessel(h));
    expect(ZO.aufgabenSchluessel(h)).toMatch(/^H:100:/);
  });
  it("AK-18.19: Einheit wie die App (ziehAufgabe): 5 verschiedene Aufgaben in jeder Station aller Spiele, auch in den kleinsten", () => {
    festerZufall("einheit");
    for (const ty of ZO.TYPEN) for (const s of ZO.STATIONS[ty]) {
      const einheiten = ["1a", "1b", "1c", "2a"].includes(s.id) ? 150 : 15;
      for (let e = 0; e < einheiten; e++) {
        const bisher: string[] = [];
        for (let i = 0; i < 5; i++) {
          const { code, task: t } = ZO.ziehAufgabe(ty, s.id, bisher);
          // jede Aufgabe hat ihren eigenen gültigen Code, der genau diese Aufgabe ergibt
          expect(ZO.parseCode(code)).toMatchObject({ type: ty, station: s.id });
          expect(ZO.makeTask(ty, s.level, code.split("-")[1], s.id).sol).toEqual(t.sol);
          bisher.push(ZO.aufgabenSchluessel(t));
        }
        expect(new Set(bisher).size, `${ty} ${s.id}`).toBe(5);
      }
    }
  });
  it("AK-18.19: auch nach «Leichtere Aufgabe» kein Doppel; nie eine Endlosschleife (höchstens DOPPEL_VERSUCHE Codes)", () => {
    festerZufall("leichter");
    for (let e = 0; e < 200; e++) {
      const bisher: string[] = [];
      for (const st of ["1b", "1b", "1a", "1a", "1a"]) { const { task: t } = ZO.ziehAufgabe("K", st, bisher); bisher.push(ZO.aufgabenSchluessel(t)); }
      expect(new Set(bisher).size).toBe(5);
    }
    // Ist alles schon da, kommt nach DOPPEL_VERSUCHE Versuchen trotzdem eine Aufgabe (die Station hat nur 26 Mengen)
    const alleMengen = KI.gueltigeMengen(KI.KIOSK_DIMS["1a"]).map((m) => "K:b" + m.join("+"));
    expect(alleMengen).toHaveLength(26);
    let n = 0;
    vi.spyOn(Math, "random").mockImplementation(() => { n++; return 0.37; });
    const { task: t } = ZO.ziehAufgabe("K", "1a", alleMengen);
    expect(t.sol).toHaveLength(1);
    expect(n).toBe(ZO.DOPPEL_VERSUCHE * 5);
  });
  it("AK-18.19: die App merkt sich die Schlüssel der Einheit; jede neue Aufgabe (auch «Leichtere Aufgabe») kommt über ziehAufgabe", () => {
    expect(ui).toContain("easy: false, offered: false, schluessel: [] };");
    expect(ui).toContain("const { code, task: t } = ZO.ziehAufgabe(type, station, se.schluessel);");
    expect(ui).toContain("se.schluessel.push(ZO.aufgabenSchluessel(t));");
    expect(ui).toContain('case "angebotEasy": S.angebot = false; S.session.easy = true; newTask(); break;');
    expect(ui.match(/ZO\.makeTask\(/g) || []).toHaveLength(0);
  });
  it("AK-18.19: Kiosk-Blätter ohne doppelte Aufgabe (Unter-Seeds «Code/nr/2» …), immer gleich aus demselben Code", () => {
    let ersetzt = 0;
    for (const s of ST) for (let k = 0; k < 300; k++) {
      const code = ZO.makeCode("K", s.level, s.id).replace(/-.*/, "-" + seedOf(k));
      const sh = ZO.makeSheet(code)!;
      const ks = sh.tasks.map(ZO.aufgabenSchluessel);
      expect(new Set(ks).size, code).toBe(sh.tasks.length);
      expect(ZO.makeSheet(code)!.tasks.map(ZO.aufgabenSchluessel)).toEqual(ks);
      // ohne Doppel bleibt der bisherige Zufallsstart «Code/nr»
      sh.tasks.forEach((t, i) => { if (t.seed !== sh.code + "/" + (i + 1)) { ersetzt++; expect(t.seed).toMatch(new RegExp("^" + sh.code + "/" + (i + 1) + "/\\d+$")); } });
    }
    expect(ersetzt).toBeGreaterThan(0);
    let b = "";
    for (const c of ["K1-K7P2Q", "K2-K7P2Q", "K3-K7P2Q", "K2A-ABCDE", "K1A-23456"]) { const sh = ZO.makeSheet(c)!; b += sh.code + ":" + sh.tasks.map((t) => t.sol.join(",") + JSON.stringify(t.kiosk!.stuecke) + t.kiosk!.preis).join("/") + ";"; }
    expect(fnv(b)).toBe(K_BLATT_FINGERABDRUCK);
  });
  it("AK-18.19: Blätter von Mauer, Reihe und Puzzle: Aufgabe nr kommt aus «Code/nr», ausser sie wäre ein Doppel (seit Ticket 28)", () => {
    for (const ty of ["M", "R", "H"] as const) for (const s of ZO.STATIONS[ty]) for (let k = 0; k < 20; k++) {
      const code = ZO.makeCode(ty, s.level, s.id).replace(/-.*/, "-" + seedOf(k));
      const sh = ZO.makeSheet(code)!;
      const vorher: string[] = [];
      sh.tasks.forEach((t, i) => {
        const roh = ZO.makeTask(ty, sh.level, sh.code + "/" + (i + 1), t.station);
        if (t.seed === sh.code + "/" + (i + 1)) expect(t.sol).toEqual(roh.sol);
        else expect(vorher).toContain(ZO.aufgabenSchluessel(roh));
        vorher.push(ZO.aufgabenSchluessel(t));
      });
    }
  });
  it("AK-18.19: mehr Vielfalt im Kiosk: jede gültige Menge kommt vor, gemischte Mengen überwiegen, «20 Rp. + 20 Rp.» ist selten", () => {
    for (const id of ["1a", "1b", "1c", "2a", "2b", "2c", "3a"]) {
      const d = KI.KIOSK_DIMS[id];
      const mengen = KI.gueltigeMengen(d);
      // jede Menge hält die Grenzen der Station (AK-18.2), keine kommt doppelt vor
      expect(new Set(mengen.map((m) => m.join("+"))).size).toBe(mengen.length);
      for (const m of mengen) { expect(m.length).toBeGreaterThanOrEqual(d.stuecke[0]); expect(m.length).toBeLessThanOrEqual(d.stuecke[1]); expect(m).toEqual(KI.geordnet(m)); }
      const ts = aufgaben(id);
      const gemischt = ts.filter((t) => !KI.einStueckUeberwiegt(kio(t).stuecke)).length / ts.length;
      expect(gemischt, id).toBeGreaterThan(0.5);
      const gesehen = new Set(ts.map((t) => KI.geordnet(kio(t).stuecke).join("+")));
      if (mengen.length < 100) expect(gesehen.size, id).toBe(mengen.length); else if (mengen.length < 300) expect(gesehen.size, id).toBeGreaterThan(0.9 * mengen.length);
    }
    const z2020 = aufgaben("2a").filter((t) => kio(t).stuecke.join("+") === "20+20").length / N;
    expect(z2020).toBeLessThan(0.03);
    expect(KI.mengenGewicht([20, 20])).toBe(1);
    expect(KI.mengenGewicht([20, 20, 10])).toBe(2);
    expect(KI.mengenGewicht([50, 20, 10])).toBe(6);
  });
});

describe("AK-18.20 Pfeiltasten im Kiosk (Vorgabe von Michael bei der Abnahme von Ticket 24: «denke daran dies bei jedem neuen spiel auch zu beachten»)", () => {
  it("AK-18.20: die Felder Fr. und Rp. sind offene Felder für ↑ ↓ (button.cell mit data-act=\"cell\"), vorgegebene und grüne nicht", () => {
    const t = mit("2c", () => true);
    const offeneFelder = (x: ZO.Task) => (KU.brettHtml(x, 3, {}, { aktiv: 0, hinweis: null }).match(/<button class="cell[^"]*" data-act="cell" data-t="3" data-i="\d"/g) || []).length;
    expect(offeneFelder(t)).toBe(2);
    expect(offeneFelder(mit("2a", () => true))).toBe(1); // Fr. mit 0 vorgegeben
    expect(offeneFelder(mit("1a", () => true))).toBe(1);
    t.st[0] = "ok"; t.val[0] = String(t.sol[0]);
    expect(offeneFelder(t)).toBe(1); // grün ist kein Ziel mehr
    expect(kioskUiSrc).toContain('`<button class="${cls}" data-act="cell" data-t="${ti}" data-i="${i}" aria-label="${FELD_NAME[i]}">${esc(t.val[i])}</button>`');
    expect(kioskUiSrc).toContain('if (t.given[i]) return `<div class="cell given"');
    expect(t.sol).toHaveLength(2);
  });
  it("AK-18.20: ↑ ↓ gelten für jedes Spiel ohne Weiche (kein Spieltyp ausser dem Puzzle in pfeilSenkrecht)", () => {
    const i = ui.indexOf("function pfeilSenkrecht(richtung)");
    const f = ui.slice(i, ui.indexOf("function feldZeigen()"));
    expect(f).toContain(`$app.querySelectorAll('[data-act="cell"]')`);
    expect(f.match(/t\.type === "[A-Z]"/g)).toEqual(['t.type === "H"', 't.type === "H"']);
  });
  it("AK-18.20: Fr. und Rp. nebeneinander: ↑ ↓ ohne Wirkung; Papierblatt mit 6 Aufgaben: zur Aufgabe darüber bzw. darunter (Lage wie im Browser)", () => {
    const fr = { key: "0:0", x: 300, y: 500, h: 64 }, rp = { key: "0:1", x: 420, y: 500, h: 64 };
    for (const r of ["auf", "ab"] as const) { expect(feldSenkrecht([fr, rp], fr, r)).toBeNull(); expect(feldSenkrecht([fr, rp], rp, r)).toBeNull(); }
    // Blatt: Aufgaben untereinander, je Fr. und Rp. in einer Zeile
    const blatt = [0, 1, 2].flatMap((a) => [{ key: a + ":0", x: 300, y: 200 + a * 180, h: 64 }, { key: a + ":1", x: 420, y: 200 + a * 180, h: 64 }]);
    expect(feldSenkrecht(blatt, blatt[2], "auf")!.key).toBe("0:0");
    expect(feldSenkrecht(blatt, blatt[3], "ab")!.key).toBe("2:1");
    expect(feldSenkrecht(blatt, blatt[0], "auf")).toBeNull();
  });
});
