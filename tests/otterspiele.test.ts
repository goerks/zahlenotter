// Otter-Spiele (Ticket 39): Register, Preis, Kasten nach der Einheit, Fenster «Otter-Spiel» der Startseite, Elternseite.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as O from "../src/otterspiele";
import * as M from "../src/muschel";
import * as F from "../src/fluss";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const osrc = readFileSync(new URL("../src/otterspiele.ts", import.meta.url), "utf8");
const kasten = (futter: number, zustand: O.KastenZustand = "fragt", fenster = false) =>
  O.wahlKastenHtml({ futter, zustand, plitsch: '<svg class="otter"></svg>', korbBild: '<svg class="korb-ico"></svg>', fenster });

describe("AK-39.10 Kasten nach der Einheit", () => {
  it("AK-39.10: Register mit Flussfahrt (5, Abschnitt) und Muschelsuche (2, Runde) in dieser Reihenfolge (T-39.10.1)", () => {
    expect(O.OTTER_SPIELE.map((s) => [s.id, s.name, s.hoechstens, [...s.einheit]])).toEqual([
      ["fluss", "Flussfahrt", 5, ["Abschnitt", "Abschnitte"]],
      ["muschel", "Muschelsuche", 2, ["Runde", "Runden"]],
    ]);
    for (const s of O.OTTER_SPIELE) { expect(s.bild).toContain('class="wahl-bild"'); expect(s.bild).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/); }
  });
  it("AK-39.10: Preis = kleinere Zahl von Höchstwert und Korb, gleich wie Abschnitte und Runden (T-39.10.2)", () => {
    const [fl, mu] = O.OTTER_SPIELE;
    const soll: [number, number, number][] = [[0, 0, 0], [1, 1, 1], [2, 2, 2], [3, 3, 2], [4, 4, 2], [5, 5, 2], [12, 5, 2]];
    for (const [korb, f, m] of soll) {
      expect([O.preis(fl, korb), O.preis(mu, korb)], String(korb)).toEqual([f, m]);
      expect(F.neueFahrt("ABCDE", korb)?.abschnitte ?? 0).toBe(f);
      expect(M.neueSuche("ABCDE", korb)?.runden ?? 0).toBe(m);
    }
  });
  it("AK-39.10: Satz in der Blase für Korb 12, 5, 3, 2, 1, nach «Später» und leer (T-39.10.3)", () => {
    expect(O.kastenSatz(12, "fragt")).toBe("Ich habe Lust auf ein Otter-Spiel. Was spielen wir?");
    expect(O.kastenSatz(5, "fragt")).toBe("Ich habe Lust auf ein Otter-Spiel. Was spielen wir?");
    expect(O.kastenSatz(3, "fragt")).toBe("Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte. Was spielen wir?");
    expect(O.kastenSatz(2, "fragt")).toBe("Ich habe nur 2 Fische im Korb. Das reicht für 2 Abschnitte. Was spielen wir?");
    expect(O.kastenSatz(1, "fragt")).toBe("Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt oder 1 Runde. Was spielen wir?");
    expect(O.kastenSatz(7, "spaeter")).toBe("Das Otter-Spiel wartet auf der Startseite.");
    expect(O.kastenSatz(0, "fragt")).toBe("Mein Korb ist leer. Nach den nächsten Aufgaben habe ich wieder Futter.");
    expect(kasten(0, "fragt")).toContain("Mein Korb ist leer.");
  });
  it("AK-39.10: zwei Wahlknöpfe (Flussfahrt zuerst) mit Preiszeile und Vorlesenamen, «Später», Korb-Chip; nach «Später» und leer keine (T-39.10.4)", () => {
    const h = kasten(12);
    const knoepfe = [...h.matchAll(/<button class="btn orange wahl" data-act="otterSpiel" data-v="(\w+)" aria-label="([^"]+)">/g)].map((m) => [m[1], m[2]]);
    expect(knoepfe).toEqual([["fluss", "Flussfahrt, Plitsch isst bis 5 Fische"], ["muschel", "Muschelsuche, Plitsch isst bis 2 Fische"]]);
    expect(h).toContain('<span class="wahl-preis"><svg class="korb-ico"></svg><span>5 Fische</span></span>');
    expect(h).toContain('<span class="wahl-preis"><svg class="korb-ico"></svg><span>2 Fische</span></span>');
    expect(h).toContain('<button class="btn alt" data-act="flussSpaeter">Später</button>');
    expect(h).toContain("<span>Im Futterkorb: 12</span>");
    expect(h.indexOf('data-v="fluss"')).toBeLessThan(h.indexOf('data-v="muschel"'));
    expect(h.indexOf("Im Futterkorb")).toBeLessThan(h.indexOf("Später"));
    const eins = kasten(1);
    expect(eins).toContain('aria-label="Flussfahrt, Plitsch isst bis 1 Fisch"');
    expect(eins).toContain('aria-label="Muschelsuche, Plitsch isst bis 1 Fisch"');
    expect(eins.split("<span>1 Fisch</span>").length - 1).toBe(2);
    for (const z of [kasten(7, "spaeter"), kasten(0, "fragt"), kasten(5, "leer")]) {
      expect(z).not.toContain("otterSpiel");
      expect(z).not.toContain("Später");
      expect(z).toContain("Im Futterkorb:");
    }
  });
  it("AK-39.10: die alten Texte kommen nicht mehr vor (T-39.10.5)", () => {
    for (const s of [ui, osrc]) {
      for (const alt of ["Ja, fahren", 'data-act="flussJa"', "Die Flussfahrt wartet auf der Startseite.", "Ich habe Lust auf eine Flussfahrt."]) expect(s).not.toContain(alt);
    }
  });
  it("AK-39.10: kein Knopf vorgewählt; die Abschlussübersicht blendet «Noch 5 Aufgaben» aus, solange Plitsch fragt (T-39.10.6)", () => {
    expect(kasten(12)).not.toMatch(/autofocus/);
    expect(osrc).not.toMatch(/\.focus\(/);
    const summary = ui.slice(ui.indexOf("function summaryHtml"), ui.indexOf("function baseUrl"));
    expect(summary).toContain("const fragt = !S.flussWahl && S.futter > 0;");
    expect(summary).toContain('${fragt ? "" :');
  });
  it("AK-39.10: Texte maskiert, Kasten und Fenster nicht gedruckt (T-39.10.7)", () => {
    expect(osrc).toContain("${ganzeWoerter(esc(satz))}");
    expect(osrc).toContain("${esc(s.name)}");
    expect(ui).toContain('`<div class="flusskasten noprint">${Otter.wahlKastenHtml(');
    expect(ui).toContain('<div class="overlay noprint otter-ov">');
  });
  it("AK-39.10: Aktion otterSpiel startet die Fahrt wie bisher «Ja, fahren» oder die Muschelsuche; ohne Merker oder Korb nichts (T-39.10.8)", () => {
    const a = ui.slice(ui.indexOf('case "otterSpiel":'), ui.indexOf('case "flussSpaeter"'));
    expect(a).toContain("if (!S.fluss.offen || S.futter <= 0) break;");
    expect(a).toContain("S.flussTest = false; S.muschelTest = false; S.flussSpiel = S.fluss.offen;");
    expect(a).toContain('if (d.v === "fluss") S.screen = "fluss";');
    expect(a).toContain('else if (d.v === "muschel") S.screen = "muschel";');
  });
  it("AK-39.10: Wahlknöpfe gleich breit (repeat(2, minmax(0, 1fr)), UX-Nachtrag), mindestens 88 px hoch, untereinander unter 600 px", () => {
    const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8").replace(/\s+/g, " ");
    expect(css).toContain(".spielwahl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));");
    expect(css).toContain("--wahl-h:88px;");
    expect(css).toContain(".btn.wahl{justify-content:flex-start;gap:var(--abstand-m);min-height:var(--wahl-h);");
    const natel = css.slice(css.indexOf("@media (max-width:600px){"));
    expect(natel).toContain(".spielwahl{grid-template-columns:1fr}");
  });
});

describe("AK-39.11 Fenster «Otter-Spiel» auf der Startseite", () => {
  it("AK-39.11: dieselbe Quelle wie der Kasten; «Später» schliesst nur das Fenster; Blase beschreibt das Fenster (T-39.11.4)", () => {
    const h = kasten(3, "fragt", true);
    expect(h).toContain('<button class="btn alt" data-act="otterZu">Später</button>');
    expect(h).not.toContain("flussSpaeter");
    expect(h).toContain('<div class="bubble" id="otter-wahl-satz">Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte. Was spielen wir?</div>');
    expect(h).toContain('data-v="muschel"');
    const f = ui.slice(ui.indexOf("function otterFensterHtml"), ui.indexOf("function playHtml"));
    expect(f).toContain('role="dialog" aria-modal="true" aria-label="Otter-Spiel" aria-describedby="otter-wahl-satz" tabindex="-1"');
    expect(f).toContain("Otter.wahlKastenHtml(");
    expect(f).toContain("fenster: true");
    expect(ui).toContain('case "otterZu": S.otterFenster = false; fokusNach = \'[data-act="otterWahl"]\'; break;');
    expect(ui).toContain('if (S.screen === "home" && S.otterFenster) {\n      if (e.key === "Escape") { e.preventDefault(); if (!e.repeat) act("otterZu", {}); }');
    // Startseite dahinter inert, Fokus auf dem Fenster selbst (kein Wahlknopf vorgewählt)
    expect(ui).toContain("if (otterOv) { for (const c of $app.children) if (c !== otterOv) c.inert = true; }");
    expect(ui).toContain('else if (otterOv) otterOv.querySelector(".modal").focus();');
  });  it("AK-39.11: «Otter-Spiel» bleibt in Blase und Knopf zusammen; Text und Vorlesen unverändert mit normalem Bindestrich (UX-Review K5)", () => {
    const h = kasten(12, "fragt", true);
    expect(h).toContain('<div class="bubble" id="otter-wahl-satz">Ich habe Lust auf ein <span class="ganz">Otter-Spiel</span>. Was spielen wir?</div>');
    expect(kasten(12, "spaeter")).toContain('<div class="bubble">Das <span class="ganz">Otter-Spiel</span> wartet auf der Startseite.</div>');
    // der Satz selbst und die Namen für Bildschirmleser behalten den normalen Bindestrich (kein U+2011)
    expect(O.kastenSatz(12, "fragt")).toBe("Ich habe Lust auf ein Otter-Spiel. Was spielen wir?");
    expect(h).toContain('aria-label="Otter-Spiel wählen"');
    expect(h + ui).not.toContain("\u2011");
  });
});

describe("AK-39.12 Elternseite", () => {
  const d = (spiele: number, frueh: number) => O.otterElternHtml({ futter: 7, flussGegessen: 12, muschel: { spiele, frueh, gegessen: 5 }, flussTeil: "<i>FLUSS</i>" });
  it("AK-39.12: «Otter-Spiele» mit Korb und Summe gegessen (12 + 5 = 17) (T-39.12.1)", () => {
    const h = d(3, 1);
    expect(h).toContain("<h3>Otter-Spiele</h3>");
    expect(h).toContain('<div class="stat"><b>7</b>Im Futterkorb</div>');
    expect(h).toContain('<div class="stat"><b>17</b>Gegessen insgesamt</div>');
    expect(h.indexOf("<h4>Flussfahrt</h4><i>FLUSS</i>")).toBeLessThan(h.indexOf("<h4>Muschelsuche</h4>"));
  });
  it("AK-39.12: Absatz wörtlich (T-39.12.2)", () => {
    expect(d(0, 0)).toContain("Nach jeder fertigen Einheit von 5 Aufgaben wählt dein Kind ein Otter-Spiel: die Flussfahrt (höchstens 2 Minuten) oder die Muschelsuche (2 Runden, ohne Zeitgrenze). Plitsch isst dabei Fische aus dem Futterkorb, 1 je Abschnitt oder Runde. Die gesammelten Fische und Geschenke bleiben.");
  });
  it("AK-39.12: «3 Suchen (davon 1 früher beendet)», «1 Suche», «0 Suchen» (T-39.12.3)", () => {
    expect(O.suchenText(3, 1)).toBe("3 Suchen (davon 1 früher beendet)");
    expect(O.suchenText(1, 0)).toBe("1 Suche");
    expect(O.suchenText(0, 0)).toBe("0 Suchen");
    expect(d(3, 1)).toContain('<p class="otter-zeile">3 Suchen (davon 1 früher beendet)</p>');
  });
  // Ticket 38: der Teil zieht nach otterspiele.ts (flussElternTeil), «Tempo» wird «Höchstes Tempo», die drei festen Stile fallen weg
  // (T-38.13.1 bis T-38.13.6). Kennzahlen bleiben wörtlich.
  it("AK-39.12: Teil «Flussfahrt» mit Fahrten, Zählen und Tempo wie auf main 3e65f3e; keine neuen festen Stile (T-39.12.4), abgelöst durch AK-38.13 (Ticket #38)", () => {
    const f = O.flussElternTeil({ fahrten: 3, frueh: 1, gezaehlt: 2, gezaehltRichtig: 1, tempo: "" });
    expect(f).toContain('<div class="stat"><b>3</b>Fahrten (davon 1 früher beendet)</div>');
    expect(f).toContain('<div class="stat"><b>1 von 2 richtig</b>Fische gezählt</div>');
    expect(O.flussElternTeil({ fahrten: 0, frueh: 0, gezaehlt: 0, gezaehltRichtig: 0, tempo: "" })).toContain('<div class="stat"><b>0</b>Fahrten</div><div class="stat"><b>0</b>Fische gezählt</div>');
    expect(f).toContain("Höchstes Tempo");
    expect(f).not.toContain("<b>Tempo</b>");
    expect(f).not.toContain("style=");
    expect(ui).not.toContain("function flussElternHtml");
    expect(osrc).not.toContain("style=");
    expect(ui).toContain("Otter.otterElternHtml({ futter: S.futter, flussGegessen: S.fluss.gegessen, muschel: S.muschel, flussTeil: Otter.flussElternTeil(S.fluss) })");
  });
  it("AK-39.12: Zurücksetzen leert auch die Zähler der Muschelsuche (Oberfläche)", () => {
    expect(ui).toContain("S.fish = st.fish; S.futter = st.futter; S.fluss = st.fluss; S.muschel = st.muschel; S.hinweise = st.hinweise;");
  });
});
