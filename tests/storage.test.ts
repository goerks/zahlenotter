import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { load, save, migrateV1, migrateV2, validateV2, validateV3, emptyState, KEY_V1, KEY_V2, KEY_V3, MAX_RESULTS, type StorageLike, type State } from "../src/storage";
import * as Store from "../src/storage";
import { NEUESTER_STAND } from "../src/spiele";

const mem = (init: Record<string, string> = {}): StorageLike & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
};
const v1 = (o: object = {}) => JSON.stringify({ levels: { M: 2, R: 1 }, adaptive: true, hist: { M: [3, 2, 1], R: [] }, fish: 12, stats: { solved: { M: 14, R: 9 }, errors: { zehner: 5, knapp: 1, dreher: 0, andere: 2 }, hints: 6 }, baseUrl: "https://goerks.github.io/zahlenotter/", ...o });

describe("AK-1.1 Speicherformat Version 2 und Migration", () => {
  it("v1 mit Mauer Stufe 2 und Reihe Stufe 1: Stationen 2c und 1c, Fische, Statistik und Einstellungen bleiben", () => {
    const s = migrateV1(JSON.parse(v1()));
    expect(s.version).toBe(2);
    expect(s.M.station).toBe("2c");
    expect(s.R.station).toBe("1c");
    expect(s.fish).toBe(12);
    expect(s.stats).toEqual({ solved: { M: 14, R: 9, H: 0, K: 0, U: 0, Z: 0, S: 0 }, errors: { zehner: 5, knapp: 1, dreher: 0, andere: 2, doppelt: 0 }, hints: 6 }); // Ticket 36: S und «doppelt» leer ergänzt
    expect(s.baseUrl).toBe("https://goerks.github.io/zahlenotter/");
    expect(s.adaptive).toBe(true);
    expect(s.M.geschafft).toEqual([]);
  });
  it("AK-1.2 alle Stufen 1 bis 3 beider Spiele landen auf der Standard-Station", () => {
    const M = { 1: "1b", 2: "2c", 3: "3c" } as const, R = { 1: "1c", 2: "2c", 3: "3d" } as const;
    for (const l of [1, 2, 3] as const) {
      const s = migrateV1({ levels: { M: l, R: l } });
      expect(s.M.station).toBe(M[l]);
      expect(s.R.station).toBe(R[l]);
    }
  });
  it("der Verlauf der Sterne wird zu den letzten Ergebnissen der Station (höchstens 5)", () => {
    const s = migrateV1(JSON.parse(v1({ hist: { M: [1, 1, 3, 2, 3, 3, 2], R: [] } })));
    expect(s.M.results.map((r) => r.stars)).toEqual([3, 2, 3, 3, 2]); // die letzten 5 von 7
    expect(s.M.results.every((r) => r.station === "2c" && !r.revealed && r.day === 0)).toBe(true);
  });
  it("leere, kaputte und fremde Daten ergeben Standardwerte, nie einen Fehler", () => {
    for (const bad of [null, undefined, 5, "x", [], {}, { levels: 7 }, { levels: { M: 99, R: -3 } }, { hist: { M: ["a", 9, null] } }, { fish: -4, stats: "kaputt" }]) {
      const s = migrateV1(bad);
      expect(s.version).toBe(2);
      expect(s.fish).toBeGreaterThanOrEqual(0);
      expect(["1a", "1b", "2c", "3c"]).toContain(s.M.station);
      expect(["1a", "1c", "2c", "3d"]).toContain(s.R.station);
    }
  });
  it("unbekannte Zusatzfelder werden ignoriert", () => {
    const s = migrateV1(JSON.parse(v1({ geheim: "x", extra: { a: 1 } })));
    expect(s.fish).toBe(12);
    expect(JSON.stringify(s)).not.toContain("geheim");
  });
});

describe("AK-1.1 laden und speichern", () => {
  it("leerer Speicher: Standardwerte, Pfad beginnt bei Station 1a", () => {
    const s = load(mem());
    expect(s).toEqual(emptyState());
    expect(s.M.station).toBe("1a");
    expect(s.R.station).toBe("1a");
  });
  it("nur der alte Schlüssel: wird migriert, der alte Schlüssel bleibt unverändert", () => {
    const m = mem({ [KEY_V1]: v1() });
    const before = m.data[KEY_V1];
    const s = load(m);
    expect(s.M.station).toBe("2c");
    expect(save(s, m)).toBe(true);
    expect(m.data[KEY_V1]).toBe(before);
    // seit Ticket 13 wird nur noch Version 3 geschrieben (AK-13.1)
    expect(m.data[KEY_V3]).toBeDefined();
    expect(m.data[KEY_V2]).toBeUndefined();
  });
  it("Rundlauf: speichern und laden ergibt denselben Stand, zweimal laden und speichern ändert nichts", () => {
    const m = mem();
    const s = migrateV2(migrateV1(JSON.parse(v1()))); // seit Ticket 13 wird Version 3 gespeichert
    s.M.geschafft = ["1b"];
    s.M.results.push({ day: 20000, stars: 2, errs: { zehner: 1 }, revealed: true, station: "2c" });
    save(s, m);
    const a = load(m);
    expect(a).toEqual(s);
    save(a, m);
    expect(load(m)).toEqual(a);
  });
  it("Version 2 hat Vorrang vor dem alten Schlüssel", () => {
    const m = mem({ [KEY_V1]: v1() });
    const s = emptyState(); s.fish = 99; s.M.station = "3a";
    save(s, m);
    const l = load(m);
    expect(l.fish).toBe(99);
    expect(l.M.station).toBe("3a");
  });
  it("kaputtes JSON in Version 2: Rückfall auf den alten Stand, sonst leer", () => {
    expect(load(mem({ [KEY_V2]: "{kaputt", [KEY_V1]: v1() })).M.station).toBe("2c");
    expect(load(mem({ [KEY_V2]: "{kaputt" }))).toEqual(emptyState());
    expect(load(mem({ [KEY_V2]: "{kaputt", [KEY_V1]: "auch kaputt" }))).toEqual(emptyState());
  });
  it("Speicher wirft beim Lesen und Schreiben: keine Ausnahme, Standardwerte", () => {
    const bose: StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("voll"); } };
    expect(load(bose)).toEqual(emptyState());
    expect(save(emptyState(), bose)).toBe(false);
    expect(load(null)).toEqual(emptyState());
    expect(save(emptyState(), null)).toBe(false);
  });
  it("ungültige Stationen und Ergebnisse in Version 2 werden bereinigt", () => {
    const s = validateV2({ version: 2, M: { station: "9z", geschafft: ["1a", "zz", 5], results: [{ stars: 3, station: "1a" }, { stars: 7, station: "1a" }, { stars: 2, station: "nix" }, "x"] }, R: { station: "1c" }, fish: -1 })!;
    expect(s.M.station).toBe("1a");
    expect(s.M.geschafft).toEqual(["1a"]);
    expect(s.M.results).toHaveLength(1);
    expect(s.R.station).toBe("1c");
    expect(s.fish).toBe(0);
    expect(validateV2({ version: 1 })).toBeNull();
    expect(validateV2(null)).toBeNull();
  });
  it("die Liste der Ergebnisse ist begrenzt", () => {
    const m = mem();
    const s: State = emptyState();
    for (let i = 0; i < MAX_RESULTS + 50; i++) s.M.results.push({ day: i, stars: 3, errs: {}, revealed: false, station: "1a" });
    save(s, m);
    const l = load(m);
    expect(l.M.results).toHaveLength(MAX_RESULTS);
    expect(l.M.results[MAX_RESULTS - 1].day).toBe(MAX_RESULTS + 49);
  });
});

// ---------- Ticket 13: Speicher Version 3 (Futterkorb und Flussfahrt) ----------

/** Echter Stand der Version 2 mit allen Feldern belegt. */
const v2 = (o: object = {}) => JSON.stringify({
  version: 2, adaptive: false, fish: 42, baseUrl: "https://goerks.github.io/zahlenotter/",
  stats: { solved: { M: 31, R: 17 }, errors: { zehner: 6, knapp: 2, dreher: 1, andere: 3 }, hints: 9 },
  M: { station: "2b", geschafft: ["1a", "1b", "2a"], results: [{ day: 20420, stars: 3, errs: {}, revealed: false, station: "2b" }, { day: 20421, stars: 1, errs: { zehner: 2 }, revealed: true, station: "2b" }] },
  R: { station: "1c", geschafft: ["1a"], results: [{ day: 20419, stars: 2, errs: { knapp: 1 }, revealed: false, station: "1c" }] },
  ...o,
});
const v3 = (o: object = {}) => {
  const st = migrateV2(validateV2(JSON.parse(v2()))!);
  return JSON.stringify({ ...st, futter: 7, fluss: { fahrten: 3, frueh: 1, gegessen: 12, entdeckt: 30, gezaehlt: 2, gezaehltRichtig: 1, offen: "R", tempo: "flott" }, hinweise: { korb: true, ersteFahrt: true }, ...o });
};

describe("AK-13.1 Speicher Version 3 unter zahlenotter.v3", () => {
  it("AK-13.1: ein echter v2-Stand wird zu v3, jedes v2-Feld bleibt gleich (T-13.1.1), «muschel» ausgenommen nach AK-39.9 (abgelöst durch Ticket 39)", () => {
    const alt = validateV2(JSON.parse(v2()))!;
    const s = load(mem({ [KEY_V2]: v2() }));
    expect(s.version).toBe(3);
    // Ticket 39: der Block «muschel» gehört wie Korb und Fahrt nur zu Version 3 (additiv, AK-39.9)
    // Ticket 36: ebenso die Zeichenwahl «anzeige» (nur Version 3, additiv, AK-36.25)
    const { version: _a, futter: _f, fluss: _l, muschel: _m, hinweise: _h, anzeige: _z, ...rest } = s;
    const { version: _b, ...restAlt } = alt;
    expect(rest).toEqual(restAlt);
    expect(s.M.geschafft).toEqual(["1a", "1b", "2a"]);
    expect(s.M.results).toHaveLength(2);
    expect(s.adaptive).toBe(false);
  });
  it("AK-13.1: nur ein v1-Stand: Kette v1 → v2 → v3, Werte wie bei v1 → v2 (T-13.1.2)", () => {
    const s = load(mem({ [KEY_V1]: v1() }));
    const viaV2 = migrateV1(JSON.parse(v1()));
    expect(s.version).toBe(3);
    expect(s.M.station).toBe(viaV2.M.station);
    expect(s.fish).toBe(12);
    expect(s.stats).toEqual(viaV2.stats);
    expect(s.futter).toBe(12);
  });
  it("AK-13.1: v3 gewinnt vor v2 und v1 (T-13.1.3)", () => {
    const s = load(mem({ [KEY_V3]: v3(), [KEY_V2]: v2({ fish: 5 }), [KEY_V1]: v1() }));
    expect(s.futter).toBe(7);
    expect(s.fish).toBe(42);
    expect(s.fluss.offen).toBe("R");
  });
  it("AK-13.1: defektes v3 (kein JSON, version 4, kein Objekt): Rückfall auf den migrierten v2-Stand (T-13.1.4)", () => {
    for (const bad of ["{kaputt", JSON.stringify({ ...JSON.parse(v3()), version: 4 }), "[1,2]", "7", "null"]) {
      const s = load(mem({ [KEY_V3]: bad, [KEY_V2]: v2() }));
      expect(s.version).toBe(3);
      expect(s.fish).toBe(42);
      expect(s.futter).toBe(42);
    }
  });
  it("AK-13.1: Rundlauf; v2- und v1-Schlüssel bleiben Byte für Byte gleich, kein anderer Schlüssel ändert sich (T-13.1.5)", () => {
    const m = mem({ [KEY_V2]: v2(), [KEY_V1]: v1(), fremd: "x" });
    const vorher = { ...m.data };
    const a = load(m); save(a, m);
    const b = load(m); save(b, m);
    expect(load(m)).toEqual(a);
    expect(b).toEqual(a);
    expect(m.data[KEY_V2]).toBe(vorher[KEY_V2]);
    expect(m.data[KEY_V1]).toBe(vorher[KEY_V1]);
    expect(m.data.fremd).toBe("x");
    expect(Object.keys(m.data).sort()).toEqual([KEY_V1, KEY_V2, KEY_V3, "fremd"].sort());
  });
  it("AK-13.1: Speicher wirft oder fehlt: keine Ausnahme, Standardwerte, eine Fahrt geht mit dem Korb im Arbeitsspeicher (T-13.1.6)", async () => {
    const bose: StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("voll"); } };
    expect(load(bose)).toEqual(emptyState());
    expect(load(null)).toEqual(emptyState());
    let st = Store.fischeVerdienen(load(bose), 5);
    expect(save(st, bose)).toBe(false);
    const F = await import("../src/fluss");
    expect(F.neueFahrt("ABCDE", st.futter)!.abschnitte).toBe(5);
    st = Store.abschnittGegessen(st);
    expect(st.futter).toBe(4);
  });
  // Ticket 38: der Block «fluss» bekommt «kindTempo» (leer, wenn fehlend oder kaputt; AK-38.14, T-38.14.5)
  it("AK-13.1: kaputte Werte für Korb, Flussfahrt und Merker werden bereinigt, der Rest bleibt (T-13.1.7), mit «kindTempo» nach AK-38.14 (Ticket #38)", () => {
    for (const futter of [-3, "12", NaN, undefined]) {
      const s = validateV3(JSON.parse(v3({ futter })))!;
      expect(s.futter).toBe(0);
      expect(s.fish).toBe(42);
    }
    for (const fluss of [undefined, "Text", 5, [], { offen: "ja", tempo: "rasant", fahrten: -1, frueh: 9, gegessen: "3", gezaehlt: 2, gezaehltRichtig: 5 }]) {
      const s = validateV3(JSON.parse(v3({ fluss })))!;
      expect(s.fluss.offen).toBe("");
      expect(s.fluss.tempo).toBe("");
      expect(s.fluss.kindTempo).toBe("");
      expect(s.fluss.fahrten).toBe(0);
      expect(s.fluss.frueh).toBe(0); // nie mehr früh beendete als Fahrten
      expect(s.fluss.gegessen).toBe(0);
      expect(s.fluss.gezaehltRichtig).toBeLessThanOrEqual(s.fluss.gezaehlt);
      expect(s.M.station).toBe("2b");
    }
    const h = validateV3(JSON.parse(v3({ hinweise: { korb: "ja", ersteFahrt: 1 } })))!;
    expect(h.hinweise).toEqual({ korb: false, ersteFahrt: false, spiele: 1 });
    expect(validateV3(JSON.parse(v3()))!.fluss).toEqual({ fahrten: 3, frueh: 1, gegessen: 12, entdeckt: 30, gezaehlt: 2, gezaehltRichtig: 1, offen: "R", tempo: "flott", kindTempo: "" });
  });
  // Ticket 39: die Liste der Schlüssel bekommt «muschel» (additiv, T-39.9.6); Ticket 38: der Block «fluss» bekommt «kindTempo» (T-38.14.8)
  it("AK-13.1: zustandAus(S) enthält version 3, Fische, Korb, alle Felder der Flussfahrt und das Tempo (T-13.1.8), mit «muschel» nach AK-39.9 (Ticket #39) und «kindTempo» nach AK-38.14 (Ticket #38)", () => {
    const st = validateV3(JSON.parse(v3()))!;
    const S = { adaptive: st.adaptive, fish: st.fish, futter: st.futter, stats: st.stats, baseUrl: st.baseUrl, game: { M: st.M, R: st.R, H: st.H, K: st.K, U: st.U, Z: st.Z, S: st.S /* Ticket 36 */ }, fluss: st.fluss, muschel: st.muschel, hinweise: st.hinweise, screen: "home", tasks: [] };
    const z = Store.zustandAus(S);
    expect(z).toEqual(st);
    expect(Object.keys(z).sort()).toEqual(["H", "K", "M", "R", "S", "U", "Z", "adaptive", "anzeige", "baseUrl", "fish", "fluss", "futter", "hinweise", "muschel", "stats", "version"]); // Ticket 36: S und «anzeige» (AK-36.25)
    expect(Object.keys(z.fluss).sort()).toEqual(["entdeckt", "fahrten", "frueh", "gegessen", "gezaehlt", "gezaehltRichtig", "kindTempo", "offen", "tempo"]);
    expect(JSON.stringify(z)).not.toContain("screen");
  });
  it("AK-13.1: ui.ts speichert nur über zustandAus, kein Speicherobjekt mit version: 2 mehr (T-13.1.9)", () => {
    const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
    expect(ui).not.toMatch(/version:\s*2/);
    expect(ui).toContain("Store.save(Store.zustandAus(S))");
    expect(ui.match(/Store\.save\(/g)).toHaveLength(1);
  });
  it("AK-13.1: der v2-Schlüssel bleibt für eine ältere App gültig (Rückweg, T-13.1.10)", () => {
    const m = mem({ [KEY_V2]: v2() });
    save(Store.fischeVerdienen(load(m), 3), m);
    expect(validateV2(JSON.parse(m.data[KEY_V2]))).not.toBeNull();
    expect(validateV2(JSON.parse(m.data[KEY_V2]))!.fish).toBe(42);
  });
});

describe("AK-13.2 Startwert des Futterkorbs nach dem Update", () => {
  it("AK-13.2: v2 mit 0, 7, 42, 999 Fischen: Korb gleich viele, Zähler 0, keine Fahrt offen (T-13.2.1)", () => {
    for (const fish of [0, 7, 42, 999]) {
      const s = load(mem({ [KEY_V2]: v2({ fish }) }));
      expect(s.futter).toBe(fish);
      // Ticket 38: «kindTempo» leer (AK-38.14, T-38.14.4)
      expect(s.fluss).toEqual({ fahrten: 0, frueh: 0, gegessen: 0, entdeckt: 0, gezaehlt: 0, gezaehltRichtig: 0, offen: "", tempo: "", kindTempo: "" });
      // Ticket 17: wer schon gespielt hat, kennt nur Mauer und Reihe (Stand 1) und sieht einmal «Neu: …»
      expect(s.hinweise).toEqual({ korb: false, ersteFahrt: false, spiele: 1 });
    }
  });
  it("AK-13.2: v1 mit Fischen: Korb = migrierte Fische (T-13.2.2)", () => {
    expect(load(mem({ [KEY_V1]: v1({ fish: 23 }) })).futter).toBe(23);
  });
  it("AK-13.2: leerer Speicher: 0 Fische, Korb 0 (T-13.2.3)", () => {
    const s = load(mem());
    expect(s.fish).toBe(0);
    expect(s.futter).toBe(0);
  });
  it("AK-13.2: v3 mit Korb ungleich Fische: der Korb bleibt, kein neuer Startwert (T-13.2.4)", () => {
    const s = load(mem({ [KEY_V3]: v3({ futter: 3 }) }));
    expect(s.futter).toBe(3);
    expect(s.fish).toBe(42);
  });
});

describe("AK-13.3 Verdienen", () => {
  it("AK-13.3: fischeVerdienen erhöht Fische und Korb um dieselbe Zahl und verändert die Eingabe nicht (T-13.3.1)", () => {
    const st = validateV3(JSON.parse(v3()))!;
    const kopie = JSON.stringify(st);
    for (const n of [1, 2, 3]) {
      const r = Store.fischeVerdienen(st, n);
      expect(r.fish).toBe(st.fish + n);
      expect(r.futter).toBe(st.futter + n);
      expect({ ...r, fish: st.fish, futter: st.futter }).toEqual(st);
    }
    expect(JSON.stringify(st)).toBe(kopie);
  });
  it("AK-13.3: 0, negativ, Text, Bruch: keine Änderung, kein Fehler (T-13.3.2)", () => {
    const st = emptyState(); st.fish = 4; st.futter = 2;
    for (const n of [0, -2, "3", 1.5, NaN, undefined]) expect(Store.fischeVerdienen(st, n)).toEqual(st);
  });
  it("AK-13.3: in ui.ts erhöhen Aufgabe und Papierblatt die Fische nur über fischeVerdienen (T-13.3.3)", () => {
    const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
    expect(ui).not.toMatch(/S\.fish\s*(\+=|=\s*S\.fish\s*\+)/);
    expect(ui).not.toMatch(/S\.futter\s*(\+=|-=)/);
    expect(ui).toContain("Store.fischeVerdienen(");
    expect(ui).toContain("verdienen(stars)");
    expect(ui).toContain("verdienen(gain)");
  });
  it("AK-13.3: eine volle Fahrt senkt nur den Korb, nie die gesammelten Fische (T-13.3.4)", () => {
    let st = emptyState(); st.fish = 29; st.futter = 29;
    for (let i = 0; i < 5; i++) st = Store.abschnittGegessen(st);
    expect(st.fish).toBe(29);
    expect(st.futter).toBe(24);
    expect(st.fluss.gegessen).toBe(5);
  });
});

describe("AK-13.4 Offene Fahrt", () => {
  it("AK-13.4: eine fertige Einheit öffnet eine Fahrt (T-13.4.1)", () => {
    expect(Store.fahrtOeffnen(Store.emptyFluss(), "M").offen).toBe("M");
  });
  it("AK-13.4: dreimal hintereinander bleibt es eine offene Fahrt, kein Vorrat (T-13.4.2)", () => {
    let f = Store.emptyFluss();
    for (const t of ["M", "R", "R"] as const) f = Store.fahrtOeffnen(f, t);
    expect(f.offen).toBe("R");
    expect(typeof f.offen).toBe("string");
    f = Store.fahrtBeginnt(f);
    expect(f.offen).toBe("");
    expect(f.fahrten).toBe(1);
  });
  it("AK-13.4: ein geprüftes Blatt gibt Fische in den Korb, öffnet aber keine Fahrt (T-13.4.3)", () => {
    const st = emptyState();
    const r = Store.fischeVerdienen(st, 12);
    expect(r.fluss.offen).toBe("");
    expect(r.futter).toBe(12);
    const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
    expect(ui.match(/Store\.fahrtOeffnen\(/g)).toHaveLength(1); // nur beim Erscheinen der Abschlussübersicht
  });
  it("AK-13.4: die offene Fahrt bleibt nach dem Neuladen offen (T-13.4.4)", () => {
    const m = mem();
    const st = emptyState(); st.fluss = Store.fahrtOeffnen(st.fluss, "R");
    save(st, m);
    expect(load(m).fluss.offen).toBe("R");
  });
  // Ticket 38: der Vergleich bekommt «kindTempo» (wird leer, Entscheid von Michael 20.12.2026; AK-38.14, T-38.14.12)
  it("AK-13.4: Zurücksetzen leert Korb, Zähler, offene Fahrt und Merker, das Tempo bleibt (T-13.4.5), Wahl des Kindes leer nach AK-38.14 (Ticket #38)", () => {
    const st = validateV3(JSON.parse(v3({ fluss: { fahrten: 3, frueh: 1, gegessen: 12, entdeckt: 30, gezaehlt: 2, gezaehltRichtig: 1, offen: "R", tempo: "flott", kindTempo: "normal" } })))!;
    expect(st.fluss.kindTempo).toBe("normal");
    const r = Store.zuruecksetzen(st);
    expect(r.fish).toBe(0);
    expect(r.futter).toBe(0);
    expect(r.fluss).toEqual({ fahrten: 0, frueh: 0, gegessen: 0, entdeckt: 0, gezaehlt: 0, gezaehltRichtig: 0, offen: "", tempo: "flott", kindTempo: "" });
    // Ticket 17: nach dem Zurücksetzen kein Satz «Neu: …» (wie ein neues Kind)
    expect(r.hinweise).toEqual({ korb: false, ersteFahrt: false, spiele: NEUESTER_STAND });
    expect(r.M.station).toBe("1a");
    expect(r.adaptive).toBe(st.adaptive);
  });
});

describe("AK-13.14 Elternseite: Kennzahlen und Tempo", () => {
  // Ticket 38: tempoWirksam entfällt. Das Tempo der Eltern ist das höchste Tier (hoechstTier), die Vorwahl kommt aus tierVorwahl.
  it("AK-13.14: Tempo gemütlich, normal, flott; Standard normal; weniger Bewegung macht gemütlich nur ohne Wahl, abgelöst durch AK-38.2 und AK-38.3 (Ticket #38)", () => {
    expect(Store.TEMPI).toEqual(["gemuetlich", "normal", "flott"]);
    expect("tempoWirksam" in Store).toBe(false);
    // ohne Wahl der Eltern sind alle drei Tiere erlaubt; vorgewählt ist der Otter, bei weniger Bewegung die Schildkröte
    expect(Store.hoechstTier("")).toBe("flott");
    expect(Store.tierVorwahl("", Store.hoechstTier(""), false)).toBe("normal");
    expect(Store.tierVorwahl("", Store.hoechstTier(""), true)).toBe("gemuetlich");
    // die Wahl der Eltern begrenzt nur noch das Tier; ein festes Tempo gibt es nicht mehr
    expect(Store.tierVorwahl("", "flott", true)).toBe("gemuetlich");
    expect(Store.tierVorwahl("flott", "normal", true)).toBe("normal");
  });
  // Ticket 38: der Vergleich des Blocks «fluss» bekommt «kindTempo» (T-38.13.7, T-38.14.8)
  it("AK-13.14: das Tempo wird gespeichert, Kennzahlen zählen richtig, mit «kindTempo» nach AK-38.14 (Ticket #38)", () => {
    const m = mem();
    let st = emptyState();
    st.fluss = { ...st.fluss, tempo: "gemuetlich" };
    st.fluss = Store.fahrtEnde(Store.fahrtBeginnt(st.fluss), 9, false);
    st.fluss = Store.fahrtEnde(Store.fahrtBeginnt(st.fluss), 4, true);
    st.fluss = Store.gezaehlt(Store.gezaehlt(st.fluss, true), false);
    save(st, m);
    const l = load(m);
    expect(l.fluss).toEqual({ fahrten: 2, frueh: 1, gegessen: 0, entdeckt: 13, gezaehlt: 2, gezaehltRichtig: 1, offen: "", tempo: "gemuetlich", kindTempo: "" });
  });
});

describe("AK-13.17 Datenschutz: nur Zahlen und Ja/Nein", () => {
  // Ticket 38: die Schleife kennt «kindTempo» (eine von vier kurzen Kennungen, T-38.15.2)
  it("AK-13.17: gespeicherter v3-Stand nach Fahrten: nur Zahlen, Ja/Nein und kurze Kennungen, kein Datum, kein Seed (T-13.17.1), mit «kindTempo» nach AK-38.15 (Ticket #38)", () => {
    const m = mem();
    let st = emptyState(); st = Store.fischeVerdienen(st, 9); st.fluss = Store.fahrtOeffnen(st.fluss, "M");
    st.fluss = Store.fahrtBeginnt(st.fluss, "flott"); st = Store.abschnittGegessen(st); st.fluss = Store.fahrtEnde(st.fluss, 6, false);
    save(st, m);
    const raw = JSON.parse(m.data[KEY_V3]);
    for (const [k, v] of Object.entries(raw.fluss)) {
      if (k === "offen") expect(["", "M", "R", "H", "K"]).toContain(v);
      else if (k === "tempo" || k === "kindTempo") expect(["", "gemuetlich", "normal", "flott"]).toContain(v);
      else expect(typeof v).toBe("number");
    }
    // Ticket 17: der Merker «spiele» ist eine kleine Zahl (Stand des Registers), sonst nur Ja/Nein
    expect(Object.entries(raw.hinweise).every(([k, v]) => (k === "spiele" ? Number.isInteger(v) : typeof v === "boolean"))).toBe(true);
    expect(typeof raw.futter).toBe("number");
    expect(JSON.stringify(raw)).not.toMatch(/seed|zeit|datum|time|date/i);
  });
});

// ---------- Ticket 39: Muschelsuche (Block «muschel» additiv in Version 3, Merker für alle Otter-Spiele) ----------

/** Probe P3: echter v3-Stand, auf main 3e65f3e mit save() erzeugt (nicht mit dem neuen Code), ohne «muschel», Merker offen. */
const P3 = '{"adaptive":false,"fish":42,"stats":{"solved":{"M":31,"R":17,"H":5,"K":4,"U":3,"Z":2},"errors":{"zehner":6,"knapp":2,"dreher":1,"andere":3},"hints":9},"baseUrl":"https://goerks.github.io/zahlenotter/","M":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"R":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"H":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"K":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"U":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"Z":{"station":"2b","geschafft":["2a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"2b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"2b"}]},"version":3,"futter":7,"fluss":{"fahrten":3,"frueh":1,"gegessen":12,"entdeckt":30,"gezaehlt":2,"gezaehltRichtig":1,"offen":"M","tempo":"flott"},"hinweise":{"korb":true,"ersteFahrt":true,"spiele":5}}';

describe("AK-39.8 Merker «Otter-Spiel offen»", () => {
  it("AK-39.8: spielOeffnen setzt den Merker, dreimal bleibt es einer; fahrtOeffnen ist ein Alias (T-39.8.1)", () => {
    expect(Store.spielOeffnen(Store.emptyFluss(), "M").offen).toBe("M");
    let f = Store.emptyFluss();
    for (const t of ["M", "R", "Z"] as const) f = Store.spielOeffnen(f, t);
    expect(f.offen).toBe("Z");
    expect(Store.fahrtOeffnen).toBe(Store.spielOeffnen);
  });
  it("AK-39.8: sucheBeginnt schliesst den Merker und zählt die Suche, sonst nichts (T-39.8.2)", () => {
    const st = validateV3(JSON.parse(P3))!;
    const r = Store.sucheBeginnt(st);
    expect(r.fluss.offen).toBe("");
    expect(r.muschel).toEqual({ spiele: 1, frueh: 0, gegessen: 0 });
    expect({ ...r, fluss: st.fluss, muschel: st.muschel }).toEqual(st);
    expect(r.fluss.fahrten).toBe(3);
    expect(st.fluss.offen).toBe("M");
  });
  it("AK-39.8: fahrtBeginnt wie bisher: schliesst den Merker, zählt die Fahrt, nicht die Suche (T-39.8.3)", () => {
    const st = validateV3(JSON.parse(P3))!;
    const f = Store.fahrtBeginnt(st.fluss);
    expect(f.offen).toBe("");
    expect(f.fahrten).toBe(4);
    expect(st.muschel.spiele).toBe(0);
  });
});

describe("AK-39.9 Speicher Version 3, additiv", () => {
  // Ticket 38: im Block «fluss» kommt «kindTempo» leer dazu, sonst gleich (AK-38.14, T-38.14.3)
  it("AK-39.9: Probe P3 lädt ohne Verlust, Merker bleibt offen, «muschel» leer (T-39.9.1), «kindTempo» leer nach AK-38.14 (Ticket #38)", () => {
    const roh = JSON.parse(P3);
    const s = load(mem({ [KEY_V3]: P3 }));
    for (const k of Object.keys(roh)) expect(s[k as keyof State], k).toEqual(k === "fluss" ? { ...roh.fluss, kindTempo: "" } : k === "stats" ? { ...roh.stats, solved: { ...roh.stats.solved, S: 0 }, errors: { ...roh.stats.errors, doppelt: 0 } } /* Ticket 36: S und «doppelt» leer ergänzt */ : roh[k]);
    expect(s.fluss.offen).toBe("M");
    expect(s.muschel).toEqual({ spiele: 0, frueh: 0, gegessen: 0 });
  });
  it("AK-39.9: aus P3 Muschelsuche oder Flussfahrt mit «Los»; Korb 0 lässt den Merker unverändert (T-39.9.2, T-39.9.3)", () => {
    const s = load(mem({ [KEY_V3]: P3 }));
    const a = Store.sucheBeginnt(s);
    expect([a.fluss.offen, a.muschel.spiele, a.fluss.fahrten]).toEqual(["", 1, 3]);
    const b = { ...s, fluss: Store.fahrtBeginnt(s.fluss) };
    expect([b.fluss.offen, b.muschel.spiele, b.fluss.fahrten]).toEqual(["", 0, 4]);
    const leer = load(mem({ [KEY_V3]: JSON.stringify({ ...JSON.parse(P3), futter: 0 }) }));
    expect(leer.fluss.offen).toBe("M");
    expect(leer.futter).toBe(0);
  });
  it("AK-39.9: v2, v1 und leerer Speicher: «muschel» leer, kein Merker (T-39.9.4)", () => {
    for (const m of [mem({ [KEY_V2]: v2() }), mem({ [KEY_V1]: v1() }), mem()]) {
      const s = load(m);
      expect(s.muschel).toEqual(Store.emptyMuschel());
      expect(s.fluss.offen).toBe("");
    }
  });
  it("AK-39.9: kaputtes «muschel» wird bereinigt, der Rest bleibt (T-39.9.5)", () => {
    const soll = validateV3(JSON.parse(P3))!;
    for (const muschel of [undefined, null, "Text", 5, [], { spiele: -1, frueh: 9, gegessen: "3" }, { spiele: 2.5, frueh: 3, gegessen: -4 }, { spiele: 4, frueh: 9, gegessen: 2 }]) {
      const s = validateV3({ ...JSON.parse(P3), muschel })!;
      for (const v of Object.values(s.muschel)) expect(Number.isInteger(v) && v >= 0).toBe(true);
      expect(s.muschel.frueh).toBeLessThanOrEqual(s.muschel.spiele);
      expect({ ...s, muschel: soll.muschel }).toEqual(soll);
    }
    expect(Store.cleanMuschel({ spiele: 2.5, frueh: 3, gegessen: -4 })).toEqual({ spiele: 0, frueh: 0, gegessen: 0 });
    expect(Store.cleanMuschel({ spiele: 4, frueh: 9, gegessen: 2 })).toEqual({ spiele: 4, frueh: 4, gegessen: 2 });
  });
  it("AK-39.9: Rundlauf: speichern, laden, speichern ergibt dieselbe Zeichenkette; zustandAus mit genau spiele, frueh, gegessen (T-39.9.6)", () => {
    const m = mem({ [KEY_V3]: P3 });
    let st = load(m); st = Store.sucheBeginnt(st); st = Store.rundeGegessen(st).stand; st = { ...st, muschel: Store.sucheEnde(st.muschel, true) };
    save(st, m); const a = m.data[KEY_V3];
    save(load(m), m);
    expect(m.data[KEY_V3]).toBe(a);
    const S = { adaptive: st.adaptive, fish: st.fish, futter: st.futter, stats: st.stats, baseUrl: st.baseUrl, game: { M: st.M, R: st.R, H: st.H, K: st.K, U: st.U, Z: st.Z, S: st.S /* Ticket 36 */ }, fluss: st.fluss, muschel: st.muschel, hinweise: st.hinweise };
    expect(Object.keys(Store.zustandAus(S).muschel).sort()).toEqual(["frueh", "gegessen", "spiele"]);
    expect(load(m).muschel).toEqual({ spiele: 1, frueh: 1, gegessen: 1 });
  });
  it("AK-39.9: vom Brett wird nichts gespeichert: kein Seed, keine Tiernamen, keine Karten (T-39.9.7)", async () => {
    const M = await import("../src/muschel");
    const m = mem();
    let st = Store.fischeVerdienen(emptyState(), 9); st = { ...st, fluss: Store.spielOeffnen(st.fluss, "M") };
    st = Store.sucheBeginnt(st);
    const s = M.neueSuche("K7P2Q", st.futter)!;
    for (let i = 0; i < s.karten.length; i++) if (!s.karten[i].gefunden) { M.aufdecken(s, i); for (const e of M.aufdecken(s, s.karten.findIndex((k, j) => j !== i && k.tier === s.karten[i].tier))) if (e.art === "runde") st = Store.rundeGegessen(st).stand; }
    save(st, m);
    const raw = m.data[KEY_V3];
    expect(raw).not.toMatch(/K7P2Q|seed|karten|brett|lage|ente|biber|libelle|schwan|schnecke|maus|kaefer|fledermaus|regenwurm/i);
    expect(raw.match(/"offen"/g)).toHaveLength(1);
    expect(Object.values(JSON.parse(raw).muschel).every((v) => typeof v === "number")).toBe(true);
  });
  it("AK-39.9: alte Schlüssel bleiben Byte für Byte gleich, kein neuer Schlüssel (T-39.9.8)", () => {
    const m = mem({ [KEY_V2]: v2(), [KEY_V1]: v1() });
    const vorher = { ...m.data };
    let st = load(m); st = Store.sucheBeginnt(st); st = Store.rundeGegessen(st).stand; save(st, m);
    expect(m.data[KEY_V2]).toBe(vorher[KEY_V2]);
    expect(m.data[KEY_V1]).toBe(vorher[KEY_V1]);
    expect(Object.keys(m.data).sort()).toEqual([KEY_V1, KEY_V2, KEY_V3].sort());
  });
  it("AK-39.9: Speicher fehlt oder wirft: keine Ausnahme, «muschel» leer, eine Suche läuft im Arbeitsspeicher bis zum Ende (T-39.9.9)", async () => {
    const M = await import("../src/muschel");
    const bose: StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("voll"); } };
    for (const sp of [bose, null]) {
      let st = Store.fischeVerdienen(load(sp), 5);
      expect(st.muschel).toEqual(Store.emptyMuschel());
      st = Store.sucheBeginnt(st);
      const s = M.neueSuche("ABCDE", st.futter)!;
      let ende = false;
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < s.karten.length; i++) if (!s.karten[i].gefunden) { M.aufdecken(s, i); for (const e of M.aufdecken(s, s.karten.findIndex((k, j) => j !== i && k.tier === s.karten[i].tier))) { if (e.art === "runde") st = Store.rundeGegessen(st).stand; if (e.art === "ende") ende = true; } }
        M.weiter(s);
      }
      expect(ende).toBe(true);
      expect(st.futter).toBe(3);
      expect(save(st, sp)).toBe(false);
    }
  });
  it("AK-39.9: Zurücksetzen leert «muschel» (T-39.9.10)", () => {
    const st = validateV3({ ...JSON.parse(P3), muschel: { spiele: 4, frueh: 1, gegessen: 6 } })!;
    expect(Store.zuruecksetzen(st).muschel).toEqual({ spiele: 0, frueh: 0, gegessen: 0 });
    expect(Store.zuruecksetzen(st).fluss.tempo).toBe("flott");
  });
  // Ticket 38: der gespeicherte Block «fluss» hat zusätzlich «kindTempo» (leer); eine ältere Fassung verwirft es (T-38.14.13)
  it("AK-39.9: Rückschritt (bekannte Grenze): ein Stand mit «muschel» bleibt für eine ältere Fassung gültig; nur «muschel» fiele weg (T-39.9.11), mit «kindTempo» nach AK-38.14 (Ticket #38)", () => {
    // Die Bereinigung von main 3e65f3e ist hier nicht ladbar; geprüft wird, was sie liest: Version 3, alle alten Felder in alter Form.
    // Im Prüflauf der Sitzung wurde der Stand zusätzlich mit storage.ts von main geladen (Korb, Fische und Fortschritt gleich).
    const m = mem({ [KEY_V3]: P3 });
    let st = load(m); st = Store.sucheBeginnt(st); save(st, m);
    const raw = JSON.parse(m.data[KEY_V3]);
    // Ticket 36: S, «anzeige» und «doppelt» kommen additiv dazu; eine ältere Fassung verwirft sie (bekannte Grenze, AK-36.25)
    const { muschel: _m, S: _s, anzeige: _z, ...alt } = raw;
    const p3 = JSON.parse(P3);
    expect(alt).toEqual({ ...p3, stats: { ...p3.stats, solved: { ...p3.stats.solved, S: 0 }, errors: { ...p3.stats.errors, doppelt: 0 } }, fluss: { ...p3.fluss, offen: "", kindTempo: "" } });
    expect(validateV3(alt)!.futter).toBe(7);
  });
});
