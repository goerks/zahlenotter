// Plitschs Muschelsuche (Ticket 39): Tiervorrat, Bretter aus dem Seed, Aufdecken, Runden, Futter je Runde, Umfang.
// Erwartungen rechnet der Test selbst nach (Zählen der Tiere, Paare), nicht mit Funktionen aus muschel.ts.
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import * as M from "../src/muschel";
import * as F from "../src/fluss";
import * as Store from "../src/storage";
import * as ZO from "../src/logic";

const src = readFileSync(new URL("../src/muschel.ts", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8").replace(/\s+/g, " ");
const N = 2000;
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const seedOf = (k: number) => { const r = ZO.rngFrom("muschel-test" + k); return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(""); };
const SEEDS = Array.from({ length: N }, (_, k) => seedOf(k));
const NEUN = ["ente", "biber", "libelle", "schwan", "schnecke", "maus", "marienkaefer", "fledermaus", "regenwurm"];
const zaehle = (a: readonly string[]) => a.reduce<Record<string, number>>((m, t) => ((m[t] = (m[t] || 0) + 1), m), {});
/** Partner und Nicht-Partner im laufenden Brett, selbst gesucht */
const partner = (s: M.Suche, i: number) => s.karten.findIndex((k, j) => j !== i && k.tier === s.karten[i].tier);
const fremd = (s: M.Suche, i: number, ohne: number[] = []) => s.karten.findIndex((k, j) => j !== i && !ohne.includes(j) && k.tier !== s.karten[i].tier && !k.gefunden);
/** Test-Löser: deckt alle Paare der Runde der Reihe nach auf */
const loesen = (s: M.Suche): M.Ereignis[] => {
  const ev: M.Ereignis[] = [];
  for (let i = 0; i < s.karten.length; i++) {
    if (s.karten[i].gefunden) continue;
    ev.push(...M.aufdecken(s, i), ...M.aufdecken(s, partner(s, i)));
  }
  return ev;
};
const kopie = (s: M.Suche) => JSON.parse(JSON.stringify(s));

afterEach(() => vi.restoreAllMocks());

describe("AK-39.1 Tiervorrat", () => {
  it("AK-39.1: genau die 9 Kennungen, ohne Doppel, kein Frosch, Krebs, Forelle oder Fisch (T-39.1.1)", () => {
    expect([...M.TIERE]).toEqual(NEUN);
    expect(new Set(M.TIERE).size).toBe(9);
    for (const x of ["frosch", "krebs", "forelle", "fisch"]) expect(M.TIERE as readonly string[]).not.toContain(x);
  });
  it("AK-39.1: Artikel, Name, Mehrzahl und Paarname wörtlich (T-39.1.2)", () => {
    const soll: Record<string, [string, string, string]> = {
      ente: ["Eine Ente", "Enten", "Das Entenpaar"], biber: ["Ein Biber", "Biber", "Das Biberpaar"], libelle: ["Eine Libelle", "Libellen", "Das Libellenpaar"],
      schwan: ["Ein Schwan", "Schwäne", "Das Schwanenpaar"], schnecke: ["Eine Schnecke", "Schnecken", "Das Schneckenpaar"], maus: ["Eine Maus", "Mäuse", "Das Mäusepaar"],
      marienkaefer: ["Ein Marienkäfer", "Marienkäfer", "Das Marienkäferpaar"], fledermaus: ["Eine Fledermaus", "Fledermäuse", "Das Fledermauspaar"], regenwurm: ["Ein Regenwurm", "Regenwürmer", "Das Regenwurmpaar"],
    };
    for (const t of M.TIERE) {
      const x = M.TIER_TEXT[t];
      expect([`${x.ein} ${x.name}`, x.viele, x.paar], t).toEqual(soll[t]);
      expect(x.art).toBe(x.ein === "Eine" ? "die" : "der");
    }
  });
  it("AK-39.1: Trennstelle nur an der Wortfuge: Fleder|maus, Marien|käfer, Regen|wurm; die anderen 6 ohne (T-39.1.3)", () => {
    expect(M.trennName("fledermaus")).toBe("Fleder\u00ADmaus");
    expect(M.trennName("marienkaefer")).toBe("Marien\u00ADkäfer");
    expect(M.trennName("regenwurm")).toBe("Regen\u00ADwurm");
    for (const t of ["ente", "biber", "libelle", "schwan", "schnecke", "maus"] as const) expect(M.trennName(t)).toBe(M.TIER_TEXT[t].name);
  });
  it("AK-39.1: kein Token --tier-… gleich grün oder orange (Wert oder Verweis) (T-39.1.5)", () => {
    const wert = (n: string) => (new RegExp("--" + n + ":\\s*([^;]+);").exec(css) || [])[1]?.trim();
    const verboten = ["green", "green-l", "orange", "orange-l"].flatMap((n) => [wert(n)!.toLowerCase(), `var(--${n})`]);
    const tiere = [...css.matchAll(/--(tier-[a-z-]+):\s*([^;]+);/g)];
    expect(tiere.length).toBeGreaterThanOrEqual(20);
    for (const [, n, v] of tiere) expect(verboten, n).not.toContain(v.trim().toLowerCase());
  });
});

describe("AK-39.2 Bretter aus dem Seed", () => {
  it("AK-39.2: gleicher Seed, gleiche Tierfolge und gleiche Bretter (T-39.2.1)", () => {
    for (const s of SEEDS) {
      expect(M.tierFolge(s)).toEqual(M.tierFolge(s));
      expect(M.brett(s, 1)).toEqual(M.brett(s, 1));
      expect(M.brett(s, 2)).toEqual(M.brett(s, 2));
    }
  });
  it("AK-39.2: die Tierfolge ist eine Anordnung aller 9 Tiere (T-39.2.2)", () => {
    for (const s of SEEDS) expect([...M.tierFolge(s)].sort()).toEqual([...NEUN].sort());
  });
  it("AK-39.2: Runde 1 hat 6 Karten mit den ersten 3 Tieren, Runde 2 hat 12 mit den übrigen 6, jedes Tier genau zweimal (T-39.2.3, T-39.2.4)", () => {
    for (const s of SEEDS) {
      const folge = M.tierFolge(s), b1 = M.brett(s, 1), b2 = M.brett(s, 2);
      expect(b1).toHaveLength(6); expect(b2).toHaveLength(12);
      const z1 = zaehle(b1), z2 = zaehle(b2);
      expect(Object.keys(z1).sort()).toEqual(folge.slice(0, 3).sort());
      expect(Object.keys(z2).sort()).toEqual(folge.slice(3).sort());
      expect(Object.values(z1).every((n) => n === 2) && Object.values(z2).every((n) => n === 2)).toBe(true);
      expect(Object.keys(z1).filter((t) => t in z2)).toEqual([]);
      expect(new Set([...b1, ...b2]).size).toBe(9);
    }
  });
  it("AK-39.2: lösbar und eindeutig: jede Karte hat genau einen Partner, der Löser beendet jede Runde (T-39.2.5)", () => {
    for (const s of SEEDS.slice(0, 500)) {
      for (const r of [1, 2]) { const b = M.brett(s, r); b.forEach((t, i) => expect(b.filter((x, j) => j !== i && x === t)).toHaveLength(1)); }
      const su = M.neueSuche(s, 5)!;
      expect(loesen(su).some((e) => e.art === "runde")).toBe(true);
      expect(M.weiter(su)).toBe(true);
      expect(loesen(su).map((e) => e.art).slice(-2)).toEqual(["runde", "ende"]);
    }
  });
  it("AK-39.2: Vielfalt über 2000 Seeds: jedes Tier in beiden Runden, jedes Tier auf jedem der 12 Plätze, mindestens 1900 Lagen (T-39.2.6)", () => {
    const r1 = new Set<string>(), r2 = new Set<string>(), lagen = new Set<string>(), platz = new Set<string>();
    for (const s of SEEDS) {
      M.brett(s, 1).forEach((t) => r1.add(t));
      const b = M.brett(s, 2);
      b.forEach((t, i) => { r2.add(t); platz.add(t + i); });
      lagen.add(b.join(","));
    }
    expect(r1.size).toBe(9); expect(r2.size).toBe(9);
    expect(platz.size).toBe(9 * 12);
    expect(lagen.size).toBeGreaterThanOrEqual(1900);
  });
  it("AK-39.2: eigener Namensraum MS: (Tierfolge MS:<seed>, Lage MS:<seed>:<runde>), kein Code MS… gültig (T-39.2.7)", () => {
    expect(src).toContain('rngFrom("MS:" + seed)');
    expect(src).toContain('rngFrom("MS:" + seed + ":" + runde)');
    for (const t of ZO.TYPEN) expect(t.startsWith("M") && t.length > 1).toBe(false);
    expect("F:".startsWith("MS:") || "FZ:".startsWith("MS:")).toBe(false);
    for (const c of ["MS-K7P2Q", "MS1-K7P2Q", "MS:K7P2Q"]) expect(ZO.parseCode(c)).toBeNull();
  });
  it("AK-39.2: kein Math.random, keine Uhr, kein Netzwerk in muschel.ts (T-39.2.8)", () => {
    const spy = vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Math.random"); });
    const s = M.neueSuche("ABCDE", 5)!;
    M.tierFolge("ABCDE"); M.brett("ABCDE", 2);
    loesen(s); M.weiter(s); M.aufdecken(s, 0); M.beenden(s);
    expect(spy).not.toHaveBeenCalled();
    expect(src).not.toMatch(/Math\.random|Date|performance\.now|fetch|XMLHttpRequest|import\(|setTimeout|setInterval/);
    expect(src).not.toMatch(/document|window/);
  });
  it("AK-39.2: fester Seed K7P2Q als Schnappschuss (Muschel-Fingerabdruck, schützt künftige Änderungen) (T-39.2.9)", () => {
    expect(M.tierFolge("K7P2Q")).toEqual(["libelle", "schnecke", "maus", "fledermaus", "ente", "marienkaefer", "schwan", "regenwurm", "biber"]);
    expect(M.brett("K7P2Q", 1)).toEqual(["maus", "schnecke", "libelle", "libelle", "maus", "schnecke"]);
    expect(M.brett("K7P2Q", 2)).toEqual(["marienkaefer", "fledermaus", "schwan", "regenwurm", "marienkaefer", "ente", "regenwurm", "ente", "schwan", "fledermaus", "biber", "biber"]);
  });
});

describe("AK-39.3 Aufdecken und Paare", () => {
  const neu = () => M.neueSuche("K7P2Q", 5)!;
  it("AK-39.3: erste Muschel offen (T-39.3.1); Partner ergibt ein Paar, beide gefunden, keine offen (T-39.3.2)", () => {
    const s = neu();
    expect(M.aufdecken(s, 0)).toEqual([{ art: "erste", i: 0, tier: s.karten[0].tier }]);
    expect(s.karten[0].offen).toBe(true);
    const p = partner(s, 0);
    const ev = M.aufdecken(s, p);
    expect(ev[0]).toMatchObject({ art: "paar", tier: s.karten[0].tier });
    expect(s.karten[0].gefunden && s.karten[p].gefunden).toBe(true);
    expect(s.offen).toEqual([]);
    expect(s.karten.filter((k) => k.offen)).toHaveLength(0);
  });
  it("AK-39.3: ungleiches Paar bleibt offen, ohne Frist (keine Uhr in aufdecken) (T-39.3.3)", () => {
    const s = neu(); const b = fremd(s, 0);
    M.aufdecken(s, 0);
    expect(M.aufdecken(s, b)).toEqual([{ art: "ungleich", i: 0, j: b, a: s.karten[0].tier, b: s.karten[b].tier }]);
    expect(s.karten[0].offen && s.karten[b].offen).toBe(true);
    const aufdecken = src.slice(src.indexOf("export function aufdecken"), src.indexOf("export function weiter"));
    expect(aufdecken).not.toMatch(/setTimeout|Date|now\(/);
  });
  it("AK-39.3: danach eine dritte Muschel: beide zu, die neue offen als erste (T-39.3.4)", () => {
    const s = neu(); const b = fremd(s, 0); const c = s.karten.findIndex((_, j) => j !== 0 && j !== b);
    M.aufdecken(s, 0); M.aufdecken(s, b);
    expect(M.aufdecken(s, c)).toEqual([{ art: "erste", i: c, tier: s.karten[c].tier }]);
    expect(s.karten[0].offen || s.karten[b].offen).toBe(false);
    expect(s.offen).toEqual([c]);
  });
  it("AK-39.3: Tipp auf eine der beiden offenen: die andere geht zu, diese zählt als erste; dann ihr Partner ergibt ein Paar (T-39.3.5, T-39.3.6)", () => {
    for (const welche of ["b", "a"] as const) {
      const s = neu(); const b = fremd(s, 0);
      M.aufdecken(s, 0); M.aufdecken(s, b);
      const x = welche === "b" ? b : 0, y = welche === "b" ? 0 : b;
      expect(M.aufdecken(s, x)).toEqual([{ art: "erste", i: x, tier: s.karten[x].tier }]);
      expect(s.karten[y].offen).toBe(false);
      expect(s.offen).toEqual([x]);
      expect(M.aufdecken(s, partner(s, x))[0].art).toBe("paar");
    }
  });
  it("AK-39.3: gefundene, die einzeln offene, ungültige Indizes: keine Wirkung, Zustand gleich (T-39.3.7)", () => {
    const s = neu();
    M.aufdecken(s, 0); M.aufdecken(s, partner(s, 0));
    M.aufdecken(s, 1 === partner(s, 0) ? 2 : 1);
    const vorher = kopie(s);
    const offen = s.offen[0];
    for (const i of [0, partner(s, 0), offen, -1, 6, 12, NaN, 1.5]) expect(M.aufdecken(s, i)).toEqual([]);
    expect(kopie(s)).toEqual(vorher);
    const r2 = M.neueSuche("K7P2Q", 5)!; loesen(r2); M.weiter(r2);
    for (const i of [-1, 12, NaN]) expect(M.aufdecken(r2, i)).toEqual([]);
  });
  it("AK-39.3: Doppeltippen löst nichts doppelt aus; das letzte Paar zweimal getippt ergibt genau eine Runde (T-39.3.8)", () => {
    const s = neu();
    expect(M.aufdecken(s, 0)).toHaveLength(1);
    expect(M.aufdecken(s, 0)).toEqual([]);
    const s2 = neu(); const ev: M.Ereignis[] = [];
    for (let i = 0; i < s2.karten.length; i++) { if (s2.karten[i].gefunden) continue; const p = partner(s2, i); ev.push(...M.aufdecken(s2, i), ...M.aufdecken(s2, p), ...M.aufdecken(s2, p), ...M.aufdecken(s2, i)); }
    expect(ev.filter((e) => e.art === "runde")).toHaveLength(1);
  });
  it("AK-39.3: nach der Runde, in der Pause und nach dem Ende: keine Wirkung (T-39.3.9)", () => {
    const s = neu(); loesen(s);
    expect(M.aufdecken(s, 0)).toEqual([]);
    const p = neu(); M.pause(p, true);
    expect(M.aufdecken(p, 0)).toEqual([]);
    const e = neu(); M.beenden(e);
    expect(M.aufdecken(e, 0)).toEqual([]);
  });
});

describe("AK-39.4 Runden und Ende", () => {
  it("AK-39.4: Runden = kleinere Zahl von 2 und Korb; 0 und Ungültiges ergeben keine Suche (T-39.4.1)", () => {
    const r = (f: unknown) => M.neueSuche("ABCDE", f as number)?.runden ?? null;
    expect([0, 1, 2, 3, 5, 99, -1, 1.5, "3", NaN].map(r)).toEqual([null, 1, 2, 2, 2, 2, null, 1, null, null]);
  });
  it("AK-39.4: nach dem 3. Paar genau eine Runde; erst weiter() öffnet Runde 2 mit 12 Karten (T-39.4.2)", () => {
    const s = M.neueSuche("ABCDE", 5)!;
    const ev = loesen(s);
    expect(ev.filter((e) => e.art === "runde")).toEqual([{ art: "runde", runde: 1, von: 2 }]);
    expect(ev.some((e) => e.art === "ende")).toBe(false);
    expect(s.karten).toHaveLength(6);
    expect(M.aufdecken(s, 0)).toEqual([]);
    expect(M.weiter(s)).toBe(true);
    expect(s.karten).toHaveLength(12);
    expect(s.runde).toBe(2);
  });
  it("AK-39.4: beide Runden: Runde und Ende, alle 9 Tiere gefunden; Korb 1: nur Runde 1 (T-39.4.3)", () => {
    const s = M.neueSuche("ABCDE", 5)!; loesen(s); M.weiter(s);
    const ev = loesen(s);
    expect(ev.slice(-2)).toEqual([{ art: "runde", runde: 2, von: 2 }, { art: "ende" }]);
    expect([...s.gefunden].sort()).toEqual([...NEUN].sort());
    expect(M.weiter(s)).toBe(false);
    const e = M.neueSuche("ABCDE", 1)!;
    expect(loesen(e).slice(-2)).toEqual([{ art: "runde", runde: 1, von: 1 }, { art: "ende" }]);
    expect([...e.gefunden].sort()).toEqual(M.tierFolge("ABCDE").slice(0, 3).sort());
  });
  it("AK-39.4: «gleich beim ersten Mal»: sofort ja; nach Zudecken und erneutem Aufdecken nein (T-39.4.4)", () => {
    const s = M.neueSuche("K7P2Q", 5)!;
    const ev = M.aufdecken(s, 0).concat(M.aufdecken(s, partner(s, 0)));
    expect(ev[1]).toMatchObject({ art: "paar", ersterGriff: true });
    const t = M.neueSuche("K7P2Q", 5)!;
    const a = 0, b = fremd(t, a), c = fremd(t, a, [b]);
    M.aufdecken(t, a); M.aufdecken(t, b); // ungleich
    M.aufdecken(t, c); // a und b zu, c offen
    M.aufdecken(t, a); // a wieder offen (nicht mehr neu), ungleich mit c
    M.aufdecken(t, a); // c zu, a zählt als erste
    expect(M.aufdecken(t, partner(t, a))[0]).toMatchObject({ art: "paar", ersterGriff: false });
  });
  it("AK-39.4: eine Karte, die seit dem ersten Aufdecken offen blieb, zählt als zum ersten Mal offen (T-39.4.5)", () => {
    const s = M.neueSuche("K7P2Q", 5)!;
    const a = 0, b = fremd(s, a);
    M.aufdecken(s, a); M.aufdecken(s, b); M.aufdecken(s, b);
    expect(M.aufdecken(s, partner(s, b))[0]).toMatchObject({ art: "paar", ersterGriff: true });
  });
  it("AK-39.4: mehrere Paare beim ersten Mal über beide Runden: das zuletzt gefundene zählt; keines: null (T-39.4.6)", () => {
    const s = M.neueSuche("K7P2Q", 5)!;
    const ev = loesen(s); M.weiter(s);
    // Runde 2: zuerst ein Umweg (zwei fremde Karten ansehen), dann alles lösen
    const i = 0, j = fremd(s, i);
    ev.push(...M.aufdecken(s, i), ...M.aufdecken(s, j), ...loesen(s));
    const erste = ev.filter((e): e is Extract<M.Ereignis, { art: "paar" }> => e.art === "paar" && e.ersterGriff);
    expect(erste.length).toBeGreaterThanOrEqual(2);
    expect(erste.some((e) => M.tierFolge("K7P2Q").slice(0, 3).includes(e.tier))).toBe(true);
    expect(s.ersterGriff).toBe(erste[erste.length - 1].tier);
    // keines beim ersten Mal: alle Karten vorher einmal angesehen
    const ohne = M.neueSuche("K7P2Q", 1)!;
    for (let x = 0; x < ohne.karten.length; x++) { M.aufdecken(ohne, x); M.aufdecken(ohne, fremd(ohne, x)); }
    expect(ohne.gefunden).toEqual([]);
    loesen(ohne);
    expect(ohne.ersterGriff).toBeNull();
  });
  it("AK-39.4: keine Felder für Züge, Fehlversuche, Zeit oder Rekord (T-39.4.7)", () => {
    const s = M.neueSuche("ABCDE", 5)!; loesen(s);
    expect(Object.keys(s).sort()).toEqual(["ersterGriff", "frueh", "gefunden", "karten", "offen", "pausiert", "runde", "runden", "seed", "zustand"]);
    expect(Object.keys(s.karten[0]).sort()).toEqual(["gefunden", "gesehen", "neu", "offen", "tier"]);
    expect(JSON.stringify(s)).not.toMatch(/zug|zuege|versuch|fehler|zeit|rekord|dauer/i);
  });
});

describe("AK-39.5 Futter je Runde", () => {
  const stand = (futter: number) => ({ ...Store.emptyState(), fish: 40, futter });
  const spiele = (futter: number, runden: number) => {
    let st = Store.sucheBeginnt({ ...stand(futter), fluss: Store.spielOeffnen(Store.emptyFluss(), "M") });
    let gegessen = 0;
    const s = M.neueSuche("ABCDE", st.futter)!;
    for (let r = 1; r <= runden; r++) {
      for (const e of loesen(s)) if (e.art === "runde") { const b = Store.rundeGegessen(st); st = b.stand; gegessen += b.gegessen; }
      M.weiter(s);
    }
    return { st, gegessen };
  };
  it("AK-39.5: Korb 7, beide Runden: Korb 5, gegessen +2, Fische gleich, Merker zu (T-39.5.1)", () => {
    const { st, gegessen } = spiele(7, 2);
    expect(st.futter).toBe(5); expect(st.muschel.gegessen).toBe(2); expect(gegessen).toBe(2);
    expect(st.fish).toBe(40); expect(st.fluss.offen).toBe("");
  });
  it("AK-39.5: Korb 1: eine Runde, Korb 0, nie negativ (T-39.5.2); Korb 0: keine Suche (T-39.5.3)", () => {
    const { st, gegessen } = spiele(1, 2);
    expect(st.futter).toBe(0); expect(gegessen).toBe(1);
    expect(Store.rundeGegessen(st)).toMatchObject({ korb: 0, gegessen: 0 });
    expect(Store.rundeGegessen(st).stand.futter).toBe(0);
    expect(M.neueSuche("ABCDE", 0)).toBeNull();
  });
  it("AK-39.5: rundeGegessen gibt { korb, gegessen } zurück und verändert die Eingabe nicht; leerer Korb ergibt 0 (T-39.5.7, T-39.5.8)", () => {
    const st = stand(3);
    const vorher = JSON.stringify(st);
    const r = Store.rundeGegessen(st);
    expect(r.korb).toBe(2); expect(r.gegessen).toBe(1); expect(r.stand.muschel.gegessen).toBe(1);
    expect(JSON.stringify(st)).toBe(vorher);
    const b = Store.sucheBeginnt(st);
    expect(JSON.stringify(st)).toBe(vorher);
    expect(b).not.toBe(st);
    expect(Store.rundeGegessen(stand(0))).toMatchObject({ korb: 0, gegessen: 0 });
  });
  it("AK-39.5: «Fertig für heute» zählt früh einmal, bucht nichts; die Muschelsuche ruft nie fischeVerdienen (T-39.5.4, T-39.7.4)", () => {
    const s = M.neueSuche("ABCDE", 5)!;
    M.aufdecken(s, 0); M.aufdecken(s, partner(s, 0));
    expect(M.beenden(s)).toBe(true);
    expect(M.beenden(s)).toBe(false);
    let m = Store.sucheBeginnt({ fluss: Store.emptyFluss(), muschel: Store.emptyMuschel() }).muschel;
    m = Store.sucheEnde(m, true);
    expect(m).toEqual({ spiele: 1, frueh: 1, gegessen: 0 });
    for (const f of ["muschel.ts", "muschel-ui.ts", "otterspiele.ts"]) expect(readFileSync(new URL("../src/" + f, import.meta.url), "utf8")).not.toContain("fischeVerdienen");
  });
});

describe("AK-39.18 Flussfahrt und Bestehendes unverändert", () => {
  // Berechnet vor der ersten Änderung auf main 3e65f3e (T-39.18.1): Fahrpläne für 300 Seeds × 1 bis 5 Abschnitte × 3 Tempi
  // und 270 Fahrten mit festen Tipps (Ereignisse, Ende, entdeckte Fische, Buchung je Abschnitt).
  // Ticket 38: Dieser Wert gilt nicht mehr, weil der Fisch (früher «flott») bewusst einen neuen Vorlauf und Abstand hat. Er bleibt hier
  // stehen, damit der Test zeigt, dass er abgelöst ist (T-38.18.3); geprüft werden jetzt FLUSS_ALT und FLUSS_NEU (AK-38.18).
  const FLUSS_FINGERABDRUCK = { fahrplan: "f2f03c2f", ablauf: "81639e44" };
  // Ticket 38, T-38.18.1: vor der ersten Änderung auf dem Stand b1f3600 (Zweig feature/38-flussfahrt-tempo, Muschelsuche) berechnet,
  // nur Schildkröte und Otter, nur die Felder seed, abschnitte, dauer und reihen (ohne das neue Feld «steigt»)
  const FLUSS_ALT = { fahrplan: "d77cf1d3", ablauf: "5cc7080a" };
  // Ticket 38, T-38.18.2: nach dem Bau über alle drei Tiere, ohne und mit Anstieg, festgehalten
  const FLUSS_NEU = { fahrplan: "ac0b94c4", ablauf: "d7edec15" };
  const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
  const seed = (k: number) => { const r = ZO.rngFrom("fluss-fp" + k); return Array.from({ length: 5 }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(""); };
  /** Fingerabdruck über Fahrpläne (nur seed, abschnitte, dauer, reihen) und den Ablauf mit festen Tipps. */
  const abdruck = (tiere: readonly Store.Tempo[], anstiege: readonly boolean[]) => {
    let a = "";
    for (let k = 0; k < 300; k++) for (let n = 1; n <= 5; n++) for (const t of tiere) for (const st of anstiege) { const p = F.fahrplan(seed(k), n, t, st); a += JSON.stringify([p.seed, p.abschnitte, p.dauer, p.reihen]) + ";"; }
    let b = "";
    for (let k = 0; k < 30; k++) for (const korb of [1, 3, 7]) for (const t of tiere) for (const st of anstiege) {
      const f = F.neueFahrt(seed(k), korb, t, st)!;
      let stand = { futter: korb, fluss: Store.emptyFluss() };
      for (let i = 0; i < 4000 && !f.ende; i++) {
        if (i % 23 === 0) F.tippen(f, ((i / 23) % 3) === 1 ? 1 : -1);
        for (const e of F.schritt(f, 1 / 30)) { b += JSON.stringify(e); if (e.art === "abschnitt") stand = Store.abschnittGegessen(stand); }
      }
      b += "|" + f.ende + "," + f.entdeckt + "," + f.abschnitt + "," + stand.futter + "," + stand.fluss.gegessen + (st ? "," + f.stufen.join("/") : "") + ";";
    }
    return { fahrplan: fnv(a), ablauf: fnv(b) };
  };
  it("AK-39.18: Fluss-Fingerabdruck gleich wie auf main 3e65f3e (T-39.18.1), abgelöst durch AK-38.18 (Ticket #38): Schildkröte und Otter ohne Anstieg gleich wie vor Ticket 38", () => {
    expect(abdruck(["gemuetlich", "normal"], [false])).toEqual(FLUSS_ALT);
    // Standardwerte = bisheriges Verhalten: ohne Angaben der Otter ohne Anstieg (T-38.18.4)
    expect(F.fahrplan(seed(1), 5)).toEqual(F.fahrplan(seed(1), 5, "normal", false));
  });
  it("AK-38.18: neuer Fingerabdruck über alle Tiere, ohne und mit Anstieg (T-38.18.2); der alte über drei Tempi ist abgelöst, der Fisch ändert sich bewusst (T-38.18.3)", () => {
    expect(abdruck(Store.TEMPI, [false, true])).toEqual(FLUSS_NEU);
    // die alte Rechnung (ganzer Fahrplan, drei Tempi) ergibt den Wert von main 3e65f3e nicht mehr
    let alt = "";
    for (let k = 0; k < 300; k++) for (let n = 1; n <= 5; n++) for (const t of Store.TEMPI) { const p = F.fahrplan(seed(k), n, t); alt += JSON.stringify({ seed: p.seed, abschnitte: p.abschnitte, tempo: p.tempo, dauer: p.dauer, reihen: p.reihen }) + ";"; }
    expect(fnv(alt)).not.toBe(FLUSS_FINGERABDRUCK.fahrplan);
    // Schildkröte und Otter allein sind gleich geblieben, also liegt der Unterschied beim Fisch
    let fisch = 0;
    for (let k = 0; k < 50; k++) if (JSON.stringify(F.fahrplan(seed(k), 5, "flott").reihen) !== JSON.stringify(F.fahrplan(seed(k), 5, "flott", true).reihen)) fisch++;
    expect(fisch).toBeGreaterThan(0);
  });
});

describe("AK-39.19 Design-System und Umfang", () => {
  const neu = ["muschel.ts", "muschel-ui.ts", "otterspiele.ts"].map((f) => readFileSync(new URL("../src/" + f, import.meta.url), "utf8"));
  it("AK-39.19: keine neue Abhängigkeit; kein Netzwerk, keine externe Adresse; muschel.ts ohne DOM (T-39.19.3)", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    expect(pkg.dependencies ?? {}).toEqual({});
    expect(Object.keys(pkg.devDependencies).sort()).toEqual(["@types/node", "typescript", "vite", "vitest"]);
    for (const s of neu) expect(s).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/|localStorage/);
    expect(neu[0]).not.toMatch(/document|window|HTMLElement/);
  });
  it("AK-39.19: die drei neuen Module ohne any und ohne @ts-nocheck (T-39.19.4)", () => {
    for (const s of neu) { expect(s).not.toMatch(/:\s*any\b|as any\b|<any>/); expect(s).not.toContain("@ts-nocheck"); }
  });
});
