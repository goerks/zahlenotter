// Plitschs Muschelsuche (Ticket 39): Sätze, Bedienung, Tastatur, Bedienhilfen und Testmodus der Oberfläche.
// Die Bedienung im Browser ist zusätzlich mit Playwright in der Sitzung geprüft (nicht in der Pipeline).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as U from "../src/muschel-ui";
import * as M from "../src/muschel";
import { feldSenkrecht, type FeldLage } from "../src/navigation";

const mui = readFileSync(new URL("../src/muschel-ui.ts", import.meta.url), "utf8");
const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8").replace(/\s+/g, " ");
const fn = (name: string, ende: string, text = ui) => { const a = text.indexOf(name); if (a < 0) throw new Error("fehlt: " + name); return text.slice(a, text.indexOf(ende, a + name.length)); };

describe("AK-39.1 Tierbilder", () => {
  it("AK-39.1: jedes Tierbild ist SVG im Code, Farben nur über --tier-…, ohne Skript und ohne externe Adresse (T-39.1.4)", () => {
    for (const t of M.TIERE) {
      const svg = U.tierBild(t);
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|<script|https?:|href=/);
      const farben = [...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1]).filter((v) => v !== "none");
      expect(farben.length, t).toBeGreaterThan(0);
      for (const f of farben) expect(f, t).toMatch(/^var\(--tier-[a-z-]+\)$/);
    }
    expect(U.muschelBild).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});

describe("AK-39.6 Sätze von Plitsch", () => {
  it("AK-39.6: Startfenster mit 2 Runden und mit 1 Runde (T-39.6.1)", () => {
    expect(U.startSaetze(2)).toEqual(["Unter jeder Muschel wohnt ein Tier.", "Tippe zwei Muscheln an. Findest du zwei gleiche?", "Nach jeder Runde esse ich 1 Fisch aus dem Korb."]);
    expect(U.startSaetze(1)).toEqual(["Ich habe nur 1 Fisch im Korb. Das reicht für 1 Runde.", "Unter jeder Muschel wohnt ein Tier.", "Tippe zwei Muscheln an. Findest du zwei gleiche?", "Nach jeder Runde esse ich 1 Fisch aus dem Korb."]);
  });
  it("AK-39.6: nach «Los» und zu Beginn von Runde 2 (T-39.6.2)", () => {
    expect(U.LOS_SATZ).toBe("Tippe auf eine Muschel.");
    expect(U.rundeStartSatz(12)).toBe("12 Muscheln! Tippe auf eine Muschel.");
  });
  it("AK-39.6: erste Muschel mit passendem Artikel für alle 9 Tiere (T-39.6.3)", () => {
    expect(M.TIERE.map(U.ersteSatz)).toEqual([
      "Eine Ente! Wo ist die zweite?", "Ein Biber! Wo ist der zweite?", "Eine Libelle! Wo ist die zweite?", "Ein Schwan! Wo ist der zweite?",
      "Eine Schnecke! Wo ist die zweite?", "Eine Maus! Wo ist die zweite?", "Ein Marienkäfer! Wo ist der zweite?", "Eine Fledermaus! Wo ist die zweite?", "Ein Regenwurm! Wo ist der zweite?",
    ]);
  });
  it("AK-39.6: gleiches Paar für alle 9 Tiere (T-39.6.4)", () => {
    expect(M.TIERE.map(U.paarSatz)).toEqual([
      "Zwei Enten! Sie kommen zu mir.", "Zwei Biber! Sie kommen zu mir.", "Zwei Libellen! Sie kommen zu mir.", "Zwei Schwäne! Sie kommen zu mir.",
      "Zwei Schnecken! Sie kommen zu mir.", "Zwei Mäuse! Sie kommen zu mir.", "Zwei Marienkäfer! Sie kommen zu mir.", "Zwei Fledermäuse! Sie kommen zu mir.", "Zwei Regenwürmer! Sie kommen zu mir.",
    ]);
  });
  it("AK-39.6: ungleiches Paar, zweiter Artikel klein (T-39.6.5)", () => {
    expect(U.ungleichSatz("ente", "biber")).toBe("Eine Ente und ein Biber. Merk dir, wo sie wohnen!");
    expect(U.ungleichSatz("biber", "ente")).toBe("Ein Biber und eine Ente. Merk dir, wo sie wohnen!");
  });
  it("AK-39.6: Rundenfenster und seine Knöpfe (T-39.6.6)", () => {
    expect(U.rundeSaetze(3, 1, 12)).toEqual(["Alle 3 Paare gefunden!", "Mjam, 1 Fisch aus dem Korb. Danke!", "Jetzt kommen 12 Muscheln."]);
    expect(mui).toContain('data-ms="weiter">Weiter: ${naechste} Muscheln</button><button class="btn alt" data-ms="fertig">Fertig für heute</button>');
  });
  it("AK-39.6: Endfenster nach 2 Runden «alle 9 Paare» (UX-Nachtrag 3.) und nach 1 Runde, mit Knöpfen (T-39.6.7)", () => {
    expect(U.endeSaetze(9, "biber", 2)).toEqual(["Du hast alle 9 Paare gefunden. Das Biberpaar hast du gleich beim ersten Mal gefunden.", "Aus dem Korb habe ich 2 Fische gegessen. Danke!"]);
    expect(U.endeSaetze(9, null, 2)[0]).toBe("Du hast alle 9 Paare gefunden.");
    expect(U.endeSaetze(3, null, 1)).toEqual(["Du hast alle 3 Paare gefunden.", "Aus dem Korb habe ich 1 Fisch gegessen. Danke!"]);
    expect(U.FREUNDE_SATZ).toBe("Das sind meine Freunde vom Ufer:");
    expect(U.freunde(["regenwurm", "ente", "biber"])).toEqual(["ente", "biber", "regenwurm"]);
    expect(mui).toContain('<button class="btn" data-ms="aufgaben">Noch 5 Aufgaben</button><button class="btn alt" data-ms="start">Zurück zum Start</button>');
    // die Zahl ist die Summe der Paare aller beendeten Runden
    expect(mui).toContain("endeSaetze(s.gefunden.length, s.ersterGriff, gegessen)");
  });
  it("AK-39.6: früh fertig, mit und ohne gegessene Runde, zwei Blasen (UX-Review K1); Freunde nur mit gefundenen Paaren (T-39.6.8)", () => {
    expect(U.fruehSaetze(1)).toEqual(["Danke fürs Suchen!", "Ich habe nur 1 Fisch aus dem Korb gegessen. Der Rest bleibt im Korb."]);
    expect(U.fruehSaetze(0)).toEqual(["Danke fürs Suchen!", "Aus dem Korb habe ich nichts gegessen."]);
    // jede Zeile ist eine eigene Blase, vorgelesen wird alles zusammen
    const frueh = fn("function zeigeFrueh", "\n  }", mui);
    expect(frueh).toContain("${saetze.map(blase).join(\"\")}");
    expect(frueh).toContain('vorlesen(saetze.join(" "));');
    const f = fn("function freundeHtml", "\n  }", mui);
    expect(f).toContain("if (!f.length) return \"\";");
  });
  it("AK-39.6: früh fertig nach 1 Runde sagt «Der Rest bleibt im Korb.», nie «Die anderen» (passt auch für 1 Fisch, UX-Review K2)", () => {
    // Korb 2, «Fertig für heute» nach Runde 1: 1 Fisch gegessen, 1 bleibt im Korb
    for (const n of [1, 2]) {
      const t = U.fruehSaetze(n).join(" ");
      expect(t).toContain("Der Rest bleibt im Korb.");
      expect(t).not.toMatch(/Die anderen|bleiben drin/);
    }
    expect(mui).not.toContain("bleiben drin");
  });
  it("AK-39.6: Pause (T-39.6.9)", () => {
    expect(U.PAUSE_SATZ).toBe("Ich warte auf dich.");
    expect(mui).toContain('data-ms="weiter">Weiter suchen</button><button class="btn alt" data-ms="fertig">Fertig für heute</button>');
  });
  it("AK-39.6 und AK-39.20: kein Satz mit Druck, Fehler oder Zeit; höchstens 2 kurze Sätze je Blase (T-39.6.10)", () => {
    const alle = [...U.startSaetze(1), U.LOS_SATZ, U.rundeStartSatz(12), ...M.TIERE.map(U.ersteSatz), ...M.TIERE.map(U.paarSatz), U.ungleichSatz("maus", "fledermaus"),
      ...U.rundeSaetze(3, 1, 12), ...U.endeSaetze(9, "marienkaefer", 2), ...U.fruehSaetze(0), ...U.fruehSaetze(1), U.PAUSE_SATZ, U.FREUNDE_SATZ];
    for (const s of alle) {
      expect(s).not.toMatch(/falsch|leider|schade|schnell|Zeit|Sekunden|Rekord|Züge/i);
      // ohne Ausnahme: früh fertig steht seit dem UX-Review K1 in zwei Blasen
      expect((s.match(/[.!?](\s|$)/g) || []).length, s).toBeLessThanOrEqual(2);
    }
  });
});

describe("AK-39.4 und AK-39.16 Wartezeit und weniger Bewegung", () => {
  it("AK-39.4: Wartezeit vor dem Rundenfenster 0,9 s, bei weniger Bewegung 0,3 s (T-39.4.8)", () => {
    expect(U.RUNDE_WARTE_S).toBe(0.9);
    expect(U.RUNDE_WARTE_STILL_S).toBe(0.3);
    expect(mui).toContain("(weniger ? RUNDE_WARTE_STILL_S : RUNDE_WARTE_S) * 1000");
  });
  it("AK-39.16: Option wenigerBewegung: kein Drehen, kein Hüpfen von Korb und Ufertier; CSS mit prefers-reduced-motion (T-39.16.1)", () => {
    expect(mui).toContain('root.className = "muschel noprint" + (weniger ? " still" : "");');
    expect(mui).toContain('if (!weniger) { korbChip.classList.remove("hupf");');
    expect(mui).toContain('${weniger ? "" : " neu"}');
    expect(css).toContain(".muschel.still .mkarte .innen{transition:none}");
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.mkarte .innen{transition:none}.m-ufer-tier.neu,.modal.wahlfenster,.muschel .fluss-modal{animation:none}}");
    expect(ui).toContain("wenigerBewegung: wenigerBewegung()");
  });
});

describe("AK-39.7 Pause, Fertig für heute, Neuladen", () => {
  it("AK-39.7: Pause hält das Brett an, «Weiter suchen» stellt es unverändert wieder her (T-39.7.1)", () => {
    const s = M.neueSuche("K7P2Q", 5)!;
    M.aufdecken(s, 0); M.aufdecken(s, s.karten.findIndex((k, j) => j && k.tier === s.karten[0].tier)); M.aufdecken(s, 1);
    const vorher = JSON.stringify(s.karten);
    M.pause(s, true);
    expect(M.aufdecken(s, 2)).toEqual([]);
    M.pause(s, false);
    expect(JSON.stringify(s.karten)).toBe(vorher);
    expect(fn("function pauseAus", "\n  }", mui)).toContain("fokusInsRaster()");
  });
  it("AK-39.7: Esc schaltet Pause an und aus; Hintergrund schaltet nur an (T-39.7.2)", () => {
    const k = fn("const onKey", "\n  };", mui);
    expect(k).toContain('else if (zustand === "sucht") { e.preventDefault(); if (!e.repeat) pauseAn(); }');
    expect(k).toContain('else if (zustand === "pause") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) pauseAus(); }');
    expect(mui).toContain('const onSichtbar = () => { if (document.visibilityState === "hidden") pauseAn(); };');
  });
  it("AK-39.7: Drehen: Spaltenzahl aus dem berechneten Stil, keine Liste der Spalten im Skript (T-39.7.3)", () => {
    expect(mui).toContain("getComputedStyle(raster).gridTemplateColumns");
    expect(fn("const onGroesse", "\n  };", mui)).toContain("if (vorher && nachher && vorher !== nachher) pauseAn();");
    expect(mui).not.toMatch(/QUER_ZWEISPALTIG|\[\s*[346]\s*,\s*[2-4]\s*\]|spalten\s*=\s*[346]\b|innerWidth|innerHeight/);
    expect(css).toContain(".m-raster{--spalten:3;");
    expect(css).toContain(".m-raster.r2{--spalten:4}");
  });
  it("AK-39.7: stoppen() entfernt alle Horcher und den Zeitgeber (T-39.7.5)", () => {
    for (const ev of ['"keydown"', '"visibilitychange"', '"resize"', '"orientationchange"', '"click"']) {
      const an = mui.split("addEventListener(" + ev).length - 1, ab = mui.split("removeEventListener(" + ev).length - 1;
      expect([ev, an]).toEqual([ev, ab]);
      expect(an).toBeGreaterThan(0);
    }
    expect(fn("stoppen() {", "\n    },", mui)).toContain("clearTimeout(warte)");
  });
  it("AK-39.7: Neuladen: vom Brett wird nichts gespeichert, gebucht wird nur über die Rückrufe (Quelltext)", () => {
    expect(mui).not.toMatch(/localStorage|Store\.|save\(/);
  });
});

describe("AK-39.8 Merker in der Oberfläche", () => {
  it("AK-39.8: im Startfenster bleibt «Zurück» oben links erreichbar (Kopfleiste über dem Fenster, nur vor «Los»)", () => {
    expect(css).toContain('.muschel[data-zustand="bereit"] .m-leiste{position:relative;z-index:var(--ebene-m-leiste)}');
    expect(css.match(/\.m-leiste\{[^}]*z-index/g)).toHaveLength(1);
  });
  it("AK-39.8: «Zurück» vor «Los» ruft weder sucheBeginnt noch speichert es (T-39.8.4)", () => {
    const st = fn("function muschelStarten", "\n  }\n", ui);
    expect(st).toContain("const zurStart = () => { S.screen = \"home\"; fokusNach = '[data-act=\"otterWahl\"]'; render(); };");
    expect(st).toContain("onZurueck: zurStart,");
    expect(st).toContain("onStart: () => { const v = Store.sucheBeginnt({ fluss: S.fluss, muschel: S.muschel }); S.fluss = v.fluss; S.muschel = v.muschel; save(); },");
    // im Bildschirm ruft nur «Los» onStart
    expect(mui.split("o.onStart()").length - 1).toBe(1);
    expect(fn("function los()", "\n  }", mui)).toContain("o.onStart();");
  });
});

describe("AK-39.14 Tastatur", () => {
  // Lagen 1-basiert in Lesereihenfolge, Raster c × r mit Seitenlänge 100 und Lücke 12; gefundene entfernt
  const lagen = (c: number, r: number, ohne: number[] = []): FeldLage<number>[] =>
    Array.from({ length: c * r }, (_, i) => ({ key: i + 1, x: (i % c) * 112 + 50, y: Math.floor(i / c) * 112 + 50, h: 100 })).filter((f) => !ohne.includes(f.key));
  const ziel = (c: number, r: number, von: number, richtung: "auf" | "ab", ohne: number[] = []) => {
    const f = lagen(c, r, ohne);
    return feldSenkrecht(f, f.find((x) => x.key === von)!, richtung)?.key ?? null;
  };
  it("AK-39.14: ↑/↓ über feldSenkrecht (AK-24.1), kein eigenes Nachbarmodul (T-39.14.1)", () => {
    expect(mui).toContain('import { feldSenkrecht, type FeldLage } from "./navigation";');
    expect(mui).toContain('feldSenkrecht(felder, lage(i), e.key === "ArrowUp" ? "auf" : "ab")');
    expect(ziel(4, 3, 1, "ab")).toBe(5);
    expect(ziel(4, 3, 9, "ab")).toBeNull();
    expect(ziel(4, 3, 6, "auf", [2])).toBe(1);
    expect(ziel(6, 2, 3, "ab")).toBe(9);
    expect(ziel(3, 4, 11, "auf", [8])).toBe(7); // 8 gefunden: 7 und 9 gleich weit, das linke
    // gefundene zählen nicht: sie werden vor der Wahl herausgefiltert
    expect(mui).toContain("(k.gefunden && j !== i ? null : lage(j))");
  });
  it("AK-39.14: ←/→, Pos1 und Ende zur nicht gefundenen Muschel in Lesereihenfolge (T-39.14.2)", () => {
    const s = M.neueSuche("K7P2Q", 5)!;
    for (let i = 0; i < 6; i++) s.karten[i].gefunden = true;
    M.weiter(Object.assign(s, { zustand: "runde" as const }));
    for (const i of [3, 4, 5]) s.karten[i].gefunden = true;
    expect(M.naechsteMuschel(s, 2, "vor")).toBe(6);
    expect(M.naechsteMuschel(s, 6, "zurueck")).toBe(2);
    expect(M.naechsteMuschel(s, 7, "anfang")).toBe(0);
    expect(M.naechsteMuschel(s, 0, "ende")).toBe(11);
    expect(M.naechsteMuschel(s, 11, "vor")).toBeNull();
    s.karten[0].gefunden = true; s.karten[11].gefunden = true;
    expect(M.naechsteMuschel(s, 5, "anfang")).toBe(1);
    expect(M.naechsteMuschel(s, 5, "ende")).toBe(10);
    s.karten.forEach((k) => (k.gefunden = true));
    expect(M.naechsteMuschel(s, 5, "vor")).toBeNull();
    expect(M.naechsteMuschel(s, 5, "anfang")).toBeNull();
    expect(mui).toContain('{ ArrowRight: "vor", ArrowLeft: "zurueck", Home: "anfang", End: "ende" }');
  });
  it("AK-39.14: Leertaste ist keine Pause, Enter und Leertaste wirken über den echten Knopf (T-39.14.3)", () => {
    const k = fn("const onKey", "\n  };", mui);
    expect(k).not.toMatch(/" "|Spacebar|Enter/);
    expect(mui).toContain('<button class="mkarte" data-i="${i}"');
  });
  it("AK-39.14: wanderndes tabindex: genau eine Muschel mit 0 (T-39.14.4); der allgemeine Tastenhorcher greift nur in play und check (T-39.14.5)", () => {
    expect(mui).toContain('tabindex="${i === 0 ? 0 : -1}"');
    expect(mui).toContain("(b as HTMLElement).tabIndex = j === i ? 0 : -1;");
    expect(ui).toContain('if (S.screen !== "play" && S.screen !== "check") return;');
  });
  it("AK-39.14: Fokus nach einem Paar auf die nächste offene Muschel, nach jedem Fenster ins Raster, im Fenster auf dem Hauptknopf", () => {
    expect(mui).toContain('const nx = M.naechsteMuschel(s, i, "vor") ?? M.naechsteMuschel(s, i, "anfang");');
    expect(mui).toContain("fokusAuf(0, true);");
    for (const k of ['\'[data-ms="los"]\'', '\'[data-ms="weiter"]\'', '\'[data-ms="aufgaben"]\'']) expect(mui).toContain(k);
  });
  it("AK-39.14 (UX-Nachtrag 4.): Esc vor «Los» wirkt wie «Zurück», einmal je Druck; im Runden- und Endfenster nichts", () => {
    const k = fn("const onKey", "\n  };", mui);
    expect(k).toContain('if (zustand === "bereit") { e.preventDefault(); if (!e.repeat) o.onZurueck(); }');
    expect(k).not.toMatch(/zustand === "runde"|zustand === "ende"/);
  });
});

describe("AK-39.15 Bedienhilfen", () => {
  it("AK-39.15: Vorlesenamen der Muscheln in drei Zuständen, gefunden mit aria-disabled (T-39.15.1)", () => {
    expect(U.muschelName(2, 12, { tier: "ente", offen: false, gefunden: false })).toBe("Muschel 3 von 12, zu");
    expect(U.muschelName(2, 12, { tier: "ente", offen: true, gefunden: false })).toBe("Muschel 3 von 12, Ente");
    expect(U.muschelName(2, 12, { tier: "ente", offen: false, gefunden: true })).toBe("Muschel 3 von 12, Ente, gefunden");
    expect(mui).toContain('if (k.gefunden) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");');
  });
  it("AK-39.15: Gruppen, Punkte, Korb, Live-Region, Fenster als Dialog (T-39.15.2)", () => {
    expect(mui).toContain('<div class="m-raster" role="group" aria-label="Muscheln">');
    expect(mui).toContain('role="group" aria-label="Bei Plitsch am Ufer"');
    expect(mui).toContain('role="img" aria-label="${M.TIER_TEXT[t].name}"');
    expect(U.rundeText(1, 2)).toBe("Runde 1 von 2");
    expect(mui).toContain('korbChip.setAttribute("aria-label", "Im Futterkorb: " + korb);');
    expect(mui).toContain('<div class="bubble m-blase" aria-live="polite" data-ms-satz>');
    expect(mui).toContain('role="dialog" aria-modal="true"');
    expect(mui).toContain('aria-live="polite" data-ms-ansage');
  });
  it("AK-39.15 und AK-39.20: Zustände nicht nur über Farbe (Haken, Bild, Name); kein Fehler-Zustand beim ungleichen Paar (T-39.20.1)", () => {
    expect(css).toContain(".mkarte.gefunden .m-haken{display:flex}");
    expect(mui).not.toMatch(/classList\.\w+\("(orange|falsch|fehler|rot|bad)"/);
    expect(mui).not.toMatch(/"(orange|falsch|fehler|rot)"/);
    const k = [...mui.matchAll(/classList\.toggle\("([a-z-]+)"/g)].map((m) => m[1]);
    expect(k.sort()).toEqual(["gefunden", "offen"]);
  });
  it("AK-39.20: kein Zeitgeber beendet die Suche oder deckt Karten zu; einziger Zeitgeber ist die Wartezeit vor dem Rundenfenster (T-39.20.2)", () => {
    expect(mui.split("setTimeout(").length - 1).toBe(1);
    expect(mui).not.toContain("setInterval");
    expect(fn("warte = setTimeout(", ";\n", mui)).not.toMatch(/beenden|offen = false|zu\(/);
  });
});

describe("AK-39.17 Testmodus #muscheln", () => {
  it("AK-39.17: #muscheln vor parseCode, auf jedem Host, auch bei hashchange; kein Knopf (T-39.17.1)", () => {
    const h = fn("function fromHash", "\n  }", ui);
    expect(h.indexOf('if (h === "muscheln" && muschelTestOeffnen())')).toBeGreaterThan(-1);
    expect(h.indexOf('if (h === "muscheln"')).toBeLessThan(h.indexOf("ZO.parseCode(h)"));
    expect(ui).toContain('window.addEventListener("hashchange", fromHash);');
    expect(fn("function muschelTestOeffnen", "\n  }", ui)).not.toMatch(/hostname|return false/);
    const start = readFileSync(new URL("../src/start.ts", import.meta.url), "utf8");
    expect(start).not.toMatch(/muscheln|Test/);
  });
  it("AK-39.17: der Testmodus bucht nichts; Korb 5, 2 Runden (T-39.17.2)", () => {
    const t = fn("function muschelTestStarten", "\n  function muschelTestOeffnen", ui);
    expect(t).not.toMatch(/save\(|Store\.|S\.futter\s*=|S\.fluss\s*=|S\.muschel\s*=|S\.hinweise|sucheBeginnt|rundeGegessen|spielOeffnen|fahrtOeffnen/);
    expect(t).toContain("futter: 5");
    expect(t).toContain("onStart: () => {}");
    expect(U.TEST_HINWEIS).toBe("Testspiel: nichts wird gespeichert");
  });
  it("AK-39.17: Verlassen entfernt #muscheln; «Noch 5 Aufgaben» startet das zuletzt geübte Spiel; «Nochmal suchen» nur im Test (T-39.17.3)", () => {
    const t = fn("function muschelTestStarten", "\n  function muschelTestOeffnen", ui);
    expect(t).toContain('if (location.hash === "#muscheln") history.replaceState(null, "", location.pathname + location.search);');
    expect(t).toContain("onAufgaben: () => { raus(); startSession(S.flussSpiel); render(); }");
    expect(t).toContain('test: { wiederText: "Nochmal suchen", onWieder: neu }');
    expect(fn("function muschelTestOeffnen", "\n  }", ui)).toContain("S.flussSpiel = S.session ? S.session.type : S.fluss.offen || S.flussSpiel;");
    expect(mui).toContain('${test ? `<button class="btn alt" data-ms="wieder">${test.wiederText}</button>` : ""}');
    // die echte Wahl schaltet den Testmodus aus
    expect(fn('case "otterSpiel":', "break;\n      case", ui)).toContain("S.muschelTest = false;");
  });
  it("AK-39.17: fester Seed nur als Option, nicht aus der Adresse (T-39.17.4)", () => {
    expect(fn("function muschelTestStarten", "\n  function muschelTestOeffnen", ui)).toContain("seed: S.muschelSeed || ZO.newSeed(5)");
    expect(ui).not.toMatch(/muschelSeed\s*=\s*[^n;]*location/);
    expect(mui).not.toMatch(/location/);
  });
});
