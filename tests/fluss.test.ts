// Plitschs Flussfahrt (Ticket 13): Fahrplan, Fahrt, Futter und Zählfrage.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as F from "../src/fluss";
import * as Store from "../src/storage";
import * as ZO from "../src/logic";

const N = 2000;
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => {
  const r = ZO.rngFrom("fluss-test" + k);
  return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join("");
};
const SEEDS = Array.from({ length: N }, (_, k) => seedOf(k));
const TEMPI = Store.TEMPI;
const DICHTEN = [1, 0.85, 0.7];
const frei = (g: readonly F.Spur[]) => ([0, 1, 2] as F.Spur[]).filter((s) => !g.includes(s));

// Ticket 38: eigene Tabelle der Abstände (Grund, halbe Stufe, eine Stufe) und eigene Zonenrechnung, nicht aus fluss.ts
const ABSTAND_38: Record<Store.Tempo, [number, number, number]> = { gemuetlich: [1.8, 1.6, 1.4], normal: [1.4, 1.3, 1.2], flott: [1.1, 1.05, 1.0] };
const zone38 = (t: number) => Math.max(0, Math.floor((t - 4.5) / 18));
/** Mindestabstand nach einer Reihe zur Zeit t: nach der geplanten Stufe ihrer Zone (0, ½, 1, 1, 1 mit Anstieg, sonst 0). */
const minAbstand38 = (p: F.Fahrplan, t: number) => ABSTAND_38[p.tempo][p.steigt ? Math.min(2, zone38(t)) : 0];

/** Prüft die Invarianten 1 bis 6 für die bei `dichte` aktiven Reihen. Gibt den ersten Verstoss zurück.
    Ticket 38: der Mindestabstand folgt der geplanten Stufe der Zone der vorigen Reihe (T-38.5.9). */
function verstoss(p: F.Fahrplan, dichte: number): string | null {
  const akt = p.reihen.filter((r) => F.aktiv(r, dichte));
  let vor: F.Reihe | null = null;
  let fische = 0;
  for (const r of p.reihen) if (r.fisch !== null) { fische++; if (r.gesperrt.includes(r.fisch)) return "Fisch auf gesperrter Spur"; }
  if (fische > F.MAX_FISCHE) return "zu viele Fische: " + fische;
  for (const r of akt) {
    if (r.gesperrt.length < 1 || r.gesperrt.length > 2) return "gesperrt: " + r.gesperrt.length;
    if (new Set(r.gesperrt).size !== r.gesperrt.length || r.art.length !== r.gesperrt.length) return "Reihe unsauber";
    if (!F.einWechselReicht(vor ? vor.gesperrt : null, r.gesperrt)) return "ein Wechsel reicht nicht bei t=" + r.t;
    if (vor && r.t - vor.t < minAbstand38(p, vor.t) - 1e-9) return "Abstand " + (r.t - vor.t);
    if (r.t < F.ABSCHNITT_S) {
      if (r.gesperrt.length !== 1) return "erster Abschnitt nicht ruhig";
      if (vor && r.t - vor.t < F.RUHIG_ABSTAND - 1e-9) return "ruhiger Abstand " + (r.t - vor.t);
    }
    if (r.t > p.dauer - F.ENDE_FREI + 1e-9) return "letzte 3 s nicht frei";
    if (r.t < F.SICHT[p.tempo]) return "Vorlauf zu kurz beim Start";
    vor = r;
  }
  return null;
}

/** Spielt eine Fahrt mit festen Schritten; `dtAt(k)` liefert die Schrittlänge, `wahl` darf vor jeder Reihe tippen. */
function fahre(f: F.Fahrt, dtAt: (k: number) => number, wahl?: (f: F.Fahrt) => void) {
  const ev: F.Ereignis[] = [];
  for (let k = 0; k < 100000 && !f.ende; k++) { if (wahl) wahl(f); ev.push(...F.schritt(f, dtAt(k))); }
  return ev;
}
/** Löser: vor der nächsten aktiven Reihe genau ein Wechsel auf eine freie Spur. */
const loeser = (f: F.Fahrt) => {
  const r = f.plan.reihen.slice(f.naechste).find((x) => F.aktiv(x, f.dichte));
  if (!r || r.t - f.t > 1 || !r.gesperrt.includes(f.spur)) return;
  const ziel = frei(r.gesperrt).sort((a, b) => Math.abs(a - f.spur) - Math.abs(b - f.spur))[0];
  if (ziel !== f.spur) F.tippen(f, ziel > f.spur ? 1 : -1);
};
/** Fährt immer in die gesperrte Spur der nächsten Reihe. */
const crash = (f: F.Fahrt) => {
  const r = f.plan.reihen[f.naechste];
  if (!r || r.gesperrt.includes(f.spur)) return;
  const z = r.gesperrt[0];
  F.tippen(f, z > f.spur ? 1 : -1);
};

describe("AK-13.7 Fahrplan: deterministisch und fair", () => {
  it("AK-13.7: gleicher Seed ergibt denselben Fahrplan (T-13.7.1)", () => {
    for (const s of SEEDS.slice(0, 300)) for (const a of [1, 3, 5]) expect(F.fahrplan(s, a)).toEqual(F.fahrplan(s, a));
  });
  it("AK-13.7: Invarianten 1 bis 6 über 2000 Seeds je Abschnittszahl 1 bis 5 und Dichte 1, 0,85, 0,7 (T-13.7.2 bis T-13.7.7)", () => {
    for (const s of SEEDS) for (let a = 1; a <= 5; a++) {
      const p = F.fahrplan(s, a);
      expect(p.dauer).toBe(a * F.ABSCHNITT_S);
      for (const d of DICHTEN) { const v = verstoss(p, d); if (v) throw new Error(`Seed ${s}, ${a} Abschnitte, Dichte ${d}: ${v}`); }
    }
  });
  // Ticket 38: Grenze 2,5 s statt 3 s, alle 9 Werte (Tier × Stufe); ABSTAND mit Fisch 1,1 s (T-38.5.3, T-38.5.4, T-38.9.2)
  it("AK-13.7: Invarianten auf jeder Tempo-Stufe, Vorlauf immer mindestens 3 s (T-13.7.11), abgelöst durch AK-38.5 (Ticket #38): mindestens 2,5 s", () => {
    for (const t of TEMPI) {
      expect(F.SICHT[t]).toBeGreaterThanOrEqual(F.MIN_SICHT);
      for (const h of [0, 0.5, 1]) expect(F.sichtFuer(t, h)).toBeGreaterThanOrEqual(2.5);
      for (const steigt of [false, true]) for (const s of SEEDS) { const p = F.fahrplan(s, 5, t, steigt); for (const d of DICHTEN) { const v = verstoss(p, d); if (v) throw new Error(`${t} ${steigt} ${s} ${d}: ${v}`); } }
    }
    expect(F.MIN_SICHT).toBe(2.5);
    expect(F.ABSTAND).toEqual({ gemuetlich: 1.8, normal: 1.4, flott: 1.1 });
  });
  it("AK-13.7: Invariante 2 gilt bei jeder Dichte zwischen 0,7 und 1 (weglassen macht den Weg nur freier)", () => {
    for (const s of SEEDS.slice(0, 500)) {
      const p = F.fahrplan(s, 5);
      for (let d = 0.7; d <= 1.0001; d += 0.01) { const v = verstoss(p, d); if (v) throw new Error(`${s} ${d}: ${v}`); }
    }
  });
  it("AK-13.7: weniger Dichte ergibt eine Teilmenge, die Fische bleiben gleich (T-13.7.7)", () => {
    for (const s of SEEDS) {
      const p = F.fahrplan(s, 5);
      const ids = (d: number) => p.reihen.map((r, i) => (F.aktiv(r, d) ? i : -1)).filter((i) => i >= 0);
      const [a, b, c] = DICHTEN.map(ids);
      expect(c.every((i) => b.includes(i))).toBe(true);
      expect(b.every((i) => a.includes(i))).toBe(true);
      expect(a.length).toBe(p.reihen.length); // bei Dichte 1 sind alle Reihen da
    }
  });
  it("AK-13.7: wer dem Löser folgt, fährt ohne Zusammenstoss bis ans Ziel (T-13.7.8)", () => {
    for (const s of SEEDS) for (const a of [1, 5]) {
      const f = F.neueFahrt(s, a)!;
      const ev = fahre(f, () => 1 / 60, loeser);
      expect(ev.filter((e) => e.art === "zusammenstoss")).toHaveLength(0);
      expect(ev.at(-1)).toEqual({ art: "ziel", sicherung: false });
    }
  });
  it("AK-13.7: Mauer und Reihe bleiben unverändert, der Fluss hat einen eigenen Namensraum (T-13.7.9)", () => {
    expect(ZO.makeTask("M", 2, "K7P2Q")).toEqual(ZO.makeTask("M", 2, "K7P2Q"));
    expect(readFileSync(new URL("../src/fluss.ts", import.meta.url), "utf8")).toContain('rngFrom("F:"');
  });
  it("AK-13.7: im Spiel kein Math.random und keine Uhrzeit (T-13.7.10)", () => {
    for (const f of ["../src/fluss.ts", "../src/fluss-ui.ts"]) {
      const src = readFileSync(new URL(f, import.meta.url), "utf8");
      expect(src).not.toContain("Math.random");
      expect(src).not.toMatch(/\bDate\b/);
    }
  });
});

describe("AK-13.8 Feste Dauer, Sicherung, unabhängig von der Bildrate", () => {
  it("AK-13.8: ohne Tippen endet die Fahrt mit «ziel» nach genau Abschnitte × 18 s Spielzeit (T-13.8.1)", () => {
    for (const s of SEEDS.slice(0, 400)) for (let a = 1; a <= 5; a++) {
      const f = F.neueFahrt(s, a)!;
      const ev = fahre(f, () => 1 / 60);
      expect(ev.filter((e) => e.art === "ziel")).toHaveLength(1);
      expect(ev.filter((e) => e.art === "abschnitt")).toHaveLength(a);
      expect(f.t).toBeCloseTo(a * F.ABSCHNITT_S, 9);
      expect(f.ende === "ziel" || f.ende === "sicherung").toBe(true);
    }
  });
  it("AK-13.8: gleiche Tipps mit dt 1/30, 1/120 und unregelmässig ergeben dieselben Zusammenstösse und Fische (T-13.8.2)", () => {
    for (const s of SEEDS.slice(0, 200)) {
      const res = [(k: number) => 1 / 30, (k: number) => 1 / 120, (k: number) => 0.001 + ((k * 7919) % 49) / 1000].map((dtAt) => {
        const f = F.neueFahrt(s, 5)!;
        // Tipps zu festen Spielzeiten, jeweils mitten zwischen zwei Reihen
        const plan = f.plan.reihen.map((r, i) => ({ t: (i ? (f.plan.reihen[i - 1].t + r.t) / 2 : r.t - 1), dir: (i % 3 === 0 ? -1 : 1) as -1 | 1 }));
        let k = 0;
        const ev = fahre(f, dtAt, (g) => { while (k < plan.length && g.t >= plan[k].t) { F.tippen(g, plan[k].dir); k++; } });
        return JSON.stringify({ z: ev.filter((e) => e.art !== "abschnitt" && e.art !== "ziel"), a: f.abschnitt, e: f.entdeckt, d: f.dichte });
      });
      expect(res[1]).toBe(res[0]);
      expect(res[2]).toBe(res[0]);
    }
  });
  it("AK-13.8: ein Ruckler (dt = 1 s) rückt höchstens DT_SPRUNG vor, in Teilschritten von höchstens 0,05 s; keine Reihe wird übersprungen (T-13.8.3)", () => {
    expect(F.DT_MAX).toBeLessThanOrEqual(0.05);
    const f = F.neueFahrt(SEEDS[0], 5)!;
    F.schritt(f, 1);
    expect(f.t).toBeLessThanOrEqual(F.DT_SPRUNG + 1e-12);
    const g = F.neueFahrt(SEEDS[0], 5)!;
    fahre(g, () => 1);
    expect(g.naechste).toBe(g.plan.reihen.filter((r) => r.t <= g.t + 1e-9).length);
    expect(g.naechste).toBeGreaterThan(0);
    // Teilschritte: ein grosser Schritt ergibt dieselben Ereignisse wie viele kleine von 0,05 s
    for (const s of SEEDS.slice(0, 100)) {
      const a = F.neueFahrt(s, 5)!, b = F.neueFahrt(s, 5)!;
      const ea = fahre(a, () => F.DT_SPRUNG), eb = fahre(b, () => F.DT_MAX);
      expect(JSON.stringify(ea.filter((e) => e.art !== "abschnitt"))).toBe(JSON.stringify(eb.filter((e) => e.art !== "abschnitt")));
    }
  });
  it("AK-13.8: bei 10, 15, 30 und 60 Bildern pro Sekunde stimmen Dauer und Sicherung in Echtzeit (Tester M1, Architekt 1)", () => {
    for (const fps of [10, 15, 30, 60]) {
      const dt = 1 / fps;
      for (const s of SEEDS.slice(0, 60)) {
        // nach dem Löser (ohne Zusammenstoss): genau 5 × 18 s Spielzeit, gleich viele Sekunden Echtzeit (Bilder × dt)
        const f = F.neueFahrt(s, 5)!;
        let bilder = 0;
        while (!f.ende && bilder < 100000) { loeser(f); F.schritt(f, dt); bilder++; }
        expect(f.ende).toBe("ziel");
        expect(f.t).toBeCloseTo(5 * F.ABSCHNITT_S, 6);
        expect(f.echt).toBeCloseTo(5 * F.ABSCHNITT_S, 6);
        expect(bilder * dt).toBeGreaterThanOrEqual(5 * F.ABSCHNITT_S - 1e-6);
        expect(bilder * dt).toBeLessThan(5 * F.ABSCHNITT_S + dt + 1e-6);
      }
      // künstlich langsame Fahrt (immer langsam): die Sicherung greift nach 120 s Echtzeit, gezählt in Bildern
      const g = F.neueFahrt(SEEDS[2], 5)!;
      let bilder = 0;
      while (!g.ende && bilder < 100000) { g.langsam = 10; F.schritt(g, dt); bilder++; }
      expect(g.ende).toBe("sicherung");
      expect(g.echt).toBeCloseTo(F.SICHERUNG_S, 6);
      expect(bilder * dt).toBeGreaterThanOrEqual(F.SICHERUNG_S - 1e-6);
      expect(bilder * dt).toBeLessThan(F.SICHERUNG_S + dt + 1e-6);
    }
  });
  it("AK-13.8: auch bei sehr langsamen Bildern (2 je Sekunde) greift die Sicherung nach 120 s Echtzeit", () => {
    const g = F.neueFahrt(SEEDS[3], 5)!;
    let bilder = 0;
    while (!g.ende && bilder < 100000) { F.schritt(g, 0.5); bilder++; }
    expect(g.ende).toBe("sicherung");
    expect(bilder).toBe(F.SICHERUNG_S / 0.5);
    expect(g.t).toBeLessThan(5 * F.ABSCHNITT_S);
  });
  it("AK-13.8: viele Zusammenstösse ändern die Spielzeit-Dauer nicht; die Sicherung greift nach 120 s (T-13.8.4, T-13.8.5)", () => {
    let sicherung = 0;
    for (const s of SEEDS.slice(0, 200)) {
      const f = F.neueFahrt(s, 5)!;
      const ev = fahre(f, () => 1 / 60, crash);
      const ab = ev.filter((e) => e.art === "abschnitt").length;
      if (f.ende === "sicherung") {
        sicherung++;
        expect(f.echt).toBeCloseTo(F.SICHERUNG_S, 6);
        expect(ab).toBeLessThanOrEqual(5);
        expect(f.t).toBeLessThan(5 * F.ABSCHNITT_S);
      } else {
        expect(f.t).toBeCloseTo(5 * F.ABSCHNITT_S, 9);
        expect(f.echt).toBeLessThanOrEqual(F.SICHERUNG_S);
      }
      expect(ev.filter((e) => e.art === "ziel")).toHaveLength(1);
    }
    // Sicherung selbst: eine künstlich langsame Fahrt endet bei 120 s mit «sicherung», ohne weitere Abschnitte
    const f = F.neueFahrt(SEEDS[1], 5)!;
    f.echt = F.SICHERUNG_S - 0.03;
    const ev = F.schritt(f, 0.05);
    expect(f.ende).toBe("sicherung");
    expect(ev.at(-1)).toEqual({ art: "ziel", sicherung: true });
    expect(ev.filter((e) => e.art === "abschnitt")).toHaveLength(0);
    expect(sicherung).toBeGreaterThanOrEqual(0);
  });
});

describe("AK-13.9 Kein Verlieren, kein Druck", () => {
  it("AK-13.9: 50 Zusammenstösse: Dichte sinkt in Schritten von 0,05 bis 0,7, die Fahrt läuft weiter (T-13.9.1)", () => {
    const f = F.neueFahrt(SEEDS[2], 5)!;
    const dichten: number[] = [];
    const ev = fahre(f, () => 1 / 60, (g) => { crash(g); dichten.push(g.dichte); });
    const z = ev.filter((e) => e.art === "zusammenstoss").length;
    expect(z).toBeGreaterThan(10);
    expect(Math.min(...dichten)).toBeGreaterThanOrEqual(F.MIN_DICHTE);
    for (let i = 1; i < dichten.length; i++) expect(dichten[i]).toBeLessThanOrEqual(dichten[i - 1]); // steigt nie
    expect(f.ende === "ziel" || f.ende === "sicherung").toBe(true);
  });
  // Ticket 38: das Tempo darf steigen (Entscheid von Michael 16.12.2026). Einziges Feld dafür ist «stufen», begrenzt durch 1;
  // ohne Anstieg bleibt es 0 (T-38.12.7, T-38.6.2)
  it("AK-13.9: ohne Zusammenstoss bleibt die Dichte 1; es gibt kein Feld, das das Tempo erhöht (T-13.9.2), abgelöst durch AK-38.6 und AK-38.12 (Ticket #38)", () => {
    const f = F.neueFahrt(SEEDS[3], 5)!;
    fahre(f, () => 1 / 60, loeser);
    expect(f.dichte).toBe(1);
    expect(Object.keys(f)).not.toContain("tempo");
    expect(f.stufen).toEqual([0, 0, 0, 0, 0]); // Standard: ohne Anstieg
    const g = F.neueFahrt(SEEDS[3], 5, "normal", true)!;
    fahre(g, () => 1 / 60, loeser);
    expect(g.dichte).toBe(1);
    expect(g.stufen).toEqual([0, 0.5, 1, 1, 1]);
    expect(Math.max(...g.stufen)).toBeLessThanOrEqual(1);
  });
  it("AK-13.9: die Fahrt führt keine Zahl der Zusammenstösse, die man anzeigen könnte (T-13.9.3)", () => {
    const f = F.neueFahrt(SEEDS[4], 5)!;
    fahre(f, () => 1 / 60, crash);
    expect(Object.keys(f).filter((k) => /stoss|crash|bump|fehler/i.test(k))).toEqual([]);
    const ui = readFileSync(new URL("../src/fluss-ui.ts", import.meta.url), "utf8");
    expect(ui).not.toMatch(/getroffen\.length/);
    expect(ui).not.toMatch(/Nochmal/i);
    // «Nochmals fahren» gibt es nur im Testmodus über …/#fluss (Vorgabe von Michael, 1. Dezember 2026), nie für das Kind
    const app = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
    const test = app.slice(app.indexOf("function flussTestStarten"), app.indexOf("function flussTestOeffnen"));
    expect((app.match(/Nochmals? fahren/gi) || []).length).toBe((test.match(/Nochmals? fahren/gi) || []).length);
    expect((test.match(/Nochmals? fahren/gi) || []).length).toBe(1);
  });
  it("AK-13.9: alle Fische sind gleich, keine seltenen oder goldenen (T-13.9.4)", () => {
    for (const s of SEEDS) for (const r of F.fahrplan(s, 5).reihen) {
      expect(Object.keys(r).sort()).toEqual(["art", "fisch", "gesperrt", "prio", "ruhig", "t"]);
      if (r.fisch !== null) expect([0, 1, 2]).toContain(r.fisch);
    }
  });
});

const mem = (init: Record<string, string> = {}): Store.StorageLike & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
};
/** Wie die Oberfläche: beim Start und nach jedem Abschnitt buchen und sofort speichern. */
function fahrtMitBuchung(korb: number, opts: { abbruchIn?: number; nachJedemAbschnitt?: (m: ReturnType<typeof mem>) => void } = {}) {
  const m = mem();
  let st = Store.emptyState();
  st.fish = 40; st.futter = korb; st.fluss = Store.fahrtOeffnen(st.fluss, "M");
  Store.save(st, m);
  const f = F.neueFahrt(SEEDS[5], st.futter);
  if (!f) return { m, st, f };
  st = { ...st, fluss: Store.fahrtBeginnt(st.fluss) }; Store.save(st, m);
  for (let k = 0; k < 100000 && !f.ende; k++) {
    if (opts.abbruchIn !== undefined && f.abschnitt === opts.abbruchIn - 1 && f.t > (opts.abbruchIn - 0.5) * F.ABSCHNITT_S) F.beenden(f);
    for (const e of F.schritt(f, 1 / 60)) if (e.art === "abschnitt") { st = Store.abschnittGegessen(st); Store.save(st, m); opts.nachJedemAbschnitt?.(m); }
  }
  st = { ...st, fluss: Store.fahrtEnde(st.fluss, f.entdeckt, f.ende === "frueh") }; Store.save(st, m);
  return { m, st, f };
}

describe("AK-13.10 Futter", () => {
  it("AK-13.10: Abschnitte = kleinere Zahl von 5 und Korb, Korb 0 = keine Fahrt (T-13.10.1)", () => {
    expect([0, 1, 3, 5, 6, 40].map((k) => F.neueFahrt("ABCDE", k)?.abschnitte ?? null)).toEqual([null, 1, 3, 5, 5, 5]);
    expect(F.neueFahrt("ABCDE", -2)).toBeNull();
    expect(F.neueFahrt("ABCDE", NaN)).toBeNull();
  });
  it("AK-13.10: volle Fahrt mit Korb 16: Korb 11, gegessen +5, Fahrten +1, keine Fahrt offen (T-13.10.2)", () => {
    const { m, st } = fahrtMitBuchung(16);
    const l = Store.load(m);
    expect(l.futter).toBe(11);
    expect(l.fluss.gegessen).toBe(5);
    expect(l.fluss.fahrten).toBe(1);
    expect(l.fluss.offen).toBe("");
    expect(l.fish).toBe(40); // AK-13.3: die gesammelten Fische bleiben
    expect(st.fluss.frueh).toBe(0);
  });
  it("AK-13.10: «Fertig für heute» mitten in Abschnitt 3 bucht genau 2 (T-13.10.3)", () => {
    const { m, f } = fahrtMitBuchung(16, { abbruchIn: 3 });
    expect(f!.ende).toBe("frueh");
    const l = Store.load(m);
    expect(l.futter).toBe(14);
    expect(l.fluss.gegessen).toBe(2);
    expect(l.fluss.frueh).toBe(1);
  });
  it("AK-13.10: «Fertig für heute» vor dem ersten Abschnittsende bucht nichts, die Fahrt zählt (T-13.10.4)", () => {
    const { m } = fahrtMitBuchung(16, { abbruchIn: 1 });
    const l = Store.load(m);
    expect(l.futter).toBe(16);
    expect(l.fluss.fahrten).toBe(1);
    expect(l.fluss.offen).toBe("");
  });
  it("AK-13.10: doppeltes «beenden» bucht nichts doppelt, danach kein Ereignis mehr (T-13.10.5)", () => {
    const f = F.neueFahrt(SEEDS[6], 5)!;
    while (f.abschnitt < 2) F.schritt(f, 0.05);
    F.beenden(f); F.beenden(f);
    expect(f.ende).toBe("frueh");
    expect(F.schritt(f, 0.05)).toEqual([]);
    expect(f.abschnitt).toBe(2);
  });
  it("AK-13.10: Korb 3 ergibt 3 Abschnitte, danach ist der Korb 0 und nie negativ (T-13.10.6)", () => {
    const { m } = fahrtMitBuchung(3);
    expect(Store.load(m).futter).toBe(0);
    let st = Store.emptyState();
    st = Store.abschnittGegessen(st);
    expect(st.futter).toBe(0);
    expect(st.fluss.gegessen).toBe(0);
  });
  it("AK-13.10: nach jedem Abschnitt sind Korb und «gegessen» schon gespeichert (T-13.10.7)", () => {
    const seen: number[] = [];
    fahrtMitBuchung(16, { nachJedemAbschnitt: (m) => seen.push(Store.load(m).futter) });
    expect(seen).toEqual([15, 14, 13, 12, 11]);
  });
  it("AK-13.10: in der Pause vergeht keine Spielzeit, kein Abschnitt, keine Buchung (T-13.10.8)", () => {
    const f = F.neueFahrt(SEEDS[7], 5)!;
    F.schritt(f, 0.05);
    const t = f.t, echt = f.echt;
    F.pause(f, true);
    for (let i = 0; i < 60 * 60; i++) expect(F.schritt(f, 1 / 60)).toEqual([]);
    expect(f.t).toBe(t); expect(f.echt).toBe(echt); expect(f.abschnitt).toBe(0);
    F.tippen(f, -1);
    expect(f.spur).toBe(1); // in der Pause wechselt Plitsch die Spur nicht
    F.pause(f, false);
    F.schritt(f, 0.05);
    expect(f.t).toBeGreaterThan(t);
  });
});

describe("AK-13.11 Steuerung", () => {
  it("AK-13.11: ein Tippen ist genau ein Spurwechsel, am Rand bleibt Plitsch stehen (T-13.11)", () => {
    const f = F.neueFahrt("ABCDE", 5)!;
    expect(f.spur).toBe(1);
    F.tippen(f, -1); expect(f.spur).toBe(0);
    F.tippen(f, -1); F.tippen(f, -1); expect(f.spur).toBe(0);
    F.tippen(f, 1); expect(f.spur).toBe(1);
    F.tippen(f, 1); F.tippen(f, 1); expect(f.spur).toBe(2);
  });
});

describe("AK-13.13 Zählfrage am Ende", () => {
  it("AK-13.13: 3 verschiedene ganze Zahlen ≥ 0, aufsteigend, die richtige genau einmal (T-13.13.1, T-13.13.4)", () => {
    for (let n = 1; n <= 20; n++) for (const s of SEEDS.slice(0, 500)) {
      const q = F.zaehlFrage(s, n)!;
      expect(q.richtig).toBe(n);
      expect(q.optionen).toHaveLength(3);
      expect(new Set(q.optionen).size).toBe(3);
      expect(q.optionen.every((v) => Number.isInteger(v) && v >= 0)).toBe(true);
      expect(q.optionen.filter((v) => v === n)).toHaveLength(1);
      expect([...q.optionen].sort((a, b) => a - b)).toEqual(q.optionen);
    }
  });
  it("AK-13.13: gleicher Seed und gleiche Zahl ergeben dieselben Antworten (T-13.13.2)", () => {
    for (const s of SEEDS.slice(0, 200)) expect(F.zaehlFrage(s, 9)).toEqual(F.zaehlFrage(s, 9));
  });
  it("AK-13.13: bei 0 Fischen gibt es keine Frage (T-13.13.3)", () => {
    expect(F.zaehlFrage("ABCDE", 0)).toBeNull();
  });
  it("AK-13.13: die richtige Zahl steht mal links, mal in der Mitte, mal rechts (T-13.13.5)", () => {
    for (const n of [2, 5, 9, 14, 20]) {
      const lagen = new Set(SEEDS.slice(0, 300).map((s) => F.zaehlFrage(s, n)!.optionen.indexOf(n)));
      expect([...lagen].sort()).toEqual([0, 1, 2]);
    }
    expect(new Set(SEEDS.slice(0, 300).map((s) => F.zaehlFrage(s, 1)!.optionen.indexOf(1)))).toEqual(new Set([0, 1]));
  });
  it("AK-13.13: Fische in Fünferreihen", () => {
    expect(F.fuenferReihen(9)).toEqual([5, 4]);
    expect(F.fuenferReihen(12)).toEqual([5, 5, 2]);
    expect(F.fuenferReihen(0)).toEqual([]);
  });
});

describe("AK-13.17 Datenschutz und Umfang", () => {
  it("AK-13.17: keine Netzwerkzugriffe in den neuen Modulen (T-13.17.2)", () => {
    for (const f of ["../src/fluss.ts", "../src/fluss-ui.ts", "../src/storage.ts"]) {
      const src = readFileSync(new URL(f, import.meta.url), "utf8");
      expect(src).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\//);
    }
  });
  it("AK-13.17: keine Laufzeit-Abhängigkeit (T-13.17.3)", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    expect(pkg.dependencies ?? {}).toEqual({});
  });
});
