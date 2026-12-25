// Flussfahrt: Tempo wählbar und automatisch schneller (Ticket 38). Testfälle nach docs/tests/38-flussfahrt-tempo.md (T-38.n.m).
// Erwartungen rechnet der Test selbst nach (eigene Tabellen der Werte, eigene Stufenrechnung), nicht mit den Funktionen aus
// fluss.ts, die er prüft. Die Bedienung im Browser prüft der Tester zusätzlich mit Playwright (nicht in der Pipeline).
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import * as F from "../src/fluss";
import * as U from "../src/fluss-ui";
import * as Store from "../src/storage";
import * as O from "../src/otterspiele";
import * as ZO from "../src/logic";
import type { Tempo } from "../src/storage";

// Die Logik-Tests laufen über viele Seeds und Muster; in der Pipeline (Node) gilt darum ein grosszügiges Zeitlimit je Test.
if (typeof vi.setConfig === "function") vi.setConfig({ testTimeout: 60_000 });

const lies = (f: string) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const fsrc = lies("src/fluss.ts");
const fui = lies("src/fluss-ui.ts");
const ui = lies("src/ui.ts");
const osrc = lies("src/otterspiele.ts");
const ssrc = lies("src/storage.ts");
const css = lies("src/style.css").replace(/\s+/g, " ");

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => { const r = ZO.rngFrom("fluss-test" + k); return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(""); };
const SEEDS = Array.from({ length: 2000 }, (_, k) => seedOf(k));
const TIERE: Tempo[] = ["gemuetlich", "normal", "flott"];
const frei = (g: readonly F.Spur[]) => ([0, 1, 2] as F.Spur[]).filter((s) => !g.includes(s));

// ---------- eigene Tabellen und Rechnungen (nicht aus fluss.ts) ----------
const SICHT_38: Record<Tempo, [number, number, number]> = { gemuetlich: [3.8, 3.55, 3.3], normal: [3.3, 3.15, 3.0], flott: [2.8, 2.65, 2.5] };
const ABSTAND_38: Record<Tempo, [number, number, number]> = { gemuetlich: [1.8, 1.6, 1.4], normal: [1.4, 1.3, 1.2], flott: [1.1, 1.05, 1.0] };
const idx = (h: number) => Math.round(h * 2);
const zone = (t: number) => Math.max(0, Math.floor((t - 4.5) / 18));
const abschnittVon = (t: number) => Math.max(0, Math.ceil(t / 18) - 1);
const regel = (h: number, n: number) => (n === 0 ? Math.min(1, h + 0.5) : n === 1 ? h : Math.max(0, h - 0.5));
/** erwartete Stufenfolge für ein Muster (Zusammenstösse je Abschnitt), Länge = Zahl der Abschnitte */
const erwartet = (muster: readonly number[], abschnitte = 5) => { const s = [0]; for (let k = 0; k < abschnitte - 1; k++) s.push(regel(s[k], muster[k] ?? 0)); return s; };
/** alle 81 Muster (0, 1 oder 2 Zusammenstösse in den Abschnitten 1 bis 4) */
const MUSTER: number[][] = [];
for (let m = 0; m < 81; m++) MUSTER.push([0, 1, 2, 3].map((k) => Math.floor(m / 3 ** k) % 3));

/** Spielt eine Fahrt mit festen Schritten; `wahl` darf vor jedem Schritt tippen; `jedes` sieht die Fahrt nach jedem Schritt. */
function fahre(f: F.Fahrt, dt: number | ((k: number) => number), wahl?: (f: F.Fahrt) => void, jedes?: (f: F.Fahrt) => void) {
  const ev: F.Ereignis[] = [];
  for (let k = 0; k < 200000 && !f.ende; k++) { if (wahl) wahl(f); ev.push(...F.schritt(f, typeof dt === "number" ? dt : dt(k))); if (jedes) jedes(f); }
  return ev;
}
const naechsteAktive = (f: F.Fahrt) => { for (let i = f.naechste; i < f.plan.reihen.length; i++) if (F.aktiv(f.plan.reihen[i], f.dichte)) return f.plan.reihen[i]; return null; };
const geheZu = (f: F.Fahrt, ziel: number) => { while (f.spur !== ziel) F.tippen(f, ziel > f.spur ? 1 : -1); };
/** Löser: vor der nächsten aktiven Reihe auf eine freie Spur. */
const loeser = (f: F.Fahrt) => {
  const r = naechsteAktive(f);
  if (!r || r.t - f.t > 1 || !r.gesperrt.includes(f.spur)) return;
  geheZu(f, frei(r.gesperrt).sort((a, b) => Math.abs(a - f.spur) - Math.abs(b - f.spur))[0]);
};
/** Rempler: fährt immer in die gesperrte Spur der nächsten Reihe. */
const rempler = (f: F.Fahrt) => {
  const r = f.plan.reihen[f.naechste];
  if (!r || r.gesperrt.includes(f.spur)) return;
  F.tippen(f, r.gesperrt[0] > f.spur ? 1 : -1);
};
/** Zusammenstösse im Abschnitt k, eigene Rechnung aus getroffen */
const stoesse = (f: F.Fahrt, k: number) => f.getroffen.filter((i) => abschnittVon(f.plan.reihen[i].t) === k).length;
/** Fahrer nach Muster: rempelt in Abschnitt k genau muster[k] Mal, weicht sonst aus. */
const musterFahrer = (muster: readonly number[]) => (f: F.Fahrt) => {
  const r = naechsteAktive(f);
  if (!r || r.t - f.t > 1) return;
  const k = abschnittVon(r.t);
  if (stoesse(f, k) < (muster[k] ?? 0) && r.t >= f.schonBis) {
    if (!r.gesperrt.includes(f.spur)) geheZu(f, [...r.gesperrt].sort((a, b) => Math.abs(a - f.spur) - Math.abs(b - f.spur))[0]);
  } else if (r.gesperrt.includes(f.spur)) geheZu(f, frei(r.gesperrt).sort((a, b) => Math.abs(a - f.spur) - Math.abs(b - f.spur))[0]);
};
const gefahrenWieMuster = (f: F.Fahrt, muster: readonly number[]) => [0, 1, 2, 3].every((k) => k >= f.abschnitte - 1 || stoesse(f, k) === muster[k]);

// ==================== AK-38.1 Tierwahl ====================
describe("AK-38.1 Tierwahl", () => {
  it("AK-38.1: erlaubteTiere bei Grenze Fisch: Schildkröte, Otter, Fisch, langsam nach schnell (T-38.1.1)", () => {
    expect(U.erlaubteTiere("flott")).toEqual(["gemuetlich", "normal", "flott"]);
  });
  it("AK-38.1: drei Knöpfe mit Bild und Wort, data-fl=\"tier\", data-v in der Reihenfolge (T-38.1.2)", () => {
    const h = U.tierWahlHtml(["gemuetlich", "normal", "flott"], "normal");
    const knoepfe = h.match(/<button [^>]*>/g)!;
    expect(knoepfe).toHaveLength(3);
    expect(knoepfe.every((b) => b.includes('class="tempotier') && b.includes('data-fl="tier"'))).toBe(true);
    expect(knoepfe.map((b) => /data-v="(\w+)"/.exec(b)![1])).toEqual(["gemuetlich", "normal", "flott"]);
    const teile = h.split("<button ").slice(1);
    teile.forEach((t, i) => {
      expect(t).toMatch(/<svg class="tempotier-bild"[^>]*aria-hidden="true"/);
      expect(t).toContain(`<span class="tempotier-wort">${["Schildkröte", "Otter", "Fisch"][i]}</span>`);
    });
  });
  it("AK-38.1: Tierbilder als SVG im Code, ohne Skript, ohne Adresse, nur Variablen; Fisch im Blau des Sammelfischs, nicht gold (T-38.1.3)", () => {
    for (const t of TIERE) {
      const b = U.tempoTierBild(t);
      expect(b.startsWith("<svg")).toBe(true);
      expect(b).not.toMatch(/<script|href|https?:|#[0-9a-fA-F]{3,8}\b|rgba?\(/);
      for (const m of b.match(/(fill|stroke)="[^"]*"/g) || []) expect(m).toMatch(/="(var\(--[\w-]+\)|none)"/);
    }
    expect(U.tempoTierBild("flott")).toContain("var(--sammelfisch)");
    expect(U.tempoTierBild("flott")).not.toContain("var(--gold)");
    expect(css).toContain("--sammelfisch:#4FB0C6");
    expect(ui).toContain('fill="var(--sammelfisch)"');
    expect(ui).not.toContain("#4FB0C6");
    expect(U.tempoTierBild("gemuetlich")).toContain("var(--tempo-kroete)");
    expect(U.tempoTierBild("normal")).toContain("var(--otter)");
  });
  it("AK-38.1: Antippen wählt nur: kein Start, nichts gespeichert, Fenster nicht neu gezeichnet; Klasse und aria-pressed (T-38.1.4)", () => {
    expect(fui).toContain('else if (a === "tier") waehle(b.dataset.v as Tempo);');
    const w = fui.slice(fui.indexOf("function waehle("), fui.indexOf("  function zeigePause"));
    expect(w.length).toBeGreaterThan(100);
    expect(w).not.toMatch(/onStart|los\(|save\(|fenster\(|zeigeBereit\(|localStorage|\bo\.on/);
    expect(w).toContain('b.classList.toggle("on", on);');
    expect(w).toContain('b.setAttribute("aria-pressed", String(on));');
  });
  it("AK-38.1: onStart wird genau an einer Stelle gerufen, in los() über den Knopf «Los» (T-38.1.5)", () => {
    expect(fui.match(/o\.onStart\(/g)).toHaveLength(1);
    const los = fui.slice(fui.indexOf("  function los() {"), fui.indexOf("  function pauseAn()"));
    expect(los).toContain("o.onStart(tiere.length >= 2 ? wahl : \"\");");
    expect(fui).toContain('else if (a === "los") los();');
    expect(fui.match(/\blos\(\)/g)).toHaveLength(2); // Aufruf im Klick und die Funktion selbst
  });
  it("AK-38.1: neue Blase wörtlich «Wie schnell schwimmen wir? Unterwegs wird der Fluss etwas schneller.» (T-38.1.6)", () => {
    expect(U.tempoSatz(3, true)).toBe("Wie schnell schwimmen wir? Unterwegs wird der Fluss etwas schneller.");
    expect(U.tempoSatz(2, true)).toBe("Wie schnell schwimmen wir? Unterwegs wird der Fluss etwas schneller.");
  });
  it("AK-38.1: Reihenfolge im Startfenster: Plitsch, bisherige Blasen, neue Blase, Tierknöpfe, «Los» (T-38.1.7)", () => {
    const h = U.startFensterHtml({ plitsch: "<svg class=\"otter\"></svg>", saetze: U.startSaetze(3, true), tiere: TIERE, gewaehlt: "normal", schneller: true, test: false });
    const pos = ['<svg class="otter">', "Ich habe nur 3 Fische", "Tippe links", "Ich suche Fische", "Die Fische im Fluss gehören", "Wie schnell schwimmen wir?", 'data-v="gemuetlich"', 'data-v="flott"', 'data-fl="los"'].map((x) => h.indexOf(x));
    expect(pos.every((p) => p >= 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
    // nur 1 Abschnitt (Korb 1): der Satz zum Anstieg fehlt, die Frage bleibt (Entscheid von Michael 20.12.2026)
    const eins = U.startFensterHtml({ plitsch: "", saetze: U.startSaetze(1, false), tiere: TIERE, gewaehlt: "normal", schneller: F.wirdSchneller(true, 1), test: false });
    expect(eins).toContain('<div class="bubble fluss-blase">Wie schnell schwimmen wir?</div>');
    expect(eins).not.toContain("Unterwegs wird der Fluss");
  });
  it("AK-38.1: die bisherigen Sätze im Startfenster sind unverändert (T-38.1.8)", () => {
    expect(U.startSaetze(5, false)).toEqual(["Tippe links oder rechts. Dann schwimme ich zur Seite.", "Ich suche Fische im Fluss. Zu Hause zählen wir sie."]);
    expect(U.startSaetze(1, true)).toEqual(["Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt.", "Tippe links oder rechts. Dann schwimme ich zur Seite.", "Ich suche Fische im Fluss. Zu Hause zählen wir sie.", "Die Fische im Fluss gehören dem Fluss. Aus deinem Korb esse ich nur einen pro Abschnitt."]);
    expect(U.startSaetze(3, false)[0]).toBe("Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte.");
  });
});

// ==================== AK-38.2 Grenze der Eltern ====================
describe("AK-38.2 Grenze der Eltern", () => {
  it("AK-38.2: hoechstTier: leer und flott = Fisch, normal = Otter, gemuetlich = Schildkröte (T-38.2.1)", () => {
    expect(["", "flott", "normal", "gemuetlich"].map((t) => Store.hoechstTier(t))).toEqual(["flott", "flott", "normal", "gemuetlich"]);
    expect(Store.hoechstTier("rasant")).toBe("flott");
  });
  it("AK-38.2: Grenze Otter zwei Tiere, Grenze Schildkröte eines (T-38.2.2)", () => {
    expect(U.erlaubteTiere("normal")).toEqual(["gemuetlich", "normal"]);
    expect(U.erlaubteTiere("gemuetlich")).toEqual(["gemuetlich"]);
  });
  it("AK-38.2: zwei Knöpfe, der Fisch fehlt ganz (nicht ausgegraut) (T-38.2.3)", () => {
    const h = U.tierWahlHtml(["gemuetlich", "normal"], "normal");
    expect(h.match(/<button /g)).toHaveLength(2);
    expect(h).not.toMatch(/data-v="flott"|Fisch|disabled|aria-disabled/);
    expect(h).toContain('class="tempotiere zwei"');
  });
  it("AK-38.2: Grenze Schildkröte: keine Knöpfe, keine Gruppe, keine Frage; nur der Satz zum Anstieg (T-38.2.4)", () => {
    const h = U.startFensterHtml({ plitsch: "", saetze: U.startSaetze(5, false), tiere: ["gemuetlich"], gewaehlt: "gemuetlich", schneller: true, test: false });
    expect(h).not.toContain('data-fl="tier"');
    expect(h).not.toContain('role="group"');
    expect(h).not.toContain("Wie schnell schwimmen wir?");
    expect(h).toContain('<div class="bubble fluss-blase">Unterwegs wird der Fluss etwas schneller.</div>');
    expect(U.tempoSatz(1, true)).toBe("Unterwegs wird der Fluss etwas schneller.");
  });
  it("AK-38.2: kein Schloss, kein Freischalten (T-38.2.5)", () => {
    const block = css.slice(css.indexOf("/* Flussfahrt-Tempo (Ticket 38): Tierknöpfe"), css.indexOf("/* Startseite (Ticket 20): Kopf"));
    for (const s of [fui, block]) expect(s).not.toMatch(/\bSchloss\b|\block\b|"gesperrt"|freischalten|ausgegraut/i);
  });
  it("AK-38.2: bei Grenze Schildkröte fährt die Schildkröte, auch wenn die gespeicherte Wahl der Fisch ist (T-38.2.6)", () => {
    const v = Store.tierVorwahl("flott", Store.hoechstTier("gemuetlich"), false);
    expect(v).toBe("gemuetlich");
    expect(U.erlaubteTiere("gemuetlich")).toContain(v);
    expect(F.neueFahrt("ABCDE", 5, v, true)!.plan.tempo).toBe("gemuetlich");
    // die Oberfläche wählt nie ein Tier ausserhalb der Grenze
    expect(fui).toContain("let wahl: Tempo = tiere.includes(o.vorwahl) ? o.vorwahl : tiere[tiere.length - 1];");
  });
});

// ==================== AK-38.3 Vorwahl ====================
describe("AK-38.3 Vorwahl", () => {
  // Tabelle aus der Testdatei: Zeilen kindTempo (leer ohne/mit weniger Bewegung, Schildkröte, Otter, Fisch), Spalten Grenze Fisch, Otter, Schildkröte
  const G: Tempo[] = ["flott", "normal", "gemuetlich"];
  it("AK-38.3: tierVorwahl für alle 24 Eingaben (T-38.3.1)", () => {
    const soll: Record<string, Tempo[]> = {
      "leer,false": ["normal", "normal", "gemuetlich"], "leer,true": ["gemuetlich", "gemuetlich", "gemuetlich"],
      gemuetlich: ["gemuetlich", "gemuetlich", "gemuetlich"], normal: ["normal", "normal", "gemuetlich"], flott: ["flott", "normal", "gemuetlich"],
    };
    for (const w of [false, true]) {
      expect(G.map((g) => Store.tierVorwahl("", g, w))).toEqual(soll["leer," + w]);
      for (const k of TIERE) expect(G.map((g) => Store.tierVorwahl(k, g, w)), k + " " + w).toEqual(soll[k]);
    }
  });
  it("AK-38.3: die Vorwahl liegt immer in den erlaubten Tieren (T-38.3.2)", () => {
    for (const k of ["", ...TIERE]) for (const g of G) for (const w of [false, true]) expect(U.erlaubteTiere(g)).toContain(Store.tierVorwahl(k, g, w));
  });
  it("AK-38.3: im Startfenster ist genau ein Knopf gewählt, die Vorwahl (T-38.3.3)", () => {
    for (const g of TIERE) {
      const h = U.tierWahlHtml(TIERE, g);
      expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
      expect(h.match(/aria-pressed="false"/g)).toHaveLength(2);
      expect(h).toMatch(new RegExp(`<button class="tempotier on" data-fl="tier" data-v="${g}" aria-pressed="true"`));
      expect(h.match(/class="tempotier on"/g)).toHaveLength(1);
    }
  });
  it("AK-38.3: Grenze senken und wieder heben: der gespeicherte Fisch gilt wieder (T-38.3.4)", () => {
    let fluss = { ...Store.emptyFluss(), kindTempo: "flott" as Tempo };
    expect(Store.tierVorwahl(fluss.kindTempo, Store.hoechstTier("normal"), false)).toBe("normal");
    fluss = { ...fluss, tempo: "normal" };
    expect(fluss.kindTempo).toBe("flott");
    fluss = { ...fluss, tempo: "flott" };
    expect(Store.tierVorwahl(fluss.kindTempo, Store.hoechstTier(fluss.tempo), false)).toBe("flott");
  });
  it("AK-38.3: ungültige Wahl wirkt wie leer, ohne Ausnahme (T-38.3.5)", () => {
    for (const k of ["schnell", undefined, null, 5]) {
      expect(Store.tierVorwahl(k, "flott", false)).toBe("normal");
      expect(Store.tierVorwahl(k, "flott", true)).toBe("gemuetlich");
    }
  });
});

// ==================== AK-38.4 Speichern erst mit «Los» ====================
describe("AK-38.4 Speichern erst mit «Los»", () => {
  it("AK-38.4: fahrtBeginnt mit Wahl setzt kindTempo, zählt die Fahrt, schliesst den Merker, neues Objekt (T-38.4.1)", () => {
    const a = { ...Store.emptyFluss("normal"), fahrten: 2, offen: "M" as const, entdeckt: 9 };
    const kopie = JSON.stringify(a);
    const b = Store.fahrtBeginnt(a, "flott");
    expect(b).toEqual({ ...a, fahrten: 3, offen: "", kindTempo: "flott" });
    expect(b).not.toBe(a);
    expect(JSON.stringify(a)).toBe(kopie);
  });
  it("AK-38.4: ohne Wahl bleibt die frühere Wahl (T-38.4.2)", () => {
    const a = { ...Store.emptyFluss(), kindTempo: "flott" as Tempo };
    expect(Store.fahrtBeginnt(a).kindTempo).toBe("flott");
    expect(Store.fahrtBeginnt(a, "").kindTempo).toBe("flott");
    expect(Store.fahrtBeginnt(a, "").fahrten).toBe(1);
  });
  it("AK-38.4: ungültige Wahl ändert nichts, keine Ausnahme (T-38.4.3)", () => {
    const a = { ...Store.emptyFluss(), kindTempo: "normal" as Tempo };
    expect(Store.fahrtBeginnt(a, "turbo" as never).kindTempo).toBe("normal");
  });
  it("AK-38.4: ui.ts reicht die Wahl an fahrtBeginnt und speichert; «Zurück» speichert nichts (T-38.4.4)", () => {
    expect(ui).toContain("onStart: (wahl) => { S.fluss = Store.fahrtBeginnt(S.fluss, wahl); S.hinweise.ersteFahrt = true; save(); },");
    const starten = ui.slice(ui.indexOf("  function flussStarten()"), ui.indexOf("  function flussTestStarten()"));
    const zurueck = starten.slice(starten.indexOf("onZurueck:"), starten.indexOf("onAufgaben:"));
    expect(zurueck).not.toMatch(/save\(|kindTempo|fahrtBeginnt/);
  });
  it("AK-38.4: onStart bekommt leer, wenn weniger als zwei Tiere zu sehen waren, sonst das Tier (T-38.4.5)", () => {
    expect(fui).toContain('o.onStart(tiere.length >= 2 ? wahl : "");');
  });
  it("AK-38.4: Antippen schreibt nichts (kein Speicher, keine Rückmeldung an die Oberfläche) (T-38.4.6)", () => {
    const w = fui.slice(fui.indexOf("function waehle("), fui.indexOf("  function zeigePause"));
    expect(w.length).toBeGreaterThan(100);
    expect(w).not.toMatch(/localStorage|o\.on\w+\(|test\.on/);
  });
});

// ==================== AK-38.5 Tempowerte ====================
describe("AK-38.5 Tempowerte", () => {
  it("AK-38.5: Vorlauf je Tier und Stufe genau wie in der Tabelle (T-38.5.1)", () => {
    for (const t of TIERE) expect([0, 0.5, 1].map((h) => F.sichtFuer(t, h))).toEqual(SICHT_38[t]);
  });
  it("AK-38.5: Mindestabstand je Tier und Stufe genau wie in der Tabelle (T-38.5.2)", () => {
    for (const t of TIERE) expect([0, 0.5, 1].map((h) => F.abstandFuer(t, h))).toEqual(ABSTAND_38[t]);
  });
  it("AK-38.5: Grundwerte und Untergrenzen (T-38.5.3)", () => {
    expect(F.SICHT).toEqual({ gemuetlich: 3.8, normal: 3.3, flott: 2.8 });
    expect(F.ABSTAND).toEqual({ gemuetlich: 1.8, normal: 1.4, flott: 1.1 });
    expect(F.MIN_SICHT).toBe(2.5);
    expect(F.MIN_ABSTAND).toBe(1);
  });
  it("AK-38.5: kein Wert unter der Grenze, auch nicht bei unerwarteter Stufe (T-38.5.4)", () => {
    for (const t of TIERE) for (const h of [0, 0.5, 1, -1, 0.25, 2, NaN, Infinity, -Infinity]) {
      expect(F.sichtFuer(t, h)).toBeGreaterThanOrEqual(2.5);
      expect(F.abstandFuer(t, h)).toBeGreaterThanOrEqual(1);
    }
  });
  it("AK-38.5: übrige Konstanten unverändert (T-38.5.5)", () => {
    expect([F.ABSCHNITT_S, F.MAX_ABSCHNITTE, F.ENDE_FREI, F.RUHIG_ABSTAND, F.MAX_FISCHE, F.SICHERUNG_S, F.LANGSAM_FAKTOR, F.LANGSAM_ECHT, F.SCHONZEIT, F.DICHTE_SCHRITT, F.MIN_DICHTE])
      .toEqual([18, 5, 3, 2.5, 20, 120, 0.6, 2, 1, 0.05, 0.7]);
  });
  it("AK-38.5: Dauer a × 18 s bei jedem Tier, mit und ohne Anstieg; mit dem Löser Ziel bei Spielzeit = Dauer (T-38.5.6)", () => {
    for (const s of SEEDS.slice(0, 300)) for (const t of TIERE) for (const st of [false, true]) for (let a = 1; a <= 5; a++) {
      expect(F.fahrplan(s, a, t, st).dauer).toBe(a * 18);
    }
    for (const s of SEEDS.slice(0, 100)) for (const t of TIERE) for (const st of [false, true]) {
      const f = F.neueFahrt(s, 5, t, st)!;
      const ev = fahre(f, 0.05, loeser);
      expect(ev.at(-1)).toEqual({ art: "ziel", sicherung: false });
      expect(f.t).toBeCloseTo(90, 9);
    }
  });
  it("AK-38.5: Futterpreis gleich: Abschnitte = kleinere Zahl von 5 und Korb, je Abschnitt ein Ereignis und genau 1 Fisch (T-38.5.7)", () => {
    for (const t of TIERE) for (const st of [false, true]) for (const korb of [1, 2, 3, 5, 12]) {
      const f = F.neueFahrt(SEEDS[9], korb, t, st)!;
      expect(f.abschnitte).toBe(Math.min(5, korb));
      let stand = { futter: korb, fluss: Store.emptyFluss() };
      const ev = fahre(f, 0.05, loeser, undefined);
      for (const e of ev) if (e.art === "abschnitt") stand = Store.abschnittGegessen(stand);
      expect(ev.filter((e) => e.art === "abschnitt")).toHaveLength(Math.min(5, korb));
      expect(stand.futter).toBe(korb - Math.min(5, korb));
    }
    expect(O.preis(O.otterSpiel("fluss")!, 12)).toBe(5);
    expect(O.preis(O.otterSpiel("fluss")!, 3)).toBe(3);
  });
  it("AK-38.5: Vorlauf im Bild für alle 9 Werte mindestens 2,5 s und mindestens der Vorlauf (T-38.5.8)", () => {
    for (const t of TIERE) for (const sicht of SICHT_38[t]) for (const [W, H] of [[600, 800], [370, 700], [300, 400], [820, 1100]]) {
      const yP = H * 0.74, s = W * 0.085;
      expect(U.sichtbarVorher(sicht, yP, s * 0.38)).toBeGreaterThanOrEqual(2.5);
      expect(U.sichtbarVorher(sicht, yP, s * 0.38)).toBeGreaterThanOrEqual(sicht);
      expect(U.reiheY(0, sicht, yP)).toBeCloseTo(yP, 9);
      expect(U.reiheY(U.zeichenVorlauf(sicht, yP, s * 1.4), sicht, yP)).toBeCloseTo(-s * 1.4, 6);
    }
  });
  it("AK-38.5: Abstand im Fahrplan nach der geplanten Stufe der Zone; Fisch mit Anstieg nie unter 1,0 s, in Zone 0 nie unter 1,1 s (T-38.5.9)", () => {
    let minFisch = Infinity, minFischZ0 = Infinity;
    for (const s of SEEDS) for (const t of TIERE) for (const st of [false, true]) {
      const p = F.fahrplan(s, 5, t, st);
      for (let i = 1; i < p.reihen.length; i++) {
        const vor = p.reihen[i - 1], d = p.reihen[i].t - vor.t;
        const soll = ABSTAND_38[t][st ? Math.min(2, zone(vor.t)) : 0];
        if (d < soll - 1e-9) throw new Error(`${s} ${t} ${st}: Abstand ${d} < ${soll}`);
        if (t === "flott" && st) { minFisch = Math.min(minFisch, d); if (zone(vor.t) === 0) minFischZ0 = Math.min(minFischZ0, d); }
      }
    }
    expect(minFisch).toBeGreaterThanOrEqual(1 - 1e-9);
    expect(minFischZ0).toBeGreaterThanOrEqual(1.1 - 1e-9);
  });
  it("AK-38.5: erste Reihe nach 4,2 bis 5,0 s; Abschnitt 1 ruhig bei jedem Tier (T-38.5.10)", () => {
    for (const s of SEEDS) for (const t of TIERE) for (const st of [false, true]) {
      const p = F.fahrplan(s, 5, t, st);
      expect(p.reihen[0].t).toBeGreaterThanOrEqual(4.2); expect(p.reihen[0].t).toBeLessThanOrEqual(5.0);
      const ruhig = p.reihen.filter((r) => r.t < 18);
      for (let i = 0; i < ruhig.length; i++) {
        if (ruhig[i].gesperrt.length !== 1) throw new Error(`${s} ${t}: Abschnitt 1 nicht ruhig`);
        if (i && ruhig[i].t - ruhig[i - 1].t < 2.5 - 1e-9) throw new Error(`${s} ${t}: Abstand in Abschnitt 1`);
      }
    }
  });
});

// ==================== AK-38.6 Sanft schneller ====================
describe("AK-38.6 Sanft schneller", () => {
  it("AK-38.6: ohne Zusammenstoss eine halbe Stufe schneller, höchstens 1 (T-38.6.1)", () => {
    expect([0, 0.5, 1].map((h) => F.naechsteStufe(h, 0, true))).toEqual([0.5, 1, 1]);
  });
  it("AK-38.6: Löser, 5 Abschnitte, jedes Tier mit Anstieg: 0, ½, 1, 1, 1 (T-38.6.2)", () => {
    for (const s of SEEDS.slice(0, 300)) for (const t of TIERE) {
      const f = F.neueFahrt(s, 5, t, true)!;
      fahre(f, 0.05, loeser);
      expect(f.stufen).toEqual([0, 0.5, 1, 1, 1]);
    }
  });
  it("AK-38.6: Korb 1 bis 4: Länge der Folge = Zahl der Abschnitte, am Ziel kein Entscheid (T-38.6.3)", () => {
    const soll = [[0], [0, 0.5], [0, 0.5, 1], [0, 0.5, 1, 1]];
    for (const korb of [1, 2, 3, 4]) for (const t of TIERE) {
      const f = F.neueFahrt(SEEDS[11], korb, t, true)!;
      fahre(f, 0.05, loeser);
      expect(f.stufen).toEqual(soll[korb - 1]);
    }
  });
  it("AK-38.6: zoneVon und EINPLAN_S (T-38.6.4)", () => {
    expect(F.EINPLAN_S).toBe(4.5);
    expect([0, 4.5, 22.499, 22.5, 40.499, 40.5, 76.5, -3].map(F.zoneVon)).toEqual([0, 0, 0, 1, 1, 2, 4, 0]);
    expect(F.zoneVon(NaN)).toBe(0);
  });
  it("AK-38.6: Vorlauf der Reihen in der Löser-Fahrt nach ihrer Zone: Grund, halbe Stufe, ganze Stufe (T-38.6.5)", () => {
    for (const t of TIERE) for (const s of SEEDS.slice(0, 50)) {
      const f = F.neueFahrt(s, 5, t, true)!;
      fahre(f, 0.05, loeser);
      for (const r of f.plan.reihen) {
        const soll = r.t < 22.5 ? SICHT_38[t][0] : r.t < 40.5 ? SICHT_38[t][1] : SICHT_38[t][2];
        expect(F.sichtDerReihe(f, r)).toBe(soll);
      }
    }
  });
  it("AK-38.6: die Regel kennt die Grenze der Eltern nicht; Grenz-Tier erreicht eine Stufe mehr (T-38.6.6)", () => {
    expect(F.naechsteStufe.length).toBe(3);
    expect(fsrc).not.toMatch(/hoechst/);
    // Otter bei Grenze Otter erreicht 3,0 s, Schildkröte bei Grenze Schildkröte 3,3 s
    for (const [g, soll] of [["normal", 3.0], ["gemuetlich", 3.3]] as const) {
      const t = Store.tierVorwahl(g, g, false);
      const f = F.neueFahrt(SEEDS[12], 5, t, true)!;
      fahre(f, 0.05, loeser);
      expect(Math.min(...f.plan.reihen.map((r) => F.sichtDerReihe(f, r)))).toBe(soll);
    }
  });
  it("AK-38.6: nie über eine Stufe: 10 000 beliebige Folgen bleiben in {0, ½, 1} (T-38.6.7)", () => {
    const r = ZO.rngFrom("T-38.6.7");
    for (let k = 0; k < 10000; k++) {
      let h = 0;
      for (let j = 0; j < 4; j++) { h = F.naechsteStufe(h, Math.floor(r() * 5), true); expect([0, 0.5, 1]).toContain(h); }
    }
  });
  it("AK-38.6: Abschnitt 1 hat immer Stufe 0 (T-38.6.8)", () => {
    for (const t of TIERE) for (const st of [false, true]) for (const fahrer of [loeser, rempler]) {
      const f = F.neueFahrt(SEEDS[13], 5, t, st)!;
      expect(f.stufen).toEqual([0]);
      fahre(f, 0.05, fahrer);
      expect(f.stufen[0]).toBe(0);
    }
  });
});

// ==================== AK-38.7 Nach Zusammenstössen ====================
describe("AK-38.7 Nach Zusammenstössen", () => {
  it("AK-38.7: Regel für h ∈ {0, ½, 1} und 0, 1, 2, 3, 10 Zusammenstösse (T-38.7.1)", () => {
    const soll: Record<number, number[]> = { 0: [0.5, 1, 1], 1: [0, 0.5, 1], 2: [0, 0, 0.5], 3: [0, 0, 0.5], 10: [0, 0, 0.5] };
    for (const n of [0, 1, 2, 3, 10]) expect([0, 0.5, 1].map((h) => F.naechsteStufe(h, n, true))).toEqual(soll[n]);
  });
  it("AK-38.7: alle 81 Muster mit dem Fahrer nach Muster, 3 Tiere: Stufenfolge wie gerechnet; feste Beispiele (T-38.7.2)", () => {
    const bsp: [number[], number[]][] = [
      [[0, 0, 0, 0], [0, 0.5, 1, 1, 1]], [[1, 0, 0, 0], [0, 0, 0.5, 1, 1]], [[2, 0, 0, 0], [0, 0, 0.5, 1, 1]], [[0, 2, 0, 0], [0, 0.5, 0, 0.5, 1]],
      [[0, 0, 2, 2], [0, 0.5, 1, 0.5, 0]], [[0, 0, 1, 2], [0, 0.5, 1, 1, 0.5]], [[0, 1, 1, 1], [0, 0.5, 0.5, 0.5, 0.5]], [[2, 2, 2, 2], [0, 0, 0, 0, 0]],
    ];
    for (const [m, s] of bsp) expect(erwartet(m)).toEqual(s);
    let gefahren = 0, versucht = 0;
    for (const m of MUSTER) for (const t of TIERE) for (const s of SEEDS.slice(0, 40)) {
      versucht++;
      const f = F.neueFahrt(s, 5, t, true)!;
      fahre(f, 0.05, musterFahrer(m));
      if (!gefahrenWieMuster(f, m)) continue;
      gefahren++;
      expect(f.stufen, `${m} ${t} ${s}`).toEqual(erwartet(m));
    }
    expect(gefahren / versucht).toBeGreaterThanOrEqual(0.95);
  });
  it("AK-38.7: nie unter das Grundtempo: Rempler-Fahrt (T-38.7.3)", () => {
    for (const t of TIERE) for (const s of SEEDS.slice(0, 100)) {
      const f = F.neueFahrt(s, 5, t, true)!;
      fahre(f, 0.05, rempler);
      expect(f.stufen.every((h) => h >= 0)).toBe(true);
      for (const r of f.plan.reihen) expect(F.sichtDerReihe(f, r)).toBeLessThanOrEqual(SICHT_38[t][0]);
    }
  });
  it("AK-38.7: gezählt wird je Abschnitt: je 1 in Abschnitt 2 und 3 ergibt zweimal «bleibt» (T-38.7.4)", () => {
    for (const t of TIERE) for (const s of SEEDS.slice(0, 30)) {
      const m = [0, 1, 1, 0];
      const f = F.neueFahrt(s, 5, t, true)!;
      fahre(f, 0.05, musterFahrer(m));
      if (!gefahrenWieMuster(f, m)) continue;
      expect(f.stufen).toEqual([0, 0.5, 0.5, 0.5, 1]);
    }
  });
  it("AK-38.7: der Fahrplan bleibt fest: Reihen nach der Fahrt gleich wie vor der Fahrt, bei jedem Muster (T-38.7.5)", () => {
    for (const m of MUSTER) for (const t of TIERE) {
      const s = SEEDS[(m[0] + 3 * m[1] + 9 * m[2] + 27 * m[3]) % 50];
      const vorher = JSON.stringify(F.fahrplan(s, 5, t, true));
      const f = F.neueFahrt(s, 5, t, true)!;
      fahre(f, 0.05, musterFahrer(m));
      expect(JSON.stringify(f.plan)).toBe(vorher);
    }
  });
  it("AK-38.7: die bisherige Reaktion bleibt: 2 s mit Faktor 0,6, 1 s Schonzeit (nicht in getroffen), Dichte − 0,05 bis 0,7 (T-38.7.6)", () => {
    for (const t of TIERE) {
      const f = F.neueFahrt(SEEDS[14], 5, t, true)!;
      let vorher = 1, gesehen = false;
      fahre(f, 0.05, rempler, (g) => {
        if (g.getroffen.length && !gesehen) { gesehen = true; expect(g.langsam).toBeGreaterThan(0); expect(g.langsam).toBeLessThanOrEqual(2); expect(g.dichte).toBeCloseTo(0.95, 9); }
        expect(g.dichte).toBeLessThanOrEqual(vorher); expect(g.dichte).toBeGreaterThanOrEqual(0.7); vorher = g.dichte;
      });
      // in der Schonzeit kein zweiter Eintrag: zwei Treffer liegen mindestens 1 s auseinander
      for (let i = 1; i < f.getroffen.length; i++) expect(f.plan.reihen[f.getroffen[i]].t - f.plan.reihen[f.getroffen[i - 1]].t).toBeGreaterThanOrEqual(1 - 1e-9);
    }
  });
  it("AK-38.7: kein neuer Zähler: die Fahrt hat die bisherigen Schlüssel plus genau «stufen» (T-38.7.7)", () => {
    const f = F.neueFahrt(SEEDS[15], 5, "flott", true)!;
    fahre(f, 0.05, rempler);
    expect(Object.keys(f).sort()).toEqual(["abschnitt", "abschnitte", "dichte", "echt", "ende", "entdeckt", "gefangen", "getroffen", "langsam", "naechste", "pausiert", "plan", "schonBis", "spur", "stufen", "t"]);
    expect(Object.keys(f).filter((k) => /stoss|crash|bump|fehler/i.test(k))).toEqual([]);
  });
  it("AK-38.7: eine Reihe genau auf der Abschnittsgrenze zählt zum alten Abschnitt, bei jeder Bildrate gleich (T-38.7.8)", () => {
    expect([18, 18.001, 36, 35.999, 0.5].map(F.abschnittDerReihe)).toEqual([0, 1, 1, 1, 0]);
    // Fahrt mit einer Reihe genau bei 36 s: ein Zusammenstoss dort zählt zu Abschnitt 2 (Index 1), nie zu beiden
    const p = F.fahrplan(SEEDS[16], 5, "normal", true);
    const i = p.reihen.findIndex((r) => r.t > 30 && r.t < 42);
    for (const fps of [30, 60, 120]) {
      const f = F.neueFahrt(SEEDS[16], 5, "normal", true)!;
      f.plan.reihen[i] = { ...f.plan.reihen[i], t: 36, gesperrt: [1], art: ["stein"], fisch: null, prio: 0 };
      // alle anderen Reihen der Abschnitte 1 bis 3 meiden, die Reihe bei 36 s treffen
      fahre(f, 1 / fps, (g) => { const r = naechsteAktive(g); if (!r || r.t - g.t > 1) return; if (r.t === 36) geheZu(g, 1); else if (r.gesperrt.includes(g.spur)) geheZu(g, frei(r.gesperrt)[0]); });
      expect(f.getroffen).toContain(i);
      expect(F.stoesseIm(f, 1)).toBe(1);
      expect(F.stoesseIm(f, 2)).toBe(f.getroffen.filter((j) => j !== i && abschnittVon(f.plan.reihen[j].t) === 2).length);
      expect(f.stufen.slice(0, 3)).toEqual([0, 0.5, 0.5]); // nach Abschnitt 2 «bleibt» (1 Zusammenstoss)
    }
  });
});

// ==================== AK-38.8 Keine Reihe wechselt ihr Tempo ====================
describe("AK-38.8 Keine Reihe wechselt ihr Tempo", () => {
  // Feld 600 × 800 und breitestes Feld (Breite = ¾ der Höhe)
  const feld = (W: number, H: number) => { const yP = H * 0.74, rand = W * 0.085 * 1.4; return { yP, vorF: U.zeichenVorlauf(1, yP, rand), nachF: (H - yP + rand) / yP }; };
  /** Bild für Bild (1/30 s): Vorlauf je Reihe fest, kein Überholen, gleichmässiges Gleiten */
  const pruefeBild = (f: F.Fahrt, fahrer: (f: F.Fahrt) => void) => {
    const { yP, vorF, nachF } = feld(600, 800);
    const erster = new Map<number, number>();
    const lage = new Map<number, { y: number; t: number }>();
    fahre(f, 1 / 30, fahrer, (g) => {
      const sb = F.sichtbar(g, vorF, nachF);
      const offen = sb.filter((x) => x.vor > 0).sort((a, b) => a.i - b.i);
      for (const { i, sicht, vor } of sb) {
        if (!erster.has(i)) erster.set(i, sicht);
        else if (erster.get(i) !== sicht) throw new Error(`Reihe ${i} wechselt den Vorlauf`);
        const y = U.reiheY(vor, sicht, yP), alt = lage.get(i);
        if (alt) { const soll = alt.y + ((g.t - alt.t) * yP) / sicht; if (Math.abs(y - soll) > 0.5) throw new Error(`Reihe ${i} springt`); }
        lage.set(i, { y, t: g.t });
      }
      for (let k = 1; k < offen.length; k++) if (U.reiheY(offen[k - 1].vor, offen[k - 1].sicht, yP) <= U.reiheY(offen[k].vor, offen[k].sicht, yP)) throw new Error("Überholen");
    });
    return erster.size;
  };
  it("AK-38.8: Vorlauf jeder Reihe bleibt vom Erscheinen bis zu Plitsch gleich, für alle 81 Muster und jedes Tier (T-38.8.1)", () => {
    let n = 0;
    for (const m of MUSTER) for (const t of TIERE) n += pruefeBild(F.neueFahrt(SEEDS[(m[0] * 7 + m[1] * 5 + m[2] * 3 + m[3]) % 100], 5, t, true)!, musterFahrer(m));
    expect(n).toBeGreaterThan(81 * 3 * 30);
  });
  it("AK-38.8: an der Grenze 18 · z gehören alle sichtbaren Reihen zu einer früheren Zone; neue erscheinen frühestens 0,2 s danach (T-38.8.2)", () => {
    const { vorF } = feld(600, 800); // Breite 600 = ¾ von 800: breitestes Feld
    for (const t of TIERE) for (const s of SEEDS.slice(0, 200)) {
      const p = F.fahrplan(s, 5, t, true);
      for (let z = 1; z < 5; z++) for (const r of p.reihen) if (zone(r.t) >= z) {
        // erscheint, sobald vor ≤ sicht · vorF, also zur Zeit r.t − sicht · vorF; höchster Vorlauf 3,8 s
        expect(r.t - SICHT_38[t][0] * vorF).toBeGreaterThanOrEqual(18 * z + 0.2);
      }
    }
  });
  it("AK-38.8: Reserve EINPLAN_S > grösster Zeichen-Vorlauf beim Seitenverhältnis 3 : 4 (T-38.8.3)", () => {
    const H = 800, W = 600, yP = H * 0.74;
    const groesster = U.zeichenVorlauf(3.8, yP, W * 0.085 * 1.4);
    expect(groesster).toBeLessThan(F.EINPLAN_S);
    expect(groesster).toBeCloseTo(4.26, 1);
    expect(fui).toContain("Math.floor((FH * 3) / 4)");
  });
  it("AK-38.8: kein Überholen, auch beim Rückschritt (Bild für Bild, alle Muster mit Rückschritt, 3 Tiere) (T-38.8.4)", () => {
    for (const m of MUSTER.filter((x) => x.includes(2))) for (const t of TIERE) pruefeBild(F.neueFahrt(SEEDS[(m[1] * 11 + m[3]) % 100 + 100], 5, t, true)!, musterFahrer(m));
  });
  it("AK-38.8: jede Reihe gleitet gleichmässig, auch über die Grenze (in pruefeBild, Abweichung < 0,5 px) (T-38.8.5)", () => {
    for (const t of TIERE) pruefeBild(F.neueFahrt(SEEDS[17], 5, t, true)!, loeser);
  });
  it("AK-38.8: jede Reihe erreicht Plitsch genau zu ihrer Zeit aus dem Fahrplan (T-38.8.6)", () => {
    for (const m of MUSTER) {
      const f = F.neueFahrt(SEEDS[18], 5, "flott", true)!;
      const vorher = F.fahrplan(SEEDS[18], 5, "flott", true).reihen.map((r) => r.t);
      const ankunft: number[] = [];
      let n = 0;
      fahre(f, 0.05, musterFahrer(m), (g) => { while (n < g.naechste) { ankunft.push(g.plan.reihen[n].t); n++; } });
      expect(ankunft).toEqual(vorher.slice(0, ankunft.length));
      expect(ankunft.length).toBe(vorher.length);
    }
  });
});

// ==================== AK-38.9 Deterministisch und fair ====================
describe("AK-38.9 Deterministisch und fair", () => {
  /** Invarianten 1 bis 6 (eigene Rechnung), für die bei `dichte` aktiven Reihen */
  function verstoss(p: F.Fahrplan, dichte: number): string | null {
    let vor: F.Reihe | null = null, fische = 0;
    for (const r of p.reihen) if (r.fisch !== null) { fische++; if (r.gesperrt.includes(r.fisch)) return "Fisch auf gesperrter Spur"; }
    if (fische > 20) return "zu viele Fische";
    for (const r of p.reihen.filter((x) => F.aktiv(x, dichte))) {
      if (r.gesperrt.length < 1 || r.gesperrt.length > 2) return "gesperrt " + r.gesperrt.length;
      if (!F.einWechselReicht(vor ? vor.gesperrt : null, r.gesperrt)) return "ein Wechsel reicht nicht bei " + r.t;
      if (vor && r.t - vor.t < ABSTAND_38[p.tempo][p.steigt ? Math.min(2, zone(vor.t)) : 0] - 1e-9) return "Abstand";
      if (r.t < 18 && (r.gesperrt.length !== 1 || (vor && r.t - vor.t < 2.5 - 1e-9))) return "Abschnitt 1 nicht ruhig";
      if (r.t > p.dauer - 3 + 1e-9) return "letzte 3 s nicht frei";
      vor = r;
    }
    return null;
  }
  it("AK-38.9: gleicher Seed, gleiches Tier, gleicher Anstieg ergibt denselben Fahrplan (T-38.9.1)", () => {
    for (const s of SEEDS.slice(0, 300)) for (let a = 1; a <= 5; a++) for (const t of TIERE) for (const st of [false, true]) expect(F.fahrplan(s, a, t, st)).toEqual(F.fahrplan(s, a, t, st));
  });
  it("AK-38.9: Invarianten 1 bis 6 über 2000 Seeds × 1 bis 5 Abschnitte × 3 Tiere × mit/ohne Anstieg × 3 Dichten (T-38.9.2)", () => {
    for (const s of SEEDS) for (let a = 1; a <= 5; a++) for (const t of TIERE) for (const st of [false, true]) {
      const p = F.fahrplan(s, a, t, st);
      for (const d of [1, 0.85, 0.7]) { const v = verstoss(p, d); if (v) throw new Error(`${s} ${a} ${t} ${st} ${d}: ${v}`); }
    }
  });
  it("AK-38.9: ein Spurwechsel reicht bei jeder Dichte von 0,70 bis 1,00 (T-38.9.3)", () => {
    for (const s of SEEDS.slice(0, 500)) for (const t of TIERE) for (const st of [false, true]) {
      const p = F.fahrplan(s, 5, t, st);
      for (let k = 70; k <= 100; k++) { const v = verstoss(p, k / 100); if (v) throw new Error(`${s} ${t} ${st} ${k}: ${v}`); }
    }
  });
  it("AK-38.9: Invarianten im Verlauf: die wirklich begegneten Reihen, alle 81 Muster × 3 Tiere (T-38.9.4)", () => {
    for (const m of MUSTER) for (const t of TIERE) for (const s of SEEDS.slice(0, 10)) {
      const f = F.neueFahrt(s, 5, t, true)!;
      const begegnet: F.Reihe[] = [];
      let n = 0, dichte = 1;
      fahre(f, 0.05, (g) => { dichte = g.dichte; musterFahrer(m)(g); }, (g) => {
        while (n < g.naechste) { const r = g.plan.reihen[n]; if (F.aktiv(r, dichte)) begegnet.push(r); n++; }
      });
      let vor: F.Reihe | null = null;
      for (const r of begegnet) {
        expect(r.gesperrt.length).toBeLessThanOrEqual(2);
        if (!F.einWechselReicht(vor ? vor.gesperrt : null, r.gesperrt)) throw new Error(`${m} ${t} ${s}: ein Wechsel reicht nicht`);
        if (r.fisch !== null) expect(r.gesperrt).not.toContain(r.fisch);
        vor = r;
      }
    }
  });
  it("AK-38.9: wer richtig ausweicht, kommt ohne Zusammenstoss ans Ziel: 2000 Seeds × 3 Tiere × mit/ohne Anstieg × 1 und 5 Abschnitte (T-38.9.5)", () => {
    for (const s of SEEDS) for (const t of TIERE) for (const st of [false, true]) for (const a of [1, 5]) {
      const f = F.neueFahrt(s, a, t, st)!;
      const ev = fahre(f, 0.05, loeser);
      if (f.getroffen.length) throw new Error(`${s} ${t} ${st} ${a}: Zusammenstoss`);
      expect(ev.at(-1)!.art).toBe("ziel");
      expect(f.ende).toBe("ziel");
    }
  });
  it("AK-38.9: nach 1, 2 oder 5 erzwungenen Zusammenstössen fährt der Löser den Rest ohne weiteren (T-38.9.6)", () => {
    for (const s of SEEDS.slice(0, 300)) for (const t of TIERE) for (const n of [1, 2, 5]) {
      const f = F.neueFahrt(s, 5, t, true)!;
      fahre(f, 0.05, (g) => (g.getroffen.length < n ? rempler(g) : loeser(g)));
      expect(f.getroffen.length).toBe(n);
      expect(f.ende).toBe("ziel");
    }
  });
  it("AK-38.9: gleiche Tipps zu festen Spielzeiten ergeben dieselbe Fahrt bei 30, 60, 120 Bildern und unregelmässig (T-38.9.7)", () => {
    for (const s of SEEDS.slice(0, 100)) for (const t of TIERE) {
      const res = [1 / 30, 1 / 60, 1 / 120, (k: number) => 0.001 + ((k * 7919) % 249) / 1000].map((dt) => {
        const f = F.neueFahrt(s, 5, t, true)!;
        const plan = f.plan.reihen.map((r, i) => ({ t: i ? (f.plan.reihen[i - 1].t + r.t) / 2 : r.t - 1, dir: (i % 3 === 0 ? -1 : 1) as -1 | 1 }));
        let k = 0;
        const ev = fahre(f, dt, (g) => { while (k < plan.length && g.t >= plan[k].t) { F.tippen(g, plan[k].dir); k++; } });
        return JSON.stringify({ ev: ev.filter((e) => e.art !== "ziel"), stufen: f.stufen, d: f.dichte, e: f.entdeckt, ende: f.ende });
      });
      expect(res[1]).toBe(res[0]); expect(res[2]).toBe(res[0]); expect(res[3]).toBe(res[0]);
    }
  });
  it("AK-38.9: dieselbe Fahrt zweimal mit denselben Tipps ist tief gleich (T-38.9.8)", () => {
    for (const t of TIERE) {
      const a = F.neueFahrt(SEEDS[19], 5, t, true)!, b = F.neueFahrt(SEEDS[19], 5, t, true)!;
      fahre(a, 1 / 60, musterFahrer([0, 2, 1, 0])); fahre(b, 1 / 60, musterFahrer([0, 2, 1, 0]));
      expect(a).toEqual(b);
    }
  });
  it("AK-38.9: Umentscheiden vor «Los» ändert nichts: Otter → Fisch → Otter gleich wie direkt Otter; Abschnitte gleich (T-38.9.9)", () => {
    for (const s of SEEDS.slice(0, 50)) {
      const direkt = F.neueFahrt(s, 4, "normal", true)!;
      const ueber = [F.neueFahrt(s, 4, "normal", true)!, F.neueFahrt(s, 4, "flott", true)!, F.neueFahrt(s, 4, "normal", true)!];
      expect(ueber[2]).toEqual(direkt);
      expect(new Set(ueber.map((f) => f.abschnitte))).toEqual(new Set([4]));
    }
  });
  describe("AK-38.9 kein Zufall, keine Uhrzeit (T-38.9.10)", () => {
    afterEach(() => vi.restoreAllMocks());
    it("AK-38.9: Math.random ist während Fahrplan, Fahrt, Regel und Ufer gesperrt; kein Math.random und kein Date im Quelltext (T-38.9.10)", () => {
      vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Math.random im Spiel"); });
      for (const t of TIERE) {
        const f = F.neueFahrt(SEEDS[20], 5, t, true)!;
        fahre(f, 0.05, (g) => { musterFahrer([0, 1, 2, 0])(g); F.uferWeg(g); F.bildStufe(g); });
        F.naechsteStufe(0.5, 2, true);
      }
      for (const src of [fsrc, fui]) { expect(src).not.toContain("Math.random"); expect(src).not.toMatch(/\bDate\b/); }
    });
  });
  it("AK-38.9: eigener Namensraum «F:» mit dem Tier (T-38.9.11)", () => {
    expect(fsrc).toContain('rngFrom("F:" + seed + ":" + tempo)');
  });
  it("AK-38.9: mit und ohne Anstieg gleich bis und mit der ersten Reihe der Zone 1 (T-38.9.12)", () => {
    for (const s of SEEDS.slice(0, 500)) for (const t of TIERE) {
      const a = F.fahrplan(s, 5, t, false).reihen, b = F.fahrplan(s, 5, t, true).reihen;
      const k = a.findIndex((r) => r.t >= 22.5);
      expect(b.slice(0, k + 1)).toEqual(a.slice(0, k + 1));
    }
  });
  it("AK-38.9: leerer oder kaputter Korb ergibt keine Fahrt, bei jedem Tier (T-38.9.13)", () => {
    for (const t of TIERE) for (const st of [false, true]) for (const k of [0, -1, NaN, "3" as unknown as number]) expect(F.neueFahrt("ABCDE", k, t, st)).toBeNull();
  });
});

// ==================== AK-38.10 «Bewegung reduzieren» ====================
describe("AK-38.10 «Bewegung reduzieren»", () => {
  it("AK-38.10: ohne Anstieg ist die Stufe immer 0 (T-38.10.1)", () => {
    for (const h of [0, 0.5, 1]) for (const n of [0, 1, 2, 5]) expect(F.naechsteStufe(h, n, false)).toBe(0);
  });
  it("AK-38.10: Fahrt ohne Anstieg: nur Nullen, jede Reihe im Grundtempo (T-38.10.2)", () => {
    for (const t of TIERE) for (const fahrer of [loeser, rempler]) for (const s of SEEDS.slice(0, 30)) {
      const f = F.neueFahrt(s, 5, t, false)!;
      fahre(f, 0.05, fahrer);
      expect(f.stufen.every((h) => h === 0)).toBe(true);
      for (const r of f.plan.reihen) expect(F.sichtDerReihe(f, r)).toBe(SICHT_38[t][0]);
    }
  });
  it("AK-38.10: Fahrplan ohne Anstieg mit dem Grundabstand in allen Zonen (Fisch 1,1 s, nie 1,0 s) (T-38.10.3)", () => {
    let min = Infinity;
    for (const s of SEEDS.slice(0, 1000)) { const r = F.fahrplan(s, 5, "flott", false).reihen; for (let i = 1; i < r.length; i++) min = Math.min(min, r[i].t - r[i - 1].t); }
    expect(min).toBeGreaterThanOrEqual(1.1 - 1e-9);
  });
  it("AK-38.10: der Satz zum Anstieg fehlt ohne Anstieg; bei einem Tier gibt es dann keine Blase; die Ansage ebenso (T-38.10.4)", () => {
    expect(U.tempoSatz(3, false)).toBe("Wie schnell schwimmen wir?");
    expect(U.tempoSatz(2, false)).toBe("Wie schnell schwimmen wir?");
    expect(U.tempoSatz(1, false)).toBe("");
    const h = U.startFensterHtml({ plitsch: "", saetze: ["A."], tiere: ["gemuetlich"], gewaehlt: "gemuetlich", schneller: false, test: false });
    expect(h.match(/fluss-blase/g)).toHaveLength(1);
    expect(U.startAnsage(["A."], 3, false)).toBe("A. Wie schnell schwimmen wir?");
    expect(U.startAnsage(["A."], 1, false)).toBe("A.");
    expect(U.startAnsage(["A."], 3, true)).toBe("A. Wie schnell schwimmen wir? Unterwegs wird der Fluss etwas schneller.");
    expect(F.wirdSchneller(false, 5)).toBe(false);
    expect(F.wirdSchneller(true, 1)).toBe(false);
    expect(F.wirdSchneller(true, 2)).toBe(true);
  });
  it("AK-38.10: steigt kommt in ui.ts aus wenigerBewegung, in der echten Fahrt und im Testmodus (T-38.10.5)", () => {
    expect(ui.match(/steigt: !wenigerBewegung\(\)/g)).toHaveLength(2);
    expect(fui).toContain("const schneller = F.wirdSchneller(o.steigt, f.abschnitte);");
  });
  it("AK-38.10: Wasser steht, keine Bugwelle, Wellen in der Grundlänge bei weniger Bewegung (T-38.10.6)", () => {
    expect(fui).toContain("const scroll = weniger ? 0 :");
    expect(fui).toContain("const wb = wellenBild(weniger ? 0 : F.bildStufe(f));");
    const bw = fui.slice(fui.indexOf("function bugwelle("), fui.indexOf("  function zeichne()"));
    expect(bw).toContain('if (weniger || zustand === "ende") return;');
  });
  it("AK-38.10: ohne frühere Wahl die Schildkröte, das Kind kann trotzdem jedes erlaubte Tier wählen (T-38.10.7)", () => {
    expect(Store.tierVorwahl("", "flott", true)).toBe("gemuetlich");
    expect(U.erlaubteTiere("flott")).toHaveLength(3);
    const f = F.neueFahrt(SEEDS[21], 5, "flott", false)!;
    fahre(f, 0.05, loeser);
    for (const r of f.plan.reihen) expect(F.sichtDerReihe(f, r)).toBe(2.8);
  });
});

// ==================== AK-38.11 Sichtbar am Wasser ====================
describe("AK-38.11 Sichtbar am Wasser", () => {
  const v = (t: Tempo, h: number) => 1 / SICHT_38[t][idx(h)];
  it("AK-38.11: ausserhalb des Übergangs zieht das Ufer im Tempo einer Reihe der Stufe (T-38.11.1)", () => {
    for (const t of TIERE) for (const h of [0, 0.5, 1]) {
      const st = [0, h, h];
      const d = F.uferWegBei(t, st, 30) - F.uferWegBei(t, st, 29); // mitten in Abschnitt 2, nach dem Übergang
      expect(Math.abs(d / v(t, h) - 1)).toBeLessThan(0.001);
    }
    // Otter im Grundtempo: 0,74 / 3,3 = 0,224 Bildhöhen je Sekunde
    expect(0.74 * (F.uferWegBei("normal", [0], 2) - F.uferWegBei("normal", [0], 1))).toBeCloseTo(0.224, 3);
  });
  it("AK-38.11: Übergang an der Grenze über 2 s linear, schneller und langsamer (T-38.11.2)", () => {
    expect(F.UEBERGANG_S).toBe(2);
    for (const [a, b] of [[0, 0.5], [0.5, 1], [1, 0.5], [0.5, 0]]) for (const t of TIERE) {
      const st = [a, b];
      const tempo = (x: number) => (F.uferWegBei(t, st, x + 1e-4) - F.uferWegBei(t, st, x - 1e-4)) / 2e-4;
      expect(tempo(17.9)).toBeCloseTo(v(t, a), 4);
      expect(tempo(18.0001)).toBeCloseTo(v(t, a), 3);
      expect(tempo(19)).toBeCloseTo((v(t, a) + v(t, b)) / 2, 4);
      expect(tempo(20.1)).toBeCloseTo(v(t, b), 4);
    }
  });
  it("AK-38.11: ohne Sprung: in 1-ms-Schritten von 1 s vor bis 3 s nach jeder Grenze nie rückwärts, nie zu weit (T-38.11.3)", () => {
    for (const t of TIERE) for (const st of [[0, 0.5, 1, 0.5, 0], [0, 0, 0.5, 1, 1]]) {
      const vmax = 1 / SICHT_38[t][2];
      for (const g of [18, 36, 54, 72]) {
        let alt = F.uferWegBei(t, st, g - 1);
        for (let x = g - 1 + 0.001; x <= g + 3; x += 0.001) {
          const neu = F.uferWegBei(t, st, x);
          if (neu - alt < 0 || neu - alt > vmax * 0.001 + 1e-9) throw new Error(`${t} ${st} bei ${x}: Zuwachs ${neu - alt}`);
          alt = neu;
        }
      }
    }
  });
  it("AK-38.11: geschlossene Form: gleich bei jeder Bildrate, steht in der Pause, langsamer nach einem Zusammenstoss (T-38.11.4)", () => {
    const wege = [1 / 30, 1 / 60, 1 / 120, 0.25].map((dt) => {
      const f = F.neueFahrt(SEEDS[22], 5, "flott", true)!;
      fahre(f, dt, loeser);
      return F.uferWeg(f);
    });
    for (const w of wege) expect(w).toBeCloseTo(wege[0], 9);
    const f = F.neueFahrt(SEEDS[22], 5, "normal", true)!;
    F.schritt(f, 1); F.pause(f, true);
    const w = F.uferWeg(f);
    for (let i = 0; i < 100; i++) F.schritt(f, 1 / 60);
    expect(F.uferWeg(f)).toBe(w);
    // nach einem Zusammenstoss läuft die Spielzeit 2 s mit Faktor 0,6, das Ufer also auch
    const g = F.neueFahrt(SEEDS[23], 5, "normal", true)!;
    fahre(g, 1 / 60, (x) => { if (!x.getroffen.length) rempler(x); else x.ende = x.ende ?? null; });
    const h = F.neueFahrt(SEEDS[23], 5, "normal", true)!;
    while (!h.getroffen.length) { rempler(h); F.schritt(h, 1 / 60); }
    const w0 = F.uferWeg(h);
    F.schritt(h, 0.05);
    expect((F.uferWeg(h) - w0) / (0.05 * 0.6 / 3.3)).toBeCloseTo(1, 2);
  });
  it("AK-38.11: bleibt die Stufe gleich, ändert sich das Tempo an der Grenze nicht (T-38.11.5)", () => {
    for (const t of TIERE) for (const h of [0, 0.5, 1]) {
      const st = [h, h];
      expect(F.uferWegBei(t, st, 19) - F.uferWegBei(t, st, 18)).toBeCloseTo(F.uferWegBei(t, st, 17) - F.uferWegBei(t, st, 16), 12);
    }
  });
  it("AK-38.11: Wellen 14 / 19 / 24 px, nie mehr als 24; Deckkraft 0,35 / 0,40 / 0,45; gleich viele Wellen (T-38.11.6)", () => {
    expect([0, 0.5, 1].map((s) => U.wellenBild(s).halb)).toEqual([14, 19, 24]);
    expect([0, 0.5, 1].map((s) => U.wellenBild(s).deckkraft)).toEqual([0.35, 0.4, 0.45]);
    for (const s of [-1, 2, NaN, Infinity]) { expect(U.wellenBild(s).halb).toBeLessThanOrEqual(24); expect(U.wellenBild(s).halb).toBeGreaterThanOrEqual(14); }
    expect(U.wellenBild(NaN)).toEqual(U.wellenBild(0));
    expect(fui).toContain("for (let y = -60 + scroll; y < H + 60; y += 60) for (let l = 0; l < 3; l++)");
    expect(fui).toContain("c.moveTo(x - wb.halb, yy); c.quadraticCurveTo(x, yy - 6, x + wb.halb, yy)");
  });
  it("AK-38.11: Bugwelle bei Stufe 1 doppelt so lang wie bei 0, dazwischen stetig wachsend; Farbe über eine Variable (T-38.11.7)", () => {
    expect(U.wellenBild(1).bug / U.wellenBild(0).bug).toBeGreaterThanOrEqual(1.8);
    expect(U.wellenBild(1).bug / U.wellenBild(0).bug).toBeLessThanOrEqual(2.2);
    for (let s = 0; s < 1; s += 0.01) expect(U.wellenBild(s + 0.01).bug).toBeGreaterThanOrEqual(U.wellenBild(s).bug);
    const bw = fui.slice(fui.indexOf("function bugwelle("), fui.indexOf("  function zeichne()"));
    expect(bw).toContain("c.strokeStyle = farbe.card;");
    expect(bw).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it("AK-38.11: bildStufe liegt in [0, 1] und wechselt nur in den 2 s nach einer Grenze (T-38.11.8)", () => {
    for (const m of MUSTER) {
      const st = erwartet(m);
      for (let x = 0; x <= 90; x += 0.05) {
        const b = F.bildStufeBei(st, x);
        if (!(b >= 0 && b <= 1)) throw new Error(`${m} bei ${x}: ${b}`);
        const j = Math.min(4, Math.floor(x / 18));
        if ((x - 18 * j >= 2 || j === 0) && b !== st[j]) throw new Error(`${m} bei ${x}: ${b} statt ${st[j]}`);
      }
    }
  });
  it("AK-38.11: keine Zahl, kein Tacho: Stufe, Vorlauf und Tier nie als sichtbarer Text; nur data-tier und data-stufe (T-38.11.9)", () => {
    expect(fui).not.toMatch(/fillText\([^)]*(stufe|sicht|wahl|tempo)/i);
    expect(fui).not.toMatch(/(textContent|innerHTML)\s*=[^;]*(stufen|sicht|wahl)/);
    expect(fui).not.toMatch(/aria-label[^;]*stufe/i);
    expect(fui).toContain("root.dataset.tier = wahl;");
    expect(fui).toContain("root.dataset.stufe = String(f.stufen[f.stufen.length - 1]);");
  });
  it("AK-38.11: kein Ton (T-38.11.10)", () => {
    for (const s of [fsrc, fui]) expect(s).not.toMatch(/\bAudio\b|AudioContext|navigator\.vibrate/);
  });
  it("AK-38.11: keine neue Ansage im Fluss: die Aufrufe von sag(…) sind dieselben wie vorher, nur die Ansage beim Öffnen liest die Frage mit (T-38.11.11)", () => {
    const aufrufe = (fui.match(/sag\([^\n]*?(?:, false\)|\)\);|\);)/g) || []).map((x) => x.slice(0, 40));
    // vor Ticket 38 stand an erster Stelle sag(saetze.join(" "), false); alle Ansagen in der Fahrt sind gleich
    expect(aufrufe).toEqual([
      "sag(startAnsage(saetze, tiere.length, sc", "sag(\"Ich warte auf dich.\", false)", "sag((sicherung ? \"Der Fluss trägt mich j", "sag((sicherung ? \"Der Fluss trägt mich j",
      "sag(t + \" \" + korbSatz(gegessen), false)", "sag(fruehSatz(gegessen), false)", "sag(`Abschnitt 1 von ${f.abschnitte}`, f", "sag(ZUSAMMENSTOSS[stossNr++ % 3]);",
      "sag(satzNachAbschnitt(e.nr, e.von));", "sag(`Abschnitt ${e.nr + 1} von ${e.von}`",
    ]);
  });
});

// ==================== AK-38.12 Kein Druck ====================
describe("AK-38.12 Kein Druck", () => {
  it("AK-38.12: kein Lob fürs Tempo: Sätze der Flussfahrt ohne «schnell», «Tempo», «mutig», «Turbo», «Rekord», «flott», «langsam» ausser im Satz zum Tempo (T-38.12.1)", () => {
    const ohne = fui.replace(/export const TEMPO_FRAGE = "[^"]*";/, "").replace(/export const TEMPO_ANSTIEG = "[^"]*";/, "");
    const saetze = (ohne.match(/"[^"\n]* [^"\n]*"|`[^`\n]* [^`\n]*`/g) || []).filter((x) => /[A-ZÄÖÜ][a-zäöüß]+[ .!?,]/.test(x) && !/^["`]</.test(x));
    expect(saetze.length).toBeGreaterThan(15);
    for (const x of saetze) expect(x, x).not.toMatch(/schnell|Tempo|mutig|Turbo|Rekord|flott|langsam/i);
    expect(U.tempoSatz(3, true)).not.toMatch(/mutig|super|toll|bravo|Rekord/i);
  });
  it("AK-38.12: Sätze unterwegs und am Ende hängen nicht vom Tier ab (T-38.12.2)", () => {
    expect([U.satzNachAbschnitt.length, U.korbSatz.length, U.fruehSatz.length, U.zaehlAntwort.length]).toEqual([2, 1, 1, 2]);
    expect(U.satzNachAbschnitt(2, 5)).toBe("Schon 2 geschafft!");
    expect(U.korbSatz(3)).toBe("Aus dem Korb habe ich 3 Fische gegessen. Danke!");
    expect(U.fruehSatz(0)).toBe("Danke fürs Mitfahren! Aus dem Korb habe ich nichts gegessen.");
    expect(U.zaehlAntwort(9, true)).toBe("Genau, 9 Fische! In Fünferreihen kann man gut zählen.");
  });
  it("AK-38.12: je Reihe gleiche Chance auf einen Fisch (45 %), höchstens 20, alle Fische gleich, Zählfrage ohne Tier (T-38.12.3)", () => {
    for (const t of TIERE) {
      let reihen = 0, mitFisch = 0;
      for (const s of SEEDS.slice(0, 1000)) {
        const p = F.fahrplan(s, 2, t, true); // 2 Abschnitte: der Deckel von 20 greift nie
        reihen += p.reihen.length; mitFisch += p.reihen.filter((r) => r.fisch !== null).length;
        const voll = F.fahrplan(s, 5, t, true).reihen;
        for (const r of voll) if (Object.keys(r).sort().join() !== "art,fisch,gesperrt,prio,ruhig,t") throw new Error("Reihe mit anderen Feldern");
        if (voll.filter((r) => r.fisch !== null).length > 20) throw new Error(`${s} ${t}: mehr als 20 Fische`);
      }
      expect(mitFisch / reihen).toBeGreaterThan(0.42); expect(mitFisch / reihen).toBeLessThan(0.48);
    }
    expect(fsrc).toContain("if (fische < MAX_FISCHE && r() < 0.45)");
    expect(F.zaehlFrage.length).toBe(2);
  });
  it("AK-38.12: keine Anzeige von Zusammenstössen; onEnde meldet nur entdeckt und frueh (T-38.12.4)", () => {
    expect(fui).not.toMatch(/getroffen\.length|stoesseIm/);
    expect(fui).toContain("o.onEnde({ entdeckt: f.entdeckt, frueh });");
  });
  it("AK-38.12: kein Verlieren: Rempler-Fahrt endet bei jedem Tier mit Ziel oder Sicherung, nie vorher (T-38.12.5)", () => {
    for (const t of TIERE) for (const st of [false, true]) for (const s of SEEDS.slice(0, 50)) {
      const f = F.neueFahrt(s, 5, t, st)!;
      const ev = fahre(f, 1 / 60, rempler);
      expect(f.ende === "ziel" || f.ende === "sicherung").toBe(true);
      expect(ev.filter((e) => e.art === "ziel")).toHaveLength(1);
    }
  });
  it("AK-38.12: keine Belohnung, kein Freischalten: Tiere hängen nur von der Grenze ab; keine Zahl je Tier gespeichert oder gezeigt (T-38.12.6)", () => {
    expect(U.erlaubteTiere.length).toBe(1);
    expect(Object.keys(Store.emptyFluss()).sort()).toEqual(["entdeckt", "fahrten", "frueh", "gegessen", "gezaehlt", "gezaehltRichtig", "kindTempo", "offen", "tempo"]);
    const eltern = O.flussElternTeil({ fahrten: 3, frueh: 0, gezaehlt: 1, gezaehltRichtig: 1, tempo: "" });
    expect(eltern).not.toMatch(/Schildkröte:|Otter:|Fisch:|\d+ ?×/);
    expect(lies("src/start.ts")).not.toMatch(/kindTempo|Schildkröte/);
  });
  it("AK-38.12: Ersatz für T-13.9.2: ohne Zusammenstoss Dichte 1; einziges Feld, das das Tempo hebt, ist «stufen», höchstens 1 (T-38.12.7)", () => {
    for (const t of TIERE) {
      const f = F.neueFahrt(SEEDS[24], 5, t, true)!;
      fahre(f, 0.05, loeser);
      expect(f.dichte).toBe(1);
      expect(Math.max(...f.stufen)).toBe(1);
    }
  });
});

// ==================== AK-38.13 Elternseite ====================
describe("AK-38.13 Elternseite", () => {
  const teil = (tempo: Tempo | "") => O.flussElternTeil({ fahrten: 4, frueh: 1, gezaehlt: 3, gezaehltRichtig: 2, tempo });
  it("AK-38.13: «Höchstes Tempo» mit drei Pillen mit Bild und Wort (T-38.13.1)", () => {
    const h = teil("");
    expect(h).toContain('id="fluss-tempo-titel">Höchstes Tempo</b>');
    const seg = h.slice(h.indexOf('<div class="seg'), h.indexOf('<p class="small'));
    const pillen = seg.split("<button ").slice(1);
    expect(pillen).toHaveLength(3);
    pillen.forEach((p, i) => {
      expect(p).toContain('class="pill tempopille');
      expect(p).toContain('data-act="tempo"');
      expect(p).toContain(`data-v="${TIERE[i]}"`);
      expect(p).toMatch(/aria-pressed="(true|false)"/);
      expect(p).toContain('<svg class="tempopille-bild"');
      expect(p).toContain(`<span>${["Schildkröte", "Otter", "Fisch"][i]}</span>`);
    });
  });
  it("AK-38.13: Hinweis wörtlich (UX-Nachtrag vor dem Bau, mit dem Satz zu «Bewegung reduzieren») (T-38.13.2)", () => {
    expect(teil("")).toContain("Dein Kind wählt vor jeder Fahrt ein Tier: Schildkröte (ruhig), Otter (mittel) oder Fisch (flott). Hier legst du fest, wie schnell es höchstens wählen kann. Unterwegs wird der Fluss je Abschnitt etwas schneller, höchstens eine Stufe. Nach Zusammenstössen wird er wieder ruhiger. Ist am Gerät «Bewegung reduzieren» eingeschaltet, bleibt das Tempo die ganze Fahrt gleich.");
  });
  it("AK-38.13: alte Werte: gemütlich = Schildkröte, normal = Otter, flott und leer = Fisch; genau eine Pille gewählt (T-38.13.3)", () => {
    for (const [tempo, tier] of [["gemuetlich", "gemuetlich"], ["normal", "normal"], ["flott", "flott"], ["", "flott"]] as const) {
      const h = teil(tempo);
      expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
      expect(h.match(/class="pill tempopille on"/g)).toHaveLength(1);
      expect(h).toContain(`<button class="pill tempopille on" data-act="tempo" data-v="${tier}" aria-pressed="true">`);
    }
  });
  it("AK-38.13: Vorlesen: Gruppe mit aria-labelledby auf die Überschrift und aria-describedby auf den Hinweis (T-38.13.4)", () => {
    const h = teil("normal");
    expect(h).toContain('role="group" aria-labelledby="fluss-tempo-titel" aria-describedby="fluss-tempo-hinweis"');
    expect(h.match(/id="fluss-tempo-titel"/g)).toHaveLength(1);
    expect(h.match(/id="fluss-tempo-hinweis"/g)).toHaveLength(1);
  });
  it("AK-38.13: keine festen Stile; der alte Teil in ui.ts ist weg (T-38.13.5)", () => {
    expect(teil("")).not.toContain("style=");
    expect(osrc).not.toContain("style=");
    expect(ui).not.toMatch(/function flussElternHtml|const tempo = \(\)|tempo\(\)|tempoWirksam/);
    expect(ui).not.toContain("gemütlich");
    expect(ui).not.toContain("<b>Tempo</b>");
    // (eine andere Pillen-Reihe in ui.ts, die Wahl des Papierblatts, hat noch einen festen Stil; sie gehört nicht zur Flussfahrt)
    expect(ui).not.toContain('style="flex:0 0 auto;padding:0 18px" data-act="tempo"');
    expect(ssrc).not.toContain("tempoWirksam");
  });
  it("AK-38.13: Kennzahlen mit gleichem Wortlaut wie vorher (T-38.13.6)", () => {
    expect(teil("")).toContain('<div class="stat"><b>4</b>Fahrten (davon 1 früher beendet)</div><div class="stat"><b>2 von 3 richtig</b>Fische gezählt</div>');
    expect(O.flussElternTeil({ fahrten: 0, frueh: 0, gezaehlt: 0, gezaehltRichtig: 0, tempo: "" })).toContain('<div class="stat"><b>0</b>Fahrten</div><div class="stat"><b>0</b>Fische gezählt</div>');
  });
  it("AK-38.13: Klick auf eine Pille ändert nur fluss.tempo und speichert; die Wahl des Kindes bleibt (T-38.13.7)", () => {
    expect(ui).toContain('case "tempo": if (Store.TEMPI.includes(d.v)) { S.fluss = { ...S.fluss, tempo: d.v }; save(); } break;');
    // die Wahl des Kindes bleibt, auch über der neuen Grenze; die Vorwahl richtet sich nach der Grenze
    const f = { ...Store.emptyFluss(), kindTempo: "flott" as Tempo, tempo: "gemuetlich" as Tempo };
    expect(f.kindTempo).toBe("flott");
    expect(Store.tierVorwahl(f.kindTempo, Store.hoechstTier(f.tempo), false)).toBe("gemuetlich");
  });
  it("AK-38.13: Pille mit Bild als Klasse mit Tokens, Bild 30 px über Token; keine neue Natel-Regel ausserhalb des Natel-Blocks (T-38.13.8)", () => {
    expect(css).toContain(".pill.tempopille{flex:0 0 auto;display:inline-flex;align-items:center;gap:var(--abstand-s);padding:0 var(--abstand-l)}");
    expect(css).toContain(".tempopille-bild{width:var(--tempo-pille-bild);height:var(--tempo-pille-bild);flex:0 0 auto}");
    expect(css).toContain("--tempo-pille-bild:30px");
    expect(css.split("@media (max-width:600px)").length - 1).toBe(1);
  });
  it("AK-38.13: otterElternHtml bekommt den Teil aus flussElternTeil; Kopf, Absatz und Muschelsuche unverändert (T-38.13.9)", () => {
    expect(ui).toContain("flussTeil: Otter.flussElternTeil(S.fluss)");
    const h = O.otterElternHtml({ futter: 7, flussGegessen: 12, muschel: { spiele: 3, frueh: 1, gegessen: 5 }, flussTeil: teil("") });
    expect(h).toContain("<h3>Otter-Spiele</h3>");
    expect(h).toContain(O.ELTERN_ABSATZ);
    expect(h.indexOf("Höchstes Tempo")).toBeLessThan(h.indexOf("<h4>Muschelsuche</h4>"));
    expect(h).toContain('<p class="otter-zeile">3 Suchen (davon 1 früher beendet)</p>');
  });
});

// ==================== AK-38.14 Speicher und Migration ====================
const mem = (init: Record<string, string> = {}): Store.StorageLike & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
};
/** Probe P4: auf dem Stand b1f3600 (Muschelsuche, vor der ersten Änderung von Ticket 38) mit save() erzeugt, ohne «kindTempo». */
const P4 = '{"adaptive":false,"fish":42,"stats":{"solved":{"M":31,"R":17,"H":5,"K":4,"U":3,"Z":2},"errors":{"zehner":6,"knapp":2,"dreher":1,"andere":3},"hints":9},"baseUrl":"https://goerks.github.io/zahlenotter/","M":{"station":"2b","geschafft":["1a","1b","2a"],"results":[{"day":20440,"stars":3,"errs":{},"revealed":false,"station":"2b"},{"day":20441,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"2b"}]},"R":{"station":"1c","geschafft":["1a"],"results":[{"day":20440,"stars":3,"errs":{},"revealed":false,"station":"1c"},{"day":20441,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1c"}]},"H":{"station":"1b","geschafft":["1a"],"results":[{"day":20440,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20441,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"K":{"station":"1b","geschafft":["1a"],"results":[{"day":20440,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20441,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"U":{"station":"1b","geschafft":["1a"],"results":[{"day":20440,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20441,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"Z":{"station":"2b","geschafft":["2a"],"results":[{"day":20440,"stars":3,"errs":{},"revealed":false,"station":"2b"},{"day":20441,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"2b"}]},"version":3,"futter":7,"fluss":{"fahrten":3,"frueh":1,"gegessen":12,"entdeckt":30,"gezaehlt":2,"gezaehltRichtig":1,"offen":"M","tempo":"normal"},"muschel":{"spiele":2,"frueh":1,"gegessen":3},"hinweise":{"korb":true,"ersteFahrt":true,"spiele":5}}';
/** Probe P3: echter v3-Stand von main 3e65f3e (aus T-39.9.1), ohne «muschel» und ohne «kindTempo». */
const P3 = '{"adaptive":false,"fish":42,"stats":{"solved":{"M":31,"R":17,"H":5,"K":4,"U":3,"Z":2},"errors":{"zehner":6,"knapp":2,"dreher":1,"andere":3},"hints":9},"baseUrl":"https://goerks.github.io/zahlenotter/","M":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"R":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"H":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"K":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"U":{"station":"1b","geschafft":["1a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"1b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"1b"}]},"Z":{"station":"2b","geschafft":["2a"],"results":[{"day":20430,"stars":3,"errs":{},"revealed":false,"station":"2b"},{"day":20431,"stars":2,"errs":{"zehner":1},"revealed":false,"station":"2b"}]},"version":3,"futter":7,"fluss":{"fahrten":3,"frueh":1,"gegessen":12,"entdeckt":30,"gezaehlt":2,"gezaehltRichtig":1,"offen":"M","tempo":"flott"},"hinweise":{"korb":true,"ersteFahrt":true,"spiele":5}}';
const V2 = JSON.stringify({ version: 2, adaptive: false, fish: 42, baseUrl: "", stats: { solved: { M: 3 }, errors: {}, hints: 1 }, M: { station: "2b", geschafft: ["1a"], results: [] } });
const V1 = JSON.stringify({ levels: { M: 2, R: 1 }, adaptive: true, hist: { M: [3, 2], R: [] }, fish: 12 });

describe("AK-38.14 Speicher und Migration", () => {
  it("AK-38.14: P4 lädt ohne Verlust, «kindTempo» leer, Version 3 (T-38.14.1)", () => {
    const roh = JSON.parse(P4);
    const s = Store.load(mem({ [Store.KEY_V3]: P4 }));
    for (const k of Object.keys(roh)) if (k !== "fluss") expect(s[k as keyof Store.State], k).toEqual(k === "stats" ? { ...roh.stats, solved: { ...roh.stats.solved, S: 0 }, errors: { ...roh.stats.errors, doppelt: 0 } } /* Ticket 36: S und «doppelt» leer ergänzt */ : roh[k]);
    expect(s.fluss).toEqual({ ...roh.fluss, kindTempo: "" });
    expect([s.version, s.futter, s.fluss.offen, s.fluss.tempo]).toEqual([3, 7, "M", "normal"]);
    expect(s.muschel).toEqual({ spiele: 2, frueh: 1, gegessen: 3 });
    expect(Store.KEY_V3).toBe("zahlenotter.v3");
  });
  it("AK-38.14: das Tempo der Eltern wird nie umgeschrieben, auch nicht nach Laden und Speichern (T-38.14.2)", () => {
    for (const tempo of ["", "gemuetlich", "normal", "flott"]) {
      const roh = JSON.stringify({ ...JSON.parse(P4), fluss: { ...JSON.parse(P4).fluss, tempo } });
      const m = mem({ [Store.KEY_V3]: roh });
      expect(Store.load(m).fluss.tempo).toBe(tempo);
      Store.save(Store.load(m), m);
      expect(JSON.parse(m.data[Store.KEY_V3]).fluss.tempo).toBe(tempo);
    }
  });
  it("AK-38.14: P3 lädt wie in T-39.9.1, dazu «kindTempo» leer (T-38.14.3)", () => {
    const roh = JSON.parse(P3);
    const s = Store.load(mem({ [Store.KEY_V3]: P3 }));
    for (const k of Object.keys(roh)) expect(s[k as keyof Store.State], k).toEqual(k === "fluss" ? { ...roh.fluss, kindTempo: "" } : k === "stats" ? { ...roh.stats, solved: { ...roh.stats.solved, S: 0 }, errors: { ...roh.stats.errors, doppelt: 0 } } /* Ticket 36: S und «doppelt» leer ergänzt */ : roh[k]);
    expect(s.muschel).toEqual(Store.emptyMuschel());
  });
  it("AK-38.14: v2, v1 und leerer Speicher: Tempo und Wahl leer, «muschel» leer (T-38.14.4)", () => {
    for (const m of [mem({ [Store.KEY_V2]: V2 }), mem({ [Store.KEY_V1]: V1 }), mem()]) {
      const s = Store.load(m);
      expect([s.version, s.fluss.tempo, s.fluss.kindTempo]).toEqual([3, "", ""]);
      expect(s.muschel).toEqual(Store.emptyMuschel());
    }
    expect(Store.load(mem({ [Store.KEY_V2]: V2 })).fish).toBe(42);
    expect(Store.load(mem({ [Store.KEY_V1]: V1 })).fish).toBe(12);
  });
  it("AK-38.14: kaputte Werte für «kindTempo» ergeben leer, der Rest bleibt (T-38.14.5)", () => {
    const soll = Store.validateV3(JSON.parse(P4))!;
    for (const k of [undefined, null, 5, true, [], {}, "schnell", "Fisch", "FLOTT", " flott"]) {
      const s = Store.validateV3({ ...JSON.parse(P4), fluss: { ...JSON.parse(P4).fluss, kindTempo: k } })!;
      expect(s.fluss.kindTempo, String(k)).toBe("");
      expect(s).toEqual(soll);
    }
  });
  it("AK-38.14: gültige Werte bleiben (T-38.14.6)", () => {
    for (const k of ["", "gemuetlich", "normal", "flott"]) expect(Store.validateV3({ ...JSON.parse(P4), fluss: { ...JSON.parse(P4).fluss, kindTempo: k } })!.fluss.kindTempo).toBe(k);
  });
  it("AK-38.14: kaputtes «fluss» ergibt den leeren Block mit leerer Wahl; kaputtes Tempo neben gültiger Wahl (T-38.14.7)", () => {
    for (const fl of [null, "Text", 5, []]) {
      const s = Store.validateV3({ ...JSON.parse(P4), fluss: fl })!;
      expect(s.fluss).toEqual(Store.emptyFluss());
      expect(s.futter).toBe(7);
    }
    const s = Store.validateV3({ ...JSON.parse(P4), fluss: { ...JSON.parse(P4).fluss, tempo: "rasant", kindTempo: "normal" } })!;
    expect([s.fluss.tempo, s.fluss.kindTempo]).toEqual(["", "normal"]);
  });
  it("AK-38.14: Rundlauf: speichern, laden, speichern gleich; zustandAus(S).fluss mit genau neun Schlüsseln (T-38.14.8)", () => {
    const m = mem({ [Store.KEY_V3]: P4 });
    let st = Store.load(m); st = { ...st, fluss: Store.fahrtBeginnt(st.fluss, "flott") };
    Store.save(st, m); const a = m.data[Store.KEY_V3];
    Store.save(Store.load(m), m);
    expect(m.data[Store.KEY_V3]).toBe(a);
    const S = { adaptive: st.adaptive, fish: st.fish, futter: st.futter, stats: st.stats, baseUrl: st.baseUrl, game: { M: st.M, R: st.R, H: st.H, K: st.K, U: st.U, Z: st.Z, S: st.S /* Ticket 36 */ }, fluss: st.fluss, muschel: st.muschel, hinweise: st.hinweise };
    expect(Object.keys(Store.zustandAus(S).fluss).sort()).toEqual(["entdeckt", "fahrten", "frueh", "gegessen", "gezaehlt", "gezaehltRichtig", "kindTempo", "offen", "tempo"]);
  });
  it("AK-38.14: alte Schlüssel bleiben Byte für Byte gleich, kein neuer Schlüssel (T-38.14.9)", () => {
    const m = mem({ [Store.KEY_V2]: V2, [Store.KEY_V1]: V1 });
    const vorher = { ...m.data };
    let st = Store.load(m); st = { ...st, fluss: Store.fahrtBeginnt(st.fluss, "normal") }; Store.save(st, m);
    expect(m.data[Store.KEY_V2]).toBe(vorher[Store.KEY_V2]);
    expect(m.data[Store.KEY_V1]).toBe(vorher[Store.KEY_V1]);
    expect(Object.keys(m.data).sort()).toEqual([Store.KEY_V1, Store.KEY_V2, Store.KEY_V3].sort());
  });
  it("AK-38.14: Speicher fehlt oder wirft: keine Ausnahme, Vorwahl Otter, eine Fahrt mit dem Fisch läuft bis ans Ziel (T-38.14.10)", () => {
    const bose: Store.StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("voll"); } };
    for (const sp of [bose, null]) {
      const st = Store.fischeVerdienen(Store.load(sp), 5);
      expect(Store.tierVorwahl(st.fluss.kindTempo, Store.hoechstTier(st.fluss.tempo), false)).toBe("normal");
      const fl = Store.fahrtBeginnt(st.fluss, "flott");
      expect(fl.kindTempo).toBe("flott");
      expect(Store.save({ ...st, fluss: fl }, sp)).toBe(false);
      const f = F.neueFahrt("ABCDE", st.futter, "flott", true)!;
      fahre(f, 0.05, loeser);
      expect(f.ende).toBe("ziel");
    }
  });
  it("AK-38.14: defektes v3 fällt auf den migrierten v2-Stand zurück, mit leerer Wahl (T-38.14.11)", () => {
    for (const bad of ["{kaputt", JSON.stringify({ ...JSON.parse(P4), version: 4 }), "[1,2]", "7", "null"]) {
      const s = Store.load(mem({ [Store.KEY_V3]: bad, [Store.KEY_V2]: V2 }));
      expect([s.version, s.fish, s.futter, s.fluss.kindTempo]).toEqual([3, 42, 42, ""]);
    }
  });
  it("AK-38.14: Zurücksetzen: Tempo der Eltern bleibt, Wahl des Kindes leer, sonst wie T-13.4.5 (T-38.14.12)", () => {
    for (const tempo of ["", "gemuetlich", "normal", "flott"] as const) {
      const st = Store.validateV3({ ...JSON.parse(P4), fluss: { ...JSON.parse(P4).fluss, tempo, kindTempo: "flott" } })!;
      const r = Store.zuruecksetzen(st);
      expect(r.fluss).toEqual({ ...Store.emptyFluss(), tempo, kindTempo: "" });
      expect([r.fish, r.futter, r.muschel.spiele, r.adaptive, r.baseUrl]).toEqual([0, 0, 0, st.adaptive, st.baseUrl]);
    }
  });
  it("AK-38.14: Rückschritt (bekannte Grenze): ein Stand mit «kindTempo» hat alle alten Felder in alter Form; nur «kindTempo» fiele weg (T-38.14.13)", () => {
    // Die Bereinigung des Stands vor Ticket 38 ist hier nicht ladbar; geprüft wird, was sie liest. In der Sitzung wurde der Stand
    // zusätzlich mit storage.ts von b1f3600 geladen (Korb, Fische, Fortschritt und Tempo gleich, «kindTempo» weg).
    const m = mem({ [Store.KEY_V3]: P4 });
    let st = Store.load(m); st = { ...st, fluss: Store.fahrtBeginnt(st.fluss, "flott") }; Store.save(st, m);
    const raw = JSON.parse(m.data[Store.KEY_V3]);
    const { kindTempo, ...altFluss } = raw.fluss;
    expect(kindTempo).toBe("flott");
    expect(altFluss).toEqual({ ...JSON.parse(P4).fluss, fahrten: 4, offen: "" });
  });
  it("AK-38.14: aus P4: Startdaten wie vorher; Grenze Otter: Vorwahl Otter; nach «Los» mit dem Otter steht die Wahl im Speicher (T-38.14.14)", () => {
    const m = mem({ [Store.KEY_V3]: P4 });
    const st = Store.load(m);
    expect([st.futter, st.fluss.offen]).toEqual([7, "M"]);
    expect(U.erlaubteTiere(Store.hoechstTier(st.fluss.tempo))).toEqual(["gemuetlich", "normal"]);
    expect(Store.tierVorwahl(st.fluss.kindTempo, Store.hoechstTier(st.fluss.tempo), false)).toBe("normal");
    Store.save({ ...st, fluss: Store.fahrtBeginnt(st.fluss, "normal") }, m);
    const l = Store.load(m);
    expect([l.fluss.kindTempo, l.fluss.fahrten, l.fluss.offen]).toEqual(["normal", 4, ""]);
  });
});

// ==================== AK-38.15 Datenschutz ====================
describe("AK-38.15 Datenschutz", () => {
  it("AK-38.15: nach drei Fahrten unterscheidet sich der Speicher nur in Zählern, Korb und «kindTempo» (T-38.15.1)", () => {
    const m = mem({ [Store.KEY_V3]: JSON.stringify({ ...JSON.parse(P4), futter: 20 }) });
    let st = Store.load(m); Store.save(st, m);
    const vorher = JSON.parse(m.data[Store.KEY_V3]);
    for (const [t, fahrer, frueh] of [["gemuetlich", loeser, false], ["normal", rempler, false], ["flott", loeser, true]] as const) {
      st = { ...st, fluss: Store.fahrtBeginnt(st.fluss, t) };
      const f = F.neueFahrt("K7P2Q", st.futter, t, true)!;
      fahre(f, 0.05, (g) => { fahrer(g); if (frueh && g.abschnitt === 1) F.beenden(g); });
      for (let k = 0; k < f.abschnitt; k++) st = Store.abschnittGegessen(st);
      st = { ...st, fluss: Store.fahrtEnde(st.fluss, f.entdeckt, f.ende === "frueh") };
      Store.save(st, m);
    }
    const nachher = JSON.parse(m.data[Store.KEY_V3]);
    const geaendert = Object.keys(nachher).filter((k) => JSON.stringify(nachher[k]) !== JSON.stringify(vorher[k]));
    expect(geaendert.sort()).toEqual(["fluss", "futter"]);
    const fg = Object.keys(nachher.fluss).filter((k) => nachher.fluss[k] !== vorher.fluss[k]);
    expect(fg.every((k) => ["fahrten", "frueh", "gegessen", "entdeckt", "offen", "kindTempo"].includes(k))).toBe(true);
    expect(nachher.fluss.kindTempo).toBe("flott");
  });
  it("AK-38.15: im Speicher keine Stufen, Zusammenstösse, Seeds, Zeiten oder Daten (T-38.15.2)", () => {
    const m = mem();
    let st = Store.fischeVerdienen(Store.emptyState(), 9);
    st = { ...st, fluss: Store.fahrtBeginnt(st.fluss, "flott") };
    const f = F.neueFahrt("K7P2Q", 5, "flott", true)!;
    fahre(f, 0.05, rempler);
    st = { ...st, fluss: Store.fahrtEnde(st.fluss, f.entdeckt, false) };
    Store.save(st, m);
    const raw = m.data[Store.KEY_V3];
    expect(raw).not.toMatch(/stufen|stufe|stoss|getroffen|seed|K7P2Q|zeit|dauer|datum|date/i);
    for (const [k, v] of Object.entries(JSON.parse(raw).fluss)) {
      if (k === "offen") expect(["", "M", "R", "H", "K", "U", "Z"]).toContain(v);
      else if (k === "tempo" || k === "kindTempo") expect(["", "gemuetlich", "normal", "flott"]).toContain(v);
      else expect(typeof v).toBe("number");
    }
  });
  it("AK-38.15: «kindTempo» ist nach jeder Fahrt einer von vier Werten (T-38.15.3)", () => {
    let fl = Store.emptyFluss();
    for (const w of ["", "flott", "", "turbo", "gemuetlich", "normal"]) { fl = Store.fahrtBeginnt(fl, w as Tempo); expect(["", "gemuetlich", "normal", "flott"]).toContain(fl.kindTempo); }
  });
  it("AK-38.15: kein Netzwerk, keine weiteren Speicher; fluss.ts ohne DOM und ohne localStorage (T-38.15.4)", () => {
    for (const s of [fsrc, fui, osrc]) expect(s).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/|sessionStorage|document\.cookie|indexedDB/);
    expect(fsrc).not.toMatch(/document|window|HTMLElement|localStorage/);
  });
  it("AK-38.15: keine neue Abhängigkeit, Pipeline unverändert (T-38.15.5)", () => {
    const pkg = JSON.parse(lies("package.json"));
    expect(pkg.dependencies ?? {}).toEqual({});
    expect(Object.keys(pkg.devDependencies).sort()).toEqual(["@types/node", "typescript", "vite", "vitest"]);
    const wf = lies(".github/workflows/pages.yml");
    expect(wf).not.toMatch(/38|tempo/i);
  });
  it("AK-38.15: die Rückrufe geben weder Stufen noch Zusammenstösse nach aussen (T-38.15.6)", () => {
    const opt = fui.slice(fui.indexOf("export interface FlussOptionen"), fui.indexOf("export type Zustand"));
    expect(opt).not.toMatch(/stufe|stoss|getroffen/i);
    expect(opt).toContain("onEnde: (e: { entdeckt: number; frueh: boolean }) => void;");
    expect(opt).toContain('onStart: (wahl: Tempo | "") => void;');
  });
});

// ==================== AK-38.16 Tastatur und Vorlesen ====================
describe("AK-38.16 Tastatur und Vorlesen", () => {
  it("AK-38.16: Namen «Schildkröte, Taste 1», «Otter, Taste 2», «Fisch, Taste 3» (T-38.16.1)", () => {
    const n = (tiere: Tempo[]) => (U.tierWahlHtml(tiere, "normal").match(/aria-label="[^"]*, Taste \d"/g) || []).map((x) => x.slice(12, -1));
    expect(n(TIERE)).toEqual(["Schildkröte, Taste 1", "Otter, Taste 2", "Fisch, Taste 3"]);
    expect(n(["gemuetlich", "normal"])).toEqual(["Schildkröte, Taste 1", "Otter, Taste 2"]);
  });
  it("AK-38.16: Gruppe «Wie schnell schwimmen wir?», jeder Knopf mit aria-pressed (T-38.16.2)", () => {
    const h = U.tierWahlHtml(TIERE, "flott");
    expect(h).toContain('role="group" aria-label="Wie schnell schwimmen wir?"');
    expect(h.match(/aria-pressed="(true|false)"/g)).toHaveLength(3);
  });
  it("AK-38.16: Tasten 1 bis 3 wählen im Zustand «bereit», nur vorhandene Tiere, ohne Wiederholung (T-38.16.3)", () => {
    expect(fui).toContain('} else if (zustand === "bereit" && /^[1-3]$/.test(e.key)) {');
    expect(fui).toContain("if (!e.repeat) waehle(tiere[Number(e.key) - 1]);");
    // waehle tut nichts bei weniger als zwei Tieren oder einem Tier ausserhalb der Grenze
    expect(fui).toContain('if (zustand !== "bereit" || tiere.length < 2 || !tiere.includes(t) || t === wahl) return;');
  });
  it("AK-38.16: Pfeil links langsamer, rechts schneller, ohne Scrollen; am Ende bleibt die Wahl (T-38.16.4)", () => {
    expect(fui).toContain('} else if (zustand === "bereit" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {');
    expect(fui).toContain('if (!e.repeat) waehle(tiere[Math.max(0, Math.min(tiere.length - 1, tiere.indexOf(wahl) + (e.key === "ArrowLeft" ? -1 : 1)))]);');
  });
  it("AK-38.16: keine Taste startet ausser Enter oder Leertaste auf «Los»; Esc im Startfenster ohne Wirkung; 1 bis 3 in der Fahrt ohne Wirkung (T-38.16.5)", () => {
    const key = fui.slice(fui.indexOf("const onKey = "), fui.indexOf("const onKeyUp"));
    expect(key).not.toMatch(/los\(\)|"Enter"/);
    const bereit = key.slice(key.indexOf('zustand === "bereit"'));
    expect(bereit).not.toContain("Escape");
    const faehrt = key.slice(key.indexOf('if (zustand === "faehrt")'), key.indexOf('} else if (zustand === "pause")'));
    expect(faehrt).not.toMatch(/\[1-3\]|waehle/);
  });
  it("AK-38.16: Fokus beim Öffnen auf «Los»; eine Wahl verschiebt den Fokus nicht (T-38.16.6)", () => {
    expect(fui).toContain("'[data-fl=\"los\"]', true);");
    const w = fui.slice(fui.indexOf("function waehle("), fui.indexOf("  function zeigePause"));
    expect(w.length).toBeGreaterThan(100);
    expect(w).not.toContain("focus(");
    expect(fui).toContain("focus({ preventScroll: true })");
  });
  it("AK-38.16: Ansage beim Öffnen mit den bisherigen Sätzen und der Frage (T-38.16.7)", () => {
    expect(fui).toContain("sag(startAnsage(saetze, tiere.length, schneller), false);");
    expect(U.startAnsage(U.startSaetze(5, false), 3, true)).toBe("Tippe links oder rechts. Dann schwimme ich zur Seite. Ich suche Fische im Fluss. Zu Hause zählen wir sie. Wie schnell schwimmen wir? Unterwegs wird der Fluss etwas schneller.");
  });
});

// ==================== AK-38.17 Testmodus #fluss ====================
describe("AK-38.17 Testmodus #fluss", () => {
  const t = ui.slice(ui.indexOf("function flussTestStarten"), ui.indexOf("function flussTestOeffnen"));
  it("AK-38.17: alle drei Tiere: hoechst fest «flott» (T-38.17.1)", () => {
    expect(t).toContain('hoechst: "flott"');
    expect(t).not.toContain("S.fluss.tempo");
  });
  it("AK-38.17: nichts wird gebucht oder gespeichert, die Wahl lebt nur in S.testTempo (T-38.17.2)", () => {
    expect(t).not.toMatch(/save\(|Store\.|S\.futter\s*=|S\.fluss\s*=|S\.hinweise/);
    expect(t).toContain("onStart: (t) => { S.testTempo = t; }");
    expect(t).toContain("futter: 5");
    expect(t).toContain("onEnde: () => {}, onGezaehlt: () => {}");
  });
  it("AK-38.17: «Nochmals fahren (Test)» baut die Fahrt neu, vorgewählt ist die letzte Wahl im Test (T-38.17.3)", () => {
    expect((ui.match(/Nochmals fahren \(Test\)/g) || []).length).toBe(1);
    expect(t).toContain('test: { wiederText: "Nochmals fahren (Test)", onWieder: neu }');
    expect(t).toContain('vorwahl: S.testTempo || tierVorwahl("", "flott")');
  });
  it("AK-38.17: Zeile «Testfahrt: nichts wird gespeichert» oben; die alte Tempo-Reihe ist weg (T-38.17.4)", () => {
    const h = U.startFensterHtml({ plitsch: '<svg class="otter"></svg>', saetze: ["A."], tiere: TIERE, gewaehlt: "normal", schneller: true, test: true });
    expect(h.startsWith('<span class="badge-test">Testfahrt: nichts wird gespeichert</span><svg class="otter">')).toBe(true);
    for (const s of [fui, ui]) expect(s).not.toMatch(/Tempo \(nur Test\)|data-fl="tempo"|onTempo/);
  });
  it("AK-38.17: #fluss auf jedem Host, kein Testknopf auf der Startseite (T-38.17.5)", () => {
    expect(ui).toContain('if (h === "fluss" && flussTestOeffnen())');
    expect(lies("src/start.ts")).not.toMatch(/flussTest|Test/);
  });
  it("AK-38.17: erste Vorwahl im Testmodus Otter (bei weniger Bewegung Schildkröte); die Wahl des Kindes wird weder gelesen noch geschrieben (T-38.17.6)", () => {
    expect(ui).toContain('flussTest: false, testTempo: "",');
    expect(t).not.toContain("kindTempo");
    expect(Store.tierVorwahl("", "flott", false)).toBe("normal");
    expect(Store.tierVorwahl("", "flott", true)).toBe("gemuetlich");
  });
});

// ==================== AK-38.18 Bestehendes bleibt ====================
describe("AK-38.18 Bestehendes bleibt", () => {
  it("AK-38.18: Standardwerte = bisheriges Verhalten: ohne Angaben Otter ohne Anstieg (T-38.18.4)", () => {
    for (const s of SEEDS.slice(0, 50)) {
      expect(F.fahrplan(s, 5)).toEqual(F.fahrplan(s, 5, "normal", false));
      expect(F.neueFahrt(s, 3)).toEqual(F.neueFahrt(s, 3, "normal", false));
    }
  });
  it("AK-38.18: Korb, Preis, Wahlkasten unverändert (T-38.18.5)", () => {
    expect(O.OTTER_SPIELE.map((s) => [s.id, s.hoechstens])).toEqual([["fluss", 5], ["muschel", 2]]);
    expect(O.ELTERN_ABSATZ).toBe("Nach jeder fertigen Einheit von 5 Aufgaben wählt dein Kind ein Otter-Spiel: die Flussfahrt (höchstens 2 Minuten) oder die Muschelsuche (2 Runden, ohne Zeitgrenze). Plitsch isst dabei Fische aus dem Futterkorb, 1 je Abschnitt oder Runde. Die gesammelten Fische und Geschenke bleiben.");
    const k = O.wahlKastenHtml({ futter: 3, zustand: "fragt", plitsch: "", korbBild: "" });
    expect(k).toContain("Muschelsuche, Plitsch isst bis 2 Fische");
    expect(k).not.toMatch(/Schildkröte|tempotier/);
  });
  it("AK-38.18: Muschelsuche unberührt: muschel.ts und muschel-ui.ts ohne Bezug auf das Tempo (T-38.18.6)", () => {
    for (const f of ["src/muschel.ts", "src/muschel-ui.ts"]) expect(lies(f)).not.toMatch(/tempo|kindTempo|Ticket 38/i);
  });
  it("AK-38.18: Zählfrage unverändert (T-38.18.7)", () => {
    expect(F.zaehlFrage("ABCDE", 9)).toEqual(F.zaehlFrage("ABCDE", 9));
    expect(F.zaehlFrage("ABCDE", 0)).toBeNull();
  });
  it("AK-38.18: kein Test übersprungen oder abgeschaltet (T-38.18.8)", () => {
    for (const f of ["fluss", "fluss-ui", "fluss-tempo", "storage", "otterspiele", "design", "muschel", "muschel-ui", "kiosk", "uhr", "zauber", "puzzle", "start"]) {
      expect(lies(`tests/${f}.test.ts`), f).not.toMatch(/(it|describe|test)\.(skip|only|todo)\(/);
    }
  });
});

// ==================== AK-38.19 Kind-Sicht (Stil) ====================
describe("AK-38.19 Kind-Sicht", () => {
  const token = (n: string) => { const m = new RegExp("--" + n + ":\\s*([^;]+);").exec(css); if (!m) throw new Error("fehlt --" + n); return m[1].trim(); };
  const natel = (() => { const s = css.indexOf("@media (max-width:600px){"); let d = 0; for (let i = css.indexOf("{", s); i < css.length; i++) { if (css[i] === "{") d++; if (css[i] === "}") { d--; if (d === 0) return css.slice(s, i + 1); } } return ""; })();
  const block = css.slice(css.indexOf("/* Flussfahrt-Tempo (Ticket 38): Tierknöpfe"), css.indexOf("/* Niedrige Fenster ab 601 px Breite"));
  const regeln = block.split("}").filter((r) => r.includes(".tempotier"));
  const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const kontrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  it("AK-38.19: Tokens 104 / 56 / 18 px, Rand 3 / 4 px, Haken 30 px; iPhone 88 / 44 / 16 px im einen Natel-Block (T-38.19.1)", () => {
    expect([token("tempo-knopf"), token("tempo-bild"), token("tempo-schrift"), token("tempo-rand"), token("tempo-rand-on"), token("haken-gr")]).toEqual(["104px", "56px", "18px", "3px", "4px", "30px"]);
    expect(natel).toContain(":root{--tempo-knopf:88px;--tempo-bild:44px;--tempo-schrift:16px;--tempo-luecke:var(--abstand-s)}");
    expect(css.split("@media (max-width:600px)").length - 1).toBe(1);
    expect(css).not.toMatch(/--tier:|--tier-ico|--tier-rand|--tier-haken|--kroete:|--tierfisch/);
  });
  it("AK-38.19: Mindestbreite und Mindesthöhe über das Token; im Abschnitt keine Farbwerte und keine festen px (T-38.19.2)", () => {
    const k = regeln.find((r) => r.trim().startsWith(".tempotier{"))!;
    expect(k).toContain("min-width:var(--tempo-knopf);min-height:var(--tempo-knopf)");
    expect(block.length).toBeGreaterThan(500);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(block).not.toMatch(/\d+px/);
  });
  it("AK-38.19: «gewählt» ist nie orange: Fläche --teal-l, Rand 4 px --teal über Token (T-38.19.3)", () => {
    const on = regeln.find((r) => r.trim().startsWith(".tempotier.on{"))!;
    expect(on).toContain("background:var(--teal-l)");
    expect(on).toContain("border:var(--tempo-rand-on) solid var(--teal)");
    for (const r of regeln) expect(r).not.toContain("--orange");
    expect(css).toContain(".tempotier:not(.on):hover{border-color:var(--teal)}");
  });
  it("AK-38.19: nicht nur Farbe: Haken nur am gewählten Knopf (T-38.19.4)", () => {
    expect(regeln.find((r) => r.trim().startsWith(".tempotier-haken{"))).toContain("display:none");
    expect(css).toContain(".tempotier.on .tempotier-haken{display:flex}");
    expect(U.tierWahlHtml(TIERE, "normal").match(/class="tempotier-haken"/g)).toHaveLength(3);
  });
  it("AK-38.19: Kontrast: Wort auf Weiss und auf --teal-l ≥ 4,5; Haken weiss auf --teal ≥ 4,5; Rand --teal gegen Weiss ≥ 3 (T-38.19.5)", () => {
    expect(kontrast(token("ink"), token("card"))).toBeGreaterThanOrEqual(4.5);
    expect(kontrast(token("ink"), token("teal-l"))).toBeGreaterThanOrEqual(4.5);
    expect(kontrast(token("card"), token("teal"))).toBeGreaterThanOrEqual(4.5);
    expect(kontrast(token("teal"), "#FFFFFF")).toBeGreaterThanOrEqual(3);
    expect(regeln.find((r) => r.trim().startsWith(".tempotier{"))).toContain("color:var(--ink)");
  });
  it("AK-38.19: Abstand 12 px, iPhone 8 px, aus vorhandenen Tokens (T-38.19.6)", () => {
    expect(token("tempo-luecke")).toBe("var(--abstand-m)");
    expect(token("abstand-m")).toBe("12px");
    expect(token("abstand-s")).toBe("8px");
    expect(block).toContain(".tempotiere{display:flex;justify-content:center;gap:var(--tempo-luecke);width:100%}");
  });
  it("AK-38.19: die Flussfahrt wird nicht gedruckt; niedrige Fenster nur ab 601 px Breite (T-38.19.7)", () => {
    expect(fui).toContain('root.className = "fluss noprint"');
    expect(css).toContain("@media (min-width:601px) and (max-height:760px){ .fluss-start{gap:var(--abstand-s);padding:var(--abstand-l)} .fluss-start>.otter{width:var(--fluss-plitsch-klein);height:var(--fluss-plitsch-klein)} }");
    expect(token("fluss-plitsch-klein")).toBe("64px");
  });
});
